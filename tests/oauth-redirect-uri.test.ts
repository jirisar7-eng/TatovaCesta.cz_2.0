import assert from 'node:assert';
import { oauthRedirectUri } from '../src/services/oauthRedirect.ts';
assert.equal(oauthRedirectUri('google', {}), 'https://tatovacesta.cz/api/auth/google/callback');
assert.equal(oauthRedirectUri('microsoft', {}), 'https://tatovacesta.cz/api/auth/microsoft/callback');
assert.equal(oauthRedirectUri('google', { PUBLIC_BASE_URL: 'https://www.tatovacesta.cz/' }), 'https://www.tatovacesta.cz/api/auth/google/callback');
assert.equal(oauthRedirectUri('microsoft', { MICROSOFT_REDIRECT_URI: 'https://tatovacesta.cz/api/auth/callback/microsoft' }), 'https://tatovacesta.cz/api/auth/callback/microsoft');
console.log('oauth-redirect-uri PASS');
