import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linkedAccountsFromSources, parseOAuthLinkCookie } from '../src/services/oauthLinkedAccounts.ts';

// Trvale uložené Google propojení se ukáže i po restartu (prázdný dbStore).
assert.deepEqual(
  linkedAccountsFromSources({ email: 'majitel@example.cz', googleId: 'g1', googleEmail: 'jiri@gmail.com' }, []),
  [{ provider: 'google', email: 'jiri@gmail.com' }],
);
// Starší záznam bez googleEmail nesmí vypadat jako nepropojený.
assert.equal(linkedAccountsFromSources({ email: 'majitel@example.cz', googleId: 'g1' }, [])[0].email, 'majitel@example.cz');
// dbStore fallback a deduplikace.
assert.equal(linkedAccountsFromSources({ email: 'a@b.cz', microsoftId: 'm1', microsoftEmail: 'a@b.cz' }, [{ provider: 'microsoft', email: 'x@y.cz' }]).length, 1);
assert.equal(parseOAuthLinkCookie('google:user-1', 'google'), 'user-1');
assert.equal(parseOAuthLinkCookie('microsoft:user-1', 'google'), null);

const auth = readFileSync('src/routes/authRoutes.ts', 'utf8');
const profile = readFileSync('src/routes/authSecurity/profileRoutes.ts', 'utf8');
const context = readFileSync('src/context/AuthContext.tsx', 'utf8');
const hook = readFileSync('src/components/private/profile/useUserProfile.ts', 'utf8');
assert.match(auth, /oauth_link_user/);
assert.match(auth, /resolveOAuthLinkingUser/);
assert.match(auth, /googleEmail: cleanEmail/);
assert.doesNotMatch(auth, /Failed to link Google account in DB/);
assert.match(profile, /linkedAccountsFromSources/);
assert.match(context, /options\?\.link/);
assert.match(hook, /loginWithGoogle\(\{ link: true/);
console.log('google-propojeni PASS');
