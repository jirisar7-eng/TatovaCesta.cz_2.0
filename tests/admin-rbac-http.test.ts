import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import express from 'express';
import request from 'supertest';

// HTTP integrační RBAC administrace (20. 12. 2026): skutečné Express
// routy + skutečné requireAuth/requireRole, jen identita a služby jsou
// nahrazené (bez produkční DB). Auditorovi chyběl důkaz skutečné
// HTTP 401/403 odpovědi, ne jen statická kontrola a UI guard.

process.env.NODE_ENV = 'test';
delete process.env.DATABASE_URL;

const { AuthService } = await import('../src/services/authService');
const qaRoutes = (await import('../src/routes/qaRoutes')).default;
const adminRoutes = (await import('../src/routes/adminRoutes')).default;
const auditCenterRoutes = (await import('../src/routes/auditCenterRoutes')).default;
const { analyticsRouter } = await import('../src/routes/analyticsRoutes');
const { qaDiscoveryService } = await import('../src/services/qaDiscoveryService');
const { AdminCopilotService } = await import('../src/services/qa/adminCopilot');
const { testRunnerService } = await import('../src/services/testRunnerService');
const { AuditCenterService } = await import('../src/services/auditCenterService');
const { mapQaFinding, calculateFindingRisk } = await import('../src/services/qa/adminCopilot/realFindings');

let currentUser: any = null;
const user = (role: string) => ({
  id: `u-${role}`, email: `${role.toLowerCase()}@example.cz`, name: role, role,
  status: 'ACTIVE', totpEnabled: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
});

// requireRole si roli ověřuje znovu v DB přes AuthService.getUserById.
(AuthService as any).getUserById = async () => currentUser;
(qaDiscoveryService as any).getDashboardData = async () => ({ ok: true });
(AdminCopilotService as any).generatePlan = () => ({ steps: [] });
(testRunnerService as any).getStatus = () => ({ isTesting: false, lastRun: null, result: null, reportUrl: null, hasReport: false });
(AuditCenterService as any).getStats = async () => ({ total: 0 });

const app = express();
app.use(express.json());
app.use((req: any, _res, next) => {
  req.user = currentUser || undefined;
  req.session = { userId: currentUser?.id };
  req.tokenMfaVerified = true;
  next();
});
app.use('/api/admin/qa', qaRoutes);
app.use('/api/admin/audits', auditCenterRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/analytics', analyticsRouter);

const FORBIDDEN = ['USER', 'VOLUNTEER', 'MODERATOR', 'CONTENT_MANAGER', 'LEGAL_EDITOR'];

test('nepřihlášený: administrace vrací skutečnou HTTP 401', async () => {
  currentUser = null;
  for (const path of ['/api/admin/qa/dashboard', '/api/admin/test-status', '/api/admin/audits/stats', '/api/analytics/admin-stats']) {
    const res = await request(app).get(path);
    assert.equal(res.status, 401, path);
  }
  const post = await request(app).post('/api/admin/qa/copilot/plan').send({ message: 'x' });
  assert.equal(post.status, 401);
});

test('neadmin role: skutečná HTTP 403 na QA, auditech, testech i analytice', async () => {
  for (const role of FORBIDDEN) {
    currentUser = user(role);
    for (const path of ['/api/admin/qa/dashboard', '/api/admin/qa/registry', '/api/admin/test-status', '/api/admin/audits/stats', '/api/analytics/admin-stats', '/api/analytics/admin/detailed']) {
      const res = await request(app).get(path);
      assert.equal(res.status, 403, `${role} ${path} -> ${res.status}`);
    }
    const post = await request(app).post('/api/admin/qa/copilot/plan').send({ message: 'x' });
    assert.equal(post.status, 403, `${role} copilot/plan`);
    const exp = await request(app).post('/api/admin/experimental/approved-users').send({ email: 'a@b.cz' });
    assert.equal(exp.status, 403, `${role} experimental`);
  }
});

test('ADMIN projde QA/audity/testy, ale ne SUPER_ADMIN experimenty', async () => {
  currentUser = user('ADMIN');
  assert.equal((await request(app).get('/api/admin/qa/dashboard')).status, 200);
  assert.equal((await request(app).get('/api/admin/test-status')).status, 200);
  assert.equal((await request(app).get('/api/admin/audits/stats')).status, 200);
  const plan = await request(app).post('/api/admin/qa/copilot/plan').send({ message: 'stav' });
  assert.equal(plan.status, 200);
  assert.equal((await request(app).post('/api/admin/experimental/approved-users').send({ email: 'a@b.cz' })).status, 403);
  assert.equal((await request(app).get('/api/admin/experimental/approved-users')).status, 403);
});

test('SUPER_ADMIN a majitel projdou QA i experimentální bránou (bez DB pravdivé 503/500, ne 403)', async () => {
  for (const role of ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER']) {
    currentUser = user(role);
    assert.equal((await request(app).get('/api/admin/qa/dashboard')).status, 200, role);
    const exp = await request(app).get('/api/admin/experimental/approved-users');
    assert.notEqual(exp.status, 403, `${role} experimental -> ${exp.status}`);
    assert.notEqual(exp.status, 401, role);
  }
});

test('zablokovaný účet a chybějící MFA nedostanou přístup ani s rolí ADMIN', async () => {
  currentUser = { ...user('ADMIN'), status: 'BANNED' };
  assert.equal((await request(app).get('/api/admin/qa/dashboard')).status, 403);
  currentUser = { ...user('ADMIN'), totpEnabled: false };
  const res = await request(app).get('/api/admin/qa/dashboard');
  assert.equal(res.status, 403);
  assert.equal(res.body.code, 'MFA_REQUIRED');
});

test('placeholdery Copilota pryč: nálezy, riziko i ticket jen ze skutečných dat', () => {
  const info = fs.readFileSync('src/services/qa/adminCopilot/copilotInfoQuery.ts', 'utf8');
  const mut = fs.readFileSync('src/services/qa/adminCopilot/copilotMutation.ts', 'utf8');
  for (const bad of ['dummyFindings', 'API Timeout při zátěži', 'Chybějící token validace', 'Skóre: 1300', '#991', 'simulated_snapshot', 'dummySnapshotData']) {
    assert.ok(!info.includes(bad) && !mut.includes(bad), bad);
  }
  assert.ok(info.includes('loadLatestRealFindings'));
  assert.ok(mut.includes('SynthesisService.createTicket'));
  assert.ok(mut.includes('TICKET_NOT_CREATED'));

  const findings = [
    mapQaFinding({ id: 'f1', severity: 'P0', category: 'SECURITY', message: 'Skutečný nález', createdAt: '2026-12-20T00:00:00Z' }),
    mapQaFinding({ id: 'f2', severity: 'P2', category: 'API', message: 'Druhý', createdAt: null }),
  ];
  const risk = calculateFindingRisk(findings);
  assert.equal(risk.score, 110);
  assert.deepEqual(risk.counts, { P0: 1, P2: 1 });
  assert.equal(risk.top?.id, 'f1');
  assert.equal(calculateFindingRisk([]).score, 0);
  assert.equal(calculateFindingRisk([]).top, null);

  // Veřejná aktivita: simulace ani vymyšlené počty se nesmí přičítat.
  const analytics = fs.readFileSync('src/services/analyticsService.ts', 'utf8');
  assert.ok(!analytics.includes('count: 12 +'));
  assert.ok(!analytics.includes('Math.max(1, real.activeVisitorsNow'));
  assert.ok(analytics.includes('isSimulationActive: false'));
  const panel = fs.readFileSync('src/components/public/PortalActivityPanel.tsx', 'utf8');
  assert.ok(!panel.includes('activeVisitorsNow || 1'));
  // E2E spec bez účtů pravdivě skipuje.
  const e2e = fs.readFileSync('e2e/admin-rbac.spec.ts', 'utf8');
  assert.ok(e2e.includes('test.skip(!content.email'));
  assert.ok(e2e.includes('Tato oblast není pro vaši roli dostupná'));
});

// Importované QA služby drží timery; bez toho test runner visí.
test.after(() => { setTimeout(() => process.exit(0), 50); });
