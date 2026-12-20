import crypto from 'crypto';
import jwt from 'jsonwebtoken';

// Kryptografické ověření Microsoft ID tokenu (P1 audit 16, 20. 12. 2026).
// Dřív se token jen dekódoval (jwt.decode) a kontrolovala se audience
// a expirace — podpis ani issuer se neověřovaly. Nově: discovery dokument
// tenanta -> JWKS -> ověření RS256 podpisu podle kid, issueru, audience
// a expirace. Bez nové závislosti (crypto umí JWK import).

type FetchFn = (url: string) => Promise<{ ok: boolean; json: () => Promise<any> }>;

const CONSUMERS_TENANT = '9188040d-6c67-4c5b-b112-36a304b66dad';
const cache = new Map<string, { at: number; jwksUri: string; issuer: string; keys: any[] }>();
const TTL_MS = 60 * 60 * 1000;

async function loadDiscovery(tenantId: string, fetchFn: FetchFn, force = false) {
  const hit = cache.get(tenantId);
  if (!force && hit && Date.now() - hit.at < TTL_MS) return hit;
  const discRes = await fetchFn(
    `https://login.microsoftonline.com/${encodeURIComponent(tenantId)}/v2.0/.well-known/openid-configuration`,
  );
  if (!discRes.ok) throw new Error('Microsoft discovery dokument se nepodařilo načíst.');
  const disc = await discRes.json();
  if (!disc?.jwks_uri || !disc?.issuer) throw new Error('Microsoft discovery dokument je neúplný.');
  // JWKS smí být jen na oficiální doméně Microsoftu.
  if (!/^https:\/\/login\.microsoftonline\.com\//.test(disc.jwks_uri)) {
    throw new Error('Microsoft JWKS adresa není důvěryhodná.');
  }
  const jwksRes = await fetchFn(disc.jwks_uri);
  if (!jwksRes.ok) throw new Error('Microsoft JWKS se nepodařilo načíst.');
  const jwks = await jwksRes.json();
  const entry = { at: Date.now(), jwksUri: disc.jwks_uri, issuer: disc.issuer, keys: jwks?.keys || [] };
  cache.set(tenantId, entry);
  return entry;
}

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function discoveryIssuerOk(tenantId: string, discoveryIssuer: string): boolean {
  if (!['common', 'organizations', 'consumers'].includes(tenantId)) {
    return discoveryIssuer === `https://login.microsoftonline.com/${tenantId}/v2.0`;
  }
  // Microsoft u sdílených tenantů vrací buď šablonu {tenantid}, nebo
  // konkrétní GUID. Cokoli jiného (cizí doména, jiná cesta) odmítáme.
  return discoveryIssuer === 'https://login.microsoftonline.com/{tenantid}/v2.0'
    || /^https:\/\/login\.microsoftonline\.com\/[0-9a-f-]{36}\/v2\.0$/i.test(discoveryIssuer);
}

function expectedIssuerOk(tenantId: string, issuer: string, tid: string, discoveryIssuer: string): boolean {
  const m = issuer.match(/^https:\/\/login\.microsoftonline\.com\/([0-9a-f-]{36})\/v2\.0$/i);
  if (!m || m[1].toLowerCase() !== tid.toLowerCase()) return false;
  // Konkrétní discovery issuer musí sedět přesně; šablona se porovná vzorem výše.
  if (!discoveryIssuer.includes('{tenantid}') && discoveryIssuer !== issuer) return false;
  if (!['common', 'organizations', 'consumers'].includes(tenantId)) {
    return tid.toLowerCase() === tenantId.toLowerCase();
  }
  if (tenantId === 'consumers') return tid.toLowerCase() === CONSUMERS_TENANT;
  if (tenantId === 'organizations') return tid.toLowerCase() !== CONSUMERS_TENANT;
  return true;
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a); const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export async function verifyMicrosoftIdToken(
  idToken: string,
  clientId: string,
  tenantId = 'common',
  fetchFn: FetchFn = (url) => fetch(url),
  expectedNonce?: string,
): Promise<any> {
  if (!expectedNonce) throw new Error('Microsoft přihlášení nemá platný OIDC nonce.');
  const header = jwt.decode(idToken, { complete: true })?.header as any;
  if (!header?.kid || header.alg !== 'RS256') {
    throw new Error('Microsoft ID token nemá platnou hlavičku (kid/RS256).');
  }
  let disc = await loadDiscovery(tenantId, fetchFn);
  let jwk = disc.keys.find((k) => k.kid === header.kid && (k.kty === 'RSA'));
  if (!jwk) {
    // Rotace klíčů: jednou přenačíst mimo cache.
    disc = await loadDiscovery(tenantId, fetchFn, true);
    jwk = disc.keys.find((k) => k.kid === header.kid && k.kty === 'RSA');
  }
  if (!jwk) throw new Error('Microsoft ID token je podepsaný neznámým klíčem.');
  const publicKey = crypto.createPublicKey({ key: jwk, format: 'jwk' });
  let payload: any;
  try {
    payload = jwt.verify(idToken, publicKey, {
      algorithms: ['RS256'],
      audience: clientId,
      clockTolerance: 60,
    });
  } catch {
    throw new Error('Nepodařilo se ověřit platnost Microsoft ID tokenu.');
  }
  if (!discoveryIssuerOk(tenantId, disc.issuer)) {
    throw new Error('Microsoft discovery issuer není důvěryhodný.');
  }
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload?.sub !== 'string' || !payload.sub.trim()
    || typeof payload?.tid !== 'string' || !GUID_RE.test(payload.tid)
    || typeof payload?.iat !== 'number' || !Number.isFinite(payload.iat)
    || payload.iat > now + 60 || payload.iat < now - 24 * 60 * 60
    || typeof payload?.exp !== 'number' || !Number.isFinite(payload.exp)) {
    throw new Error('Microsoft ID token nemá povinné claimy (sub/tid/iat/exp).');
  }
  if (!payload?.iss || !expectedIssuerOk(tenantId, payload.iss, payload.tid, disc.issuer)) {
    throw new Error('Microsoft ID token má nedůvěryhodného vydavatele.');
  }
  if (typeof payload.nonce !== 'string' || !timingSafeStringEqual(payload.nonce, expectedNonce)) {
    throw new Error('Microsoft ID token má neplatný OIDC nonce.');
  }
  return payload;
}

export function _clearMicrosoftDiscoveryCacheForTests() {
  cache.clear();
}
