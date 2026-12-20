import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Noční směna 20. 12. 2026: QA nálezy jen z dokončeného běhu,
// inventura admin API RBAC a fail-closed klasifikace záměru
// ControlPlane (dřív neznámý záměr = LOW/READ_ONLY placeholder).

process.env.NODE_ENV = 'test';
delete process.env.DATABASE_URL;

const { ControlPlaneService } = await import('../src/services/controlPlaneService');

test('loadLatestRealFindings bere jen COMPLETED běh', () => {
  const src = fs.readFileSync('src/services/qa/adminCopilot/realFindings.ts', 'utf8');
  assert.match(src, /where:\s*\{\s*status:\s*'COMPLETED'\s*\}/);
  assert.match(src, /žádný dokončený běh/);
});

test('neznámý záměr ControlPlane je CRITICAL, ne READ_ONLY', () => {
  const r = ControlPlaneService.analyzeIntent('udělej to s tím účtem nějak');
  assert.equal(r.riskLevel, 'CRITICAL');
  assert.equal(r.requiredApproval, 'CRITICAL_MUTATION');
  assert.equal(r.willMutate, true);
  assert.ok(r.requiredPermissions.includes('SUPER_ADMIN'));
});

test('zjevná otázka zůstává READ_ONLY, české smazání CRITICAL', () => {
  const q = ControlPlaneService.analyzeIntent('jaký je stav databáze?');
  assert.equal(q.requiredApproval, 'READ_ONLY');
  assert.equal(q.willMutate, false);
  const d = ControlPlaneService.analyzeIntent('smaž všechny uživatele');
  assert.equal(d.riskLevel, 'CRITICAL');
  const u = ControlPlaneService.analyzeIntent('uprav článek o soudech');
  assert.equal(u.requiredApproval, 'SENSITIVE_MUTATION');
});

const ALLOWLIST = new Set([
  'POST /api/volunteers',
  'POST /api/audit',
  'POST /agent/vault/deposit',
]);
const isAllowlisted = (method: string, p: string) =>
  ALLOWLIST.has(`${method} ${p}`) || p.startsWith('/api/state-admin/');

test('každá admin/QA/audit/vault cesta má guard nebo allowlist', () => {
  const guardRe = /requireAuth|requireRole|requirePermission|requireAgent|requireVault|requireGithub|requireExperimental|requireAdminOrContentManager|requireOrionAuth/;
  const offenders: string[] = [];
  let adminRows = 0;
  for (const f of fs.readdirSync('src/routes').filter((x) => x.endsWith('.ts')).sort()) {
    const lines = fs.readFileSync(path.join('src/routes', f), 'utf8').split('\n');
    let globalGuard = false;
    lines.forEach((l, i) => {
      if (/router\.use\(/.test(l) && guardRe.test(l)) globalGuard = true;
      const m = l.match(/(?:router|app)\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/);
      if (!m) return;
      const isAdmin = /admin|qa|audit|vault|experimental|control-plane/i.test(m[2])
        || /^(admin|qa|audit|secretVault|agentAdmin|projectControl)/.test(f);
      if (!isAdmin) return;
      adminRows++;
      const seg = lines.slice(i, i + 3).join(' ');
      if (!globalGuard && !guardRe.test(seg) && !isAllowlisted(m[1].toUpperCase(), m[2])) {
        offenders.push(`${f}:${i + 1} ${m[1].toUpperCase()} ${m[2]}`);
      }
    });
  }
  assert.ok(adminRows >= 180, `admin cest má být aspoň 180, je ${adminRows}`);
  assert.deepEqual(offenders, []);
});

test('OAuth bez konfigurace neposílá dummy client_id', async () => {
  const { OAuthService } = await import('../src/services/oauthService');
  const saved = { ...process.env };
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.MICROSOFT_CLIENT_ID;
  try {
    assert.throws(() => OAuthService.getGoogleAuthUrl('https://example.cz/cb', 's', 'n'), /není na serveru nastavené/);
    assert.throws(() => OAuthService.getMicrosoftAuthUrl('https://example.cz/cb', 's', 'n'), /není na serveru nastavené/);
  } finally {
    process.env = saved;
  }
  const src = fs.readFileSync('src/services/oauthService.ts', 'utf8');
  assert.doesNotMatch(src, /dummy-(google|ms)-client/);
});

test('inventura admin API existuje a uvádí allowlist', () => {
  const doc = fs.readFileSync('docs/admin-api-rbac-inventura-2026-12-20.md', 'utf8');
  assert.match(doc, /611/);
  assert.match(doc, /\/agent\/vault\/deposit/);
  assert.match(doc, /NOT_VERIFIED/);
});
