import { apiFetch } from '../utils/apiClient';
import { OAuth2Client } from 'google-auth-library';
import crypto from 'crypto';
import { verifyMicrosoftIdToken } from './microsoftIdToken';

function requireOAuthEnv(name: string, provider: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Přihlášení přes ${provider} není na serveru nastavené (${name} chybí).`);
  return value;
}

/**
 * Runtime validace claimů Google ID tokenu (podpis/issuer/audience/expiraci
 * předtím ověří verifyIdToken). Oddělené, aby šly hranice iat testovat za běhu.
 */
export function validateGoogleIdTokenClaims(
  payload: any,
  expectedNonce: string,
  nowSec: number = Math.floor(Date.now() / 1000),
): void {
  if (!payload) {
    throw new Error('Google ID token payload is missing.');
  }
  if (!expectedNonce || typeof payload.nonce !== 'string'
    || payload.nonce.length !== expectedNonce.length
    || !crypto.timingSafeEqual(Buffer.from(payload.nonce), Buffer.from(expectedNonce))) {
    throw new Error('Google ID token má neplatný OIDC nonce.');
  }
  if (!payload.sub || typeof payload.iat !== 'number' || !Number.isFinite(payload.iat)
    || payload.iat > nowSec + 60 || payload.iat < nowSec - 24 * 60 * 60
    || typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) {
    throw new Error('Google ID token nemá povinné claimy (sub/iat/exp) nebo je iat mimo povolené okno.');
  }
  if (!payload.email_verified) {
    throw new Error('Google email is not verified.');
  }
}

export class OAuthService {
  static getGoogleAuthUrl(redirectUri: string, state: string, nonce: string): string {
    const clientId = requireOAuthEnv('GOOGLE_CLIENT_ID', 'Google');
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  static getMicrosoftAuthUrl(redirectUri: string, state: string, nonce: string): string {
    const clientId = requireOAuthEnv('MICROSOFT_CLIENT_ID', 'Microsoft');
    const tenantId = process.env.MICROSOFT_TENANT_ID || 'common';
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile User.Read',
      state,
      nonce,
      response_mode: 'query',
    });
    return `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/authorize?${params.toString()}`;
  }

  static async exchangeGoogleCode(code: string, redirectUri: string, expectedNonce: string) {
    const clientId = requireOAuthEnv('GOOGLE_CLIENT_ID', 'Google');
    const clientSecret = requireOAuthEnv('GOOGLE_CLIENT_SECRET', 'Google');

    const tokenResponse = await apiFetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      throw new Error(`Google token exchange failed: ${errorText}`);
    }

    const tokenData = await tokenResponse.json() as any;
    const idToken = tokenData.id_token;

    if (!idToken) {
      throw new Error('Google did not return an ID token.');
    }

        // We MUST cryptographically verify the signature, issuer, audience, and expiration.
    const client = new OAuth2Client(clientId);
    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: idToken,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch (error) {
      throw new Error('Nepodařilo se ověřit platnost Google ID tokenu.');
    }

    validateGoogleIdTokenClaims(payload, expectedNonce);

    return {
      providerAccountId: payload.sub,
      email: payload.email,
      name: payload.name || payload.email?.split('@')[0] || 'Unknown',
      avatar: payload.picture || null,
    };
  }

  static async exchangeMicrosoftCode(code: string, redirectUri: string, expectedNonce: string) {
    const clientId = requireOAuthEnv('MICROSOFT_CLIENT_ID', 'Microsoft');
    const clientSecret = requireOAuthEnv('MICROSOFT_CLIENT_SECRET', 'Microsoft');
    const tenantId = process.env.MICROSOFT_TENANT_ID || 'common';

    const tokenResponse = await apiFetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      throw new Error(`Microsoft token exchange failed: ${errorText}`);
    }

    const tokenData = await tokenResponse.json() as any;
    const idToken = tokenData.id_token;

    if (!idToken) {
      throw new Error('Microsoft did not return an ID token.');
    }

    // Podpis (JWKS/RS256), issuer, audience i expiraci ověřuje
    // verifyMicrosoftIdToken; pouhé dekódování nestačí (audit 16 P1).
    const decoded = await verifyMicrosoftIdToken(idToken, clientId, tenantId, undefined, expectedNonce);

    // Profilová fotka z Microsoft Graphu (scope User.Read); bez fotky neblokuje přihlášení.
    let avatar: string | null = null;
    if (tokenData.access_token) {
      try {
        const photoRes = await apiFetch('https://graph.microsoft.com/v1.0/me/photo/$value', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        });
        if (photoRes.ok) {
          const buf = Buffer.from(await photoRes.arrayBuffer());
          if (buf.length > 0 && buf.length <= 512 * 1024) {
            const type = photoRes.headers.get('content-type') || 'image/jpeg';
            if (/^image\/(jpeg|png|webp)$/.test(type)) avatar = `data:${type};base64,${buf.toString('base64')}`;
          }
        }
      } catch { /* fotka je nepovinná */ }
    }

    const email = decoded.email || decoded.preferred_username || decoded.upn;
    if (!email) {
      throw new Error('Microsoft account must have an email claim.');
    }

    return {
      providerAccountId: decoded.sub,
      email: email,
      name: decoded.name || email.split('@')[0],
      avatar,
    };
  }

  static generateState(): string {
    return crypto.randomBytes(32).toString('base64url');
  }
}
