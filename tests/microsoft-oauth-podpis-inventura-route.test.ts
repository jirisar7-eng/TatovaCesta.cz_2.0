import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

// Audit 16 P1: Microsoft ID token se musí kryptograficky ověřit
// (podpis JWKS/RS256 + issuer), ne jen dekódovat. Inventura admin API
// musí vidět i router.route(...) řetězení a dynamické cesty.

const { verifyMicrosoftIdToken, _clearMicrosoftDiscoveryCacheForTests } =
  await import('../src/services/microsoftIdToken');

const TID = '11111111-2222-3333-4444-555555555555';
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk: any = publicKey.export({ format: 'jwk' });
jwk.kid = 'test-kid-1'; jwk.kty = 'RSA'; jwk.use = 'sig'; jwk.alg = 'RS256';

const fetchOk = async (url: string) => ({
  ok: true,
  json: async () => url.includes('.well-known')
    ? { issuer: `https://login.microsoftonline.com/${TID}/v2.0`, jwks_uri: 'https://login.microsoftonline.com/common/discovery/v2.0/keys' }
    : { keys: [jwk] },
});

function sign(claims: any = {}, key: any = privateKey, kid = 'test-kid-1') {
  return jwt.sign(
    { iss: `https://login.microsoftonline.com/${TID}/v2.0`, tid: TID, sub: 'u1', nonce: 'nonce-test-1234567890', email: 'a@example.cz', ...claims },
    key, { algorithm: 'RS256', keyid: kid, audience: 'client-123', expiresIn: '5m' },
  );
}

test('platný Microsoft token projde ověřením podpisu i issueru', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  const p = await verifyMicrosoftIdToken(sign(), 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890');
  assert.equal(p.email, 'a@example.cz');
});

test('token podepsaný cizím klíčem je odmítnutý', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  await assert.rejects(
    () => verifyMicrosoftIdToken(sign({}, other.privateKey), 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890'),
    /ověřit platnost/,
  );
});

test('cizí issuer a nesoulad tid jsou odmítnuté', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  await assert.rejects(
    () => verifyMicrosoftIdToken(sign({ iss: 'https://evil.example/v2.0' }), 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890'),
    /vydavatele/,
  );
  _clearMicrosoftDiscoveryCacheForTests();
  await assert.rejects(
    () => verifyMicrosoftIdToken(sign({ tid: '99999999-8888-7777-6666-555555555555' }), 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890'),
    /vydavatele/,
  );
});

test('špatná audience, expirace, neznámý kid a alg none jsou odmítnuté', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  await assert.rejects(() => verifyMicrosoftIdToken(sign(), 'jiny-client', 'common', fetchOk as any, 'nonce-test-1234567890'), /ověřit platnost/);
  const expired = jwt.sign(
    { iss: `https://login.microsoftonline.com/${TID}/v2.0`, tid: TID, sub: 'u1', nonce: 'nonce-test-1234567890', exp: Math.floor(Date.now() / 1000) - 3600 },
    privateKey, { algorithm: 'RS256', keyid: 'test-kid-1', audience: 'client-123' },
  );
  await assert.rejects(() => verifyMicrosoftIdToken(expired, 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890'), /ověřit platnost/);
  await assert.rejects(() => verifyMicrosoftIdToken(sign({}, privateKey, 'neznamy'), 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890'), /neznámým klíčem/);
  const none = jwt.sign({ iss: 'x' }, '', { algorithm: 'none' as any, audience: 'client-123' });
  await assert.rejects(() => verifyMicrosoftIdToken(none, 'client-123', 'common', fetchOk as any, 'nonce-test-1234567890'), /hlavičku/);
});

test('oauthService už Microsoft token jen nedekóduje', () => {
  const src = fs.readFileSync('src/services/oauthService.ts', 'utf8');
  assert.doesNotMatch(src, /jwt\.decode/);
  assert.match(src, /verifyMicrosoftIdToken\(idToken, clientId, tenantId, undefined, expectedNonce\)/);
});

// --- Inventura: router.route(...) a dynamické cesty ---
const guardRe = /requireAuth|requireRole|requirePermission|requireAgent|requireVault|requireGithub|requireExperimental|requireAdminOrContentManager|requireOrionAuth/;

export function routeChainOffenders(source: string, file: string): string[] {
  const out: string[] = [];
  const re = /(?:router|app)\.route\(\s*(['"`])([^'"`]+)\1\s*\)([\s\S]*?);/g;
  for (const m of source.matchAll(re)) {
    const p = m[2];
    const isAdmin = /admin|qa|audit|vault|experimental|control-plane/i.test(p)
      || /^(admin|qa|audit|secretVault|agentAdmin|projectControl)/.test(file);
    if (!isAdmin) continue;
    const methods = [...m[3].matchAll(/\.(get|post|put|patch|delete)\(/g)].map((x) => x[1].toUpperCase());
    if (!methods.length) out.push(`${file} route(${p}) bez metody`);
    else if (!guardRe.test(m[3])) out.push(`${file} route(${p}) ${methods.join(',')} bez guardu`);
  }
  return out;
}

test('parser vidí router.route řetězení (syntetický vzorek)', () => {
  assert.deepEqual(
    routeChainOffenders("router.route('/api/admin/x').get(requireRole('ADMIN'), h).post(requireRole('ADMIN'), h);", 'x.ts'),
    [],
  );
  assert.equal(routeChainOffenders("router.route('/api/admin/x').get(h);", 'x.ts').length, 1);
  assert.deepEqual(routeChainOffenders("router.route('/verejne').get(h);", 'x.ts'), []);
});

test('v repu není nechráněná admin cesta přes router.route ani dynamická admin cesta', () => {
  const offenders: string[] = [];
  let routeChains = 0;
  for (const f of fs.readdirSync('src/routes').filter((x) => x.endsWith('.ts')).sort()) {
    const src = fs.readFileSync(path.join('src/routes', f), 'utf8');
    routeChains += (src.match(/(?:router|app)\.route\(/g) || []).length;
    offenders.push(...routeChainOffenders(src, f));
    // Dynamická cesta (proměnná/šablona) v admin souboru = ruční kontrola.
    src.split('\n').forEach((l, i) => {
      if (/^(admin|qa|audit|secretVault|agentAdmin|projectControl)/.test(f)
        && /(?:router|app)\.(get|post|put|patch|delete|route)\(\s*[A-Za-z_$`]/.test(l)
        && !/['"`]\//.test(l) && !guardRe.test(l)) {
        offenders.push(`${f}:${i + 1} dynamická cesta: ${l.trim()}`);
      }
    });
  }
  assert.deepEqual(offenders, []);
  const doc = fs.readFileSync('docs/admin-api-rbac-inventura-2026-12-20.md', 'utf8');
  assert.match(doc, new RegExp(`router\\.route[^\\n]*${routeChains}`));
});
