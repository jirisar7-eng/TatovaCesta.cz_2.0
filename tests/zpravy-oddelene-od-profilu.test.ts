import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Soukromé zprávy jsou samostatná stránka /portal/zpravy, oddělené od
// Můj profil a správa účtu: v profilu není záložka zpráv a stránka zpráv
// neukazuje hlavičku profilu ani záložky účtu.

const dashboard = readFileSync('src/components/private/UserDashboard.tsx', 'utf8');
assert.match(dashboard, /PrivateMessagesView/, 'dashboard vykresluje samostatnou stránku zpráv');
assert.match(dashboard, /currentPath\.includes\('\/portal\/zpravy'\) \|\| legacyMessagesTab/, 'routa zpráv je samostatná');
// Profilová routa už zprávy neobsahuje.
const profileRoute = dashboard.match(/const isProfileRoute =[^;]+;/)?.[0] ?? '';
assert.ok(profileRoute.includes('/portal/profil'), 'profilová routa existuje');
assert.ok(!profileRoute.includes('/portal/zpravy'), 'zprávy nejsou součástí profilové routy');
// Starý odkaz ?tab=messages vede na stránku zpráv a URL se srovná.
assert.match(dashboard, /tab=messages/);
assert.match(dashboard, /replaceState\(\{\}, '', '\/portal\/zpravy'\)/);

// Profil: žádná záložka ani komponenta zpráv.
const nav = readFileSync('src/components/private/profile/ProfileTabsNav.tsx', 'utf8');
assert.doesNotMatch(nav, /label: 'Soukromé zprávy'/, 'lišta profilu nemá záložku zpráv');
assert.doesNotMatch(nav, /tab: 'messages'/);
const profileView = readFileSync('src/components/private/UserProfileView.tsx', 'utf8');
assert.doesNotMatch(profileView, /PrivateMessages/, 'profil zprávy nevykresluje');
const hook = readFileSync('src/components/private/profile/useUserProfile.ts', 'utf8');
assert.doesNotMatch(hook, /'messages'/, 'typ záložek profilu zprávy nezná');

// Stránka zpráv: vlastní nadpis stránky, schránka i formulář zůstávají,
// žádná hlavička profilu ani záložky účtu.
assert.ok(!existsSync('src/components/private/profile/PrivateMessagesTab.tsx'), 'stará záložka v profilu neexistuje');
const page = readFileSync('src/components/private/PrivateMessagesView.tsx', 'utf8');
assert.match(page, /<h1 id="soukrome-zpravy"/, 'stránka má vlastní nadpis h1');
assert.doesNotMatch(page, /ProfileHeader|ProfileTabsNav/);
assert.match(page, /\/api\/private-messages/, 'schránka dál čte API zpráv');
assert.match(page, /Napsat soukromou zprávu/);
assert.match(page, /min-h-11/, 'dotykové cíle alespoň 44 px');
assert.match(page, /text-sm/, 'text alespoň 14 px');

// Vstupy do zpráv dál vedou na /portal/zpravy (hlavička, menu, manuál).
const navigation = readFileSync('src/config/navigation.ts', 'utf8');
assert.match(navigation, /Soukromé zprávy', url: '\/portal\/zpravy'/);
const manual = readFileSync('src/config/userManual.ts', 'utf8');
assert.match(manual, /Samostatná stránka zpráv oddělená od profilu/);
const changelog = readFileSync('src/config/changelog.ts', 'utf8');
assert.match(changelog, /Soukromé zprávy na samostatné stránce oddělené od profilu/);
assert.doesNotMatch(changelog, /Soukromé zprávy v profilu/);

console.log('zpravy-oddelene-od-profilu PASS');
