import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const { verifyMicrosoftIdToken, _clearMicrosoftDiscoveryCacheForTests } =
  await import('../src/services/microsoftIdToken');
const { OAuthService } = await import('../src/services/oauthService');

const TID = '11111111-2222-3333-4444-555555555555';
const NONCE = 'nonce-test-1234567890';
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk: any = publicKey.export({ format: 'jwk' });
jwk.kid = 'kid-1'; jwk.kty = 'RSA'; jwk.use = 'sig'; jwk.alg = 'RS256';

const fetchWithIssuer = (issuer: string) => async (url: string) => ({
  ok: true,
  json: async () => url.includes('.well-known')
    ? { issuer, jwks_uri: 'https://login.microsoftonline.com/common/discovery/v2.0/keys' }
    : { keys: [jwk] },
});
const fetchOk = fetchWithIssuer(`https://login.microsoftonline.com/${TID}/v2.0`);
const fetchTemplate = fetchWithIssuer('https://login.microsoftonline.com/{tenantid}/v2.0');

function sign(claims: any = {}, opts: any = {}) {
  return jwt.sign(
    { iss: `https://login.microsoftonline.com/${TID}/v2.0`, tid: TID, sub: 'u1', nonce: NONCE, email: 'a@example.cz', ...claims },
    privateKey,
    { algorithm: 'RS256', keyid: 'kid-1', audience: 'client-123', expiresIn: '5m', ...opts },
  );
}
const verify = (token: string, fetchFn: any = fetchOk, nonce: any = NONCE) =>
  // explicitní undefined musí projít jako chybějící nonce, ne default
  verifyMicrosoftIdToken(token, 'client-123', 'common', fetchFn, nonce);

test('platný token s nonce a povinnými claimy projde, discovery šablona také', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  assert.equal((await verify(sign())).sub, 'u1');
  _clearMicrosoftDiscoveryCacheForTests();
  assert.equal((await verify(sign(), fetchTemplate)).tid, TID);
});

test('chybný nebo chybějící nonce je odmítnutý', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  await assert.rejects(() => verify(sign({ nonce: 'jiny-nonce-123456' })), /nonce/);
  await assert.rejects(() => verifyMicrosoftIdToken(sign(), 'client-123', 'common', fetchOk as any, undefined), /nonce/);
  const noNonce = jwt.sign(
    { iss: `https://login.microsoftonline.com/${TID}/v2.0`, tid: TID, sub: 'u1' },
    privateKey, { algorithm: 'RS256', keyid: 'kid-1', audience: 'client-123', expiresIn: '5m' },
  );
  await assert.rejects(() => verify(noNonce), /nonce/);
});

test('chybějící sub/tid/iat/exp jsou odmítnuté', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  const base = { iss: `https://login.microsoftonline.com/${TID}/v2.0`, tid: TID, sub: 'u1', nonce: NONCE };
  const noSub = jwt.sign({ ...base, sub: undefined }, privateKey,
    { algorithm: 'RS256', keyid: 'kid-1', audience: 'client-123', expiresIn: '5m' });
  await assert.rejects(() => verify(noSub), /povinné claimy/);
  const noTid = jwt.sign({ ...base, tid: undefined }, privateKey,
    { algorithm: 'RS256', keyid: 'kid-1', audience: 'client-123', expiresIn: '5m' });
  await assert.rejects(() => verify(noTid), /povinné claimy/);
  const noIat = jwt.sign(base, privateKey,
    { algorithm: 'RS256', keyid: 'kid-1', audience: 'client-123', expiresIn: '5m', noTimestamp: true });
  await assert.rejects(() => verify(noIat), /povinné claimy/);
  const noExp = jwt.sign(base, privateKey,
    { algorithm: 'RS256', keyid: 'kid-1', audience: 'client-123' });
  await assert.rejects(() => verify(noExp), /povinné claimy/);
  await assert.rejects(() => verify(sign({ iat: Math.floor(Date.now() / 1000) + 3600 })), /povinné claimy/);
});

test('discovery issuer se porovnává: cizí i nesouhlasící konkrétní odmítnutý', async () => {
  _clearMicrosoftDiscoveryCacheForTests();
  await assert.rejects(() => verify(sign(), fetchWithIssuer('https://evil.example/v2.0')), /discovery issuer/);
  _clearMicrosoftDiscoveryCacheForTests();
  await assert.rejects(
    () => verify(sign(), fetchWithIssuer('https://login.microsoftonline.com/99999999-8888-7777-6666-555555555555/v2.0')),
    /vydavatele/,
  );
});

test('auth URL Google i Microsoft nesou nonce, callback ho vyžaduje z cookie', () => {
  process.env.GOOGLE_CLIENT_ID = 'g-client';
  process.env.MICROSOFT_CLIENT_ID = 'm-client';
  const g = new URL(OAuthService.getGoogleAuthUrl('https://example.cz/cb', 'state1', NONCE));
  const m = new URL(OAuthService.getMicrosoftAuthUrl('https://example.cz/cb', 'state1', NONCE));
  assert.equal(g.searchParams.get('nonce'), NONCE);
  assert.equal(m.searchParams.get('nonce'), NONCE);
  assert.ok(OAuthService.generateState().length >= 40);
  const routes = fs.readFileSync('src/routes/authRoutes.ts', 'utf8');
  assert.match(routes, /google_oauth_nonce/);
  assert.match(routes, /microsoft_oauth_nonce/);
  assert.match(routes, /exchangeGoogleCode\(code as string, redirectUri, cookieNonce\)/);
  assert.match(routes, /exchangeMicrosoftCode\(code as string, redirectUri, cookieNonce\)/);
});

test('QA důkaz nevymýšlí request/response ani stav DB, IDOR bez mock tokenu', () => {
  const ev = fs.readFileSync('src/services/qa/ai/evidenceValidator.ts', 'utf8');
  assert.doesNotMatch(ev, /mockQuery|test-qa-payload|Prisma connection: ONLINE/);
  assert.match(ev, /NOT_VERIFIED: skutečný request/);
  const engine = fs.readFileSync('src/services/qa/qaAuditEngine.ts', 'utf8');
  assert.doesNotMatch(engine, /mock-token|test-case-id-other-user/);
  assert.match(engine, /IDOR cross-tenant kontrola NOT_VERIFIED/);
});
