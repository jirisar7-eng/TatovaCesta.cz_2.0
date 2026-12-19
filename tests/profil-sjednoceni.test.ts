import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync('src/components/private/UserDashboard.tsx', 'utf8');
const header = readFileSync('src/components/private/profile/ProfileHeader.tsx', 'utf8');
const details = readFileSync('src/components/private/profile/ProfileDetailsTab.tsx', 'utf8');
const hook = readFileSync('src/components/private/profile/useUserProfile.ts', 'utf8');

assert.equal((dashboard.match(/Můj profil/g) || []).length, 1, 'dashboard nesmí mít druhou hlavičku profilu');
assert.match(header, /Můj profil a správa účtu/);
assert.doesNotMatch(header, /ID uživatele/);
assert.doesNotMatch(details, /777 123 456/);
assert.match(details, /placeholder="Nepovinné"/);
assert.match(hook, /\+420777123456/);
assert.match(hook, /pole nechte prázdné/);
console.log('profil-sjednoceni PASS');
