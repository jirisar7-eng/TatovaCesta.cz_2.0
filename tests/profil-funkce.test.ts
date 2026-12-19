import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { profileCompleteness, securityChecklist, passwordStrength, roleLabel } from '../src/components/private/profile/profileModel';

const user: any = { id: '1', name: 'Jiří', email: 'a@b.cz', role: 'SUPER_ADMIN_OWNER', createdAt: '', updatedAt: '', profile: { userId: '1', address: 'Ulice 1', city: 'Praha' } };
assert.equal(roleLabel('SUPER_ADMIN_OWNER'), 'Majitel (super administrátor)');
const c = profileCompleteness(user);
assert.equal(c.items.find(i => i.key === 'address')?.done, true);
assert.equal(c.items.find(i => i.key === 'phone')?.done, false);
assert.ok(c.percent > 0 && c.percent < 100);
const sec = securityChecklist({ totpEnabled: true, passkeyCount: 2, linkedCount: 0, phone: '' });
assert.equal(sec.percent, 50);
assert.equal(passwordStrength('abc').label, 'Slabé');
assert.equal(passwordStrength('Abcdef1!xyz9').score, 5);

const svc = readFileSync('src/services/userDataService.ts', 'utf8');
assert.match(svc, /await hashPassword\(newPass\)/, 'hash hesla musí být awaitnutý');
assert.match(svc, /Původní heslo nesouhlasí/, 'staré heslo se musí ověřovat');
assert.match(svc, /SUPER_ADMIN_OWNER/, 'majitel musí projít isOwnerOrAdmin');
assert.match(svc, /emailNotifications/, 'notifikace se musí ukládat');
assert.doesNotMatch(svc, /customColors: data\.customColors \? JSON\.stringify\(data\.customColors\) : null,\n          fontFamily/, 'částečné uložení nesmí mazat ostatní preference');

const notif = readFileSync('src/components/private/profile/NotificationsTab.tsx', 'utf8');
assert.match(notif, /handleSaveNotifications/);
const view = readFileSync('src/components/private/UserProfileView.tsx', 'utf8');
assert.match(view, /ProfileOverviewTab/);
const migration = readFileSync('prisma/migrations/20261219_profile_notifications/migration.sql', 'utf8');
assert.match(migration, /emailNotifications/);
console.log('profil-funkce PASS');
