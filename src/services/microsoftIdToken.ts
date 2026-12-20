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

function expectedIssuerOk(tenantId: string, issuer: string, tid: string | undefined): boolean {
  if (!['common', 'organizations', 'consumers'].includes(tenantId)) {
    return issuer === `https://login.microsoftonline.com/${tenantId}/v2.0`;
  }
  const m = issuer.match(/^https:\/\/login\.microsoftonline\.com\/([0-9a-f-]{36})\/v2\.0$/i);
  if (!m) return false;
  if (tid && m[1].toLowerCase() !== tid.toLowerCase()) return false;
  if (tenantId === 'consumers') return m[1].toLowerCase() === CONSUMERS_TENANT;
  if (tenantId === 'organizations') return m[1].toLowerCase() !== CONSUMERS_TENANT;
  return true;
}

export async function verifyMicrosoftIdToken(
  idToken: string,
  clientId: string,
  tenantId = 'common',
  fetchFn: FetchFn = (url) => fetch(url),
): Promise<any> {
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
  if (!payload?.iss || !expectedIssuerOk(tenantId, payload.iss, payload.tid)) {
    throw new Error('Microsoft ID token má nedůvěryhodného vydavatele.');
  }
  return payload;
}

export function _clearMicrosoftDiscoveryCacheForTests() {
  cache.clear();
}
