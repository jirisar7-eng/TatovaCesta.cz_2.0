import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// Agentní přístup k auditům/QA/release gate (18. 12. 2026): průnik
// scopes a RBAC, fail-closed, žádná tajemství, zápis jen s write scope.
// Živý server/DB je NOT_VERIFIED, tady se hlídá logika a kód rout.

const read = (p: string) => fs.readFileSync(p, 'utf8');

import { agentCan, effectiveAgentScopes } from '../src/services/agentTokenService';
import { clampLimit, sanitizeAuditDocument, sanitizeAuditLog } from '../src/services/agentApiValidation';

const auth = (role: string, scopes: string[]) => ({ token: { scopes }, user: { role } });

test('audits/qa read: jen SYSTEM_ADMIN/ADMIN/SUPER_ADMIN, i se scope na tokenu', () => {
  for (const scope of ['audits:read', 'qa:read'] as const) {
    for (const role of ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN']) {
      assert.equal(agentCan(auth(role, [scope]), scope), true, `${role} + ${scope}`);
    }
    for (const role of ['USER', 'VOLUNTEER', 'VERIFIED_CONTRIBUTOR', 'MODERATOR', 'LEGAL_EDITOR', 'CONTENT_MANAGER', 'HACKER', '']) {
      assert.equal(agentCan(auth(role, [scope]), scope), false, `${role} + ${scope}`);
    }
    // Role bez scope nestačí, cizí scope taky ne.
    assert.equal(agentCan(auth('SUPER_ADMIN', []), scope), false);
    assert.equal(agentCan(auth('SUPER_ADMIN', ['content:read']), scope), false);
    // Read scope nedává zápis.
    const write = scope.replace(':read', ':write') as 'audits:write' | 'qa:write';
    assert.equal(agentCan(auth('SUPER_ADMIN', [scope]), write), false);
  }
});

test('audits/qa write: jen ADMIN/SUPER_ADMIN, SYSTEM_ADMIN jen čte', () => {
  for (const scope of ['audits:write', 'qa:write'] as const) {
    assert.equal(agentCan(auth('ADMIN', [scope]), scope), true);
    assert.equal(agentCan(auth('SUPER_ADMIN', [scope]), scope), true);
    assert.equal(agentCan(auth('SYSTEM_ADMIN', [scope]), scope), false);
    assert.equal(agentCan(auth('VOLUNTEER', [scope]), scope), false);
    assert.equal(agentCan(auth('MODERATOR', [scope]), scope), false);
  }
});

test('effectiveScopes je průnik scopes a role, ne jen obsah tokenu', () => {
  assert.deepEqual(
    effectiveAgentScopes(auth('VOLUNTEER', ['tickets:read', 'audits:read', 'qa:write', 'users:write'])),
    ['tickets:read'],
  );
  assert.deepEqual(
    effectiveAgentScopes(auth('ADMIN', ['audits:read', 'audits:write', 'qa:read', 'settings:write'])),
    ['audits:read', 'audits:write', 'qa:read'],
  );
  assert.deepEqual(effectiveAgentScopes(null as any), []);
  assert.deepEqual(effectiveAgentScopes({ token: { scopes: 'audits:read' }, user: { role: 'ADMIN' } } as any), []);
});

test('sanitizeAuditDocument: nikdy shares/rawToken/tokenHash, obsah jen v detailu', () => {
  const doc = {
    id: 'a1', sourcePath: 'audits/x.md', title: 'X', category: 'SECURITY', status: 'FAIL',
    summary: 's', content: '# tajný obsah', shares: [{ id: 's1', tokenHash: 'h', rawToken: 'r' }],
    tokenHash: 'h2', rawToken: 'r2',
  };
  const list = sanitizeAuditDocument(doc) as any;
  assert.equal(list.content, undefined);
  assert.equal(list.shares, undefined);
  assert.equal(list.tokenHash, undefined);
  assert.equal(list.rawToken, undefined);
  assert.equal(list.title, 'X');
  const detail = sanitizeAuditDocument(doc, true) as any;
  assert.equal(detail.content, '# tajný obsah');
  assert.equal(detail.shares, undefined);
  assert.equal(sanitizeAuditDocument(null), null);
});

test('sanitizeAuditLog bez IP, clampLimit fail-safe', () => {
  const log = sanitizeAuditLog({ id: 'l1', userId: 'u1', userEmail: 'a@b.cz', action: 'AGENT_QA_RUN', module: 'AGENT_TOKEN', details: 'd', ipAddress: '1.2.3.4', createdAt: '2026-12-18' }) as any;
  assert.equal(log.ipAddress, undefined);
  assert.equal(log.action, 'AGENT_QA_RUN');
  assert.equal(clampLimit(undefined), 50);
  assert.equal(clampLimit('abc'), 50);
  assert.equal(clampLimit('-5'), 50);
  assert.equal(clampLimit('10'), 10);
  assert.equal(clampLimit('99999'), 200);
});

test('routy: audity/QA/release gate mají scope, zápis vlastní audit', () => {
  const routes = read('src/routes/agentApiRoutes.ts');
  for (const r of [
    "router.get('/agent/audits', requireAgent('audits:read')",
    "router.get('/agent/audits/stats', requireAgent('audits:read')",
    "router.get('/agent/audits/findings', requireAgent('audits:read')",
    "router.get('/agent/audits/release-gate', requireAgent('audits:read')",
    "router.get('/agent/audits/logs', requireAgent('audits:read')",
    "router.get('/agent/audits/:id', requireAgent('audits:read')",
    "router.post('/agent/audits/sync', requireAgent('audits:write')",
    "router.get('/agent/qa/dashboard', requireAgent('qa:read')",
    "router.get('/agent/qa/runs', requireAgent('qa:read')",
    "router.get('/agent/qa/runs/compare', requireAgent('qa:read')",
    "router.get('/agent/qa/registry', requireAgent('qa:read')",
    "router.post('/agent/qa/discover', requireAgent('qa:write')",
    "router.post('/agent/qa/run', requireAgent('qa:write')",
  ]) assert.ok(routes.includes(r), r);
  for (const a of ['AUDITS_SYNC', 'QA_DISCOVER', 'QA_RUN']) {
    assert.ok(routes.includes(`'${a}'`), a);
  }
  // Release gate bez evidence z query (agent si verdikt nefalšuje),
  // žádná tvorba sdílecích odkazů ani správa tokenů přes agentní token.
  assert.ok(routes.includes('evaluateReleaseGate(undefined)'));
  assert.ok(!routes.includes('query.evidence'));
  assert.ok(!routes.includes('createShareLink'));
  assert.ok(!/router\.(post|delete)\('\/admin\/agent-tokens[^']*', requireAgent/.test(routes));
  assert.match(routes, /router\.post\('\/admin\/agent-tokens', requireAuth as any, requireRole\('SUPER_ADMIN'\)/);
  // Dokumenty i logy procházejí sanitizací, /agent/me vrací průnik.
  assert.match(routes, /sanitizeAuditDocument\(d\)/);
  assert.match(routes, /sanitizeAuditDocument\(audit, true\)/);
  assert.match(routes, /\.map\(sanitizeAuditLog\)/);
  assert.match(routes, /effectiveScopes: effectiveAgentScopes\(req\.agentAuth\)/);
  // Audit detail bez query stringu.
  assert.ok(!routes.includes('${req.method} ${req.originalUrl}'));
});

test('vydání tokenu fail-closed: aktivní vlastník, scope ⊆ role, unikátní aktivní jméno', () => {
  const svc = read('src/services/agentTokenService.ts');
  assert.match(svc, /Vlastník tokenu neexistuje/);
  assert.match(svc, /owner\.status !== 'ACTIVE'/);
  assert.match(svc, /nedovoluje scopes/);
  assert.match(svc, /už má aktivní token se jménem/);
  // Ověření tokenu: chyba DB = odmítnutí, expirace včetně rovnosti.
  assert.match(svc, /Fail-closed: chyba DB při ověření/);
  assert.match(svc, /!\(record\.expiresAt > new Date\(\)\)/);
  assert.match(svc, /user\.status !== 'ACTIVE'/);
});
