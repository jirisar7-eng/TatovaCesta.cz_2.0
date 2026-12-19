import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  normalizeGender, parentProfileLabel, profileLayout, profileCompleteness,
} from '../src/components/private/profile/profileModel';
import { generateAvatar } from '../src/utils/avatarGenerator';

// Matka/otec jen u rodiče, bezdětný je muž/žena
assert.equal(parentProfileLabel('MALE', true), 'Otec');
assert.equal(parentProfileLabel('FEMALE', true), 'Matka');
assert.equal(parentProfileLabel('MALE', false), 'Muž (bezdětný)');
assert.equal(parentProfileLabel('FEMALE', false), 'Žena (bezdětná)');
assert.equal(parentProfileLabel('', true), 'Rodič');
assert.equal(normalizeGender('MALE'), 'MALE');
assert.equal(normalizeGender('neco'), '');

// Rozvržení: rodičům spis/CoParent, bezdětným poradna/dokumenty
const parent = profileLayout('FEMALE', true);
assert.equal(parent.kind, 'parent');
assert.match(parent.title, /matku/);
assert.ok(parent.shortcuts.some(s => s.href === '/muj-pripad'));
assert.ok(parent.shortcuts.some(s => s.href === '/coparent-hub'));
const childless = profileLayout('MALE', false);
assert.equal(childless.kind, 'childless');
assert.ok(childless.shortcuts.some(s => s.href === '/pravni-poradna'));
assert.ok(!childless.shortcuts.some(s => s.href === '/muj-pripad'), 'bezdětným se spis nestrká do popředí');

// Úplnost profilu hlídá i pohlaví
const user: any = { id: '1', name: 'Jiří', email: 'a@b.cz', role: 'USER', createdAt: '', updatedAt: '', gender: 'MALE', hasChildrenInitial: true };
assert.equal(profileCompleteness(user).items.find(i => i.key === 'gender')?.done, true);
assert.equal(profileCompleteness({ ...user, gender: undefined }).items.find(i => i.key === 'gender')?.done, false);

// Avatar podle pohlaví: vlastní SVG, deterministický podle seedu
const male = generateAvatar('MALE', 'jirka');
const female = generateAvatar('FEMALE', 'jirka');
const neutral = generateAvatar('', 'jirka');
for (const a of [male, female, neutral]) assert.ok(a.startsWith('data:image/svg+xml'));
assert.match(decodeURIComponent(male), /data-gender="MALE"/);
assert.match(decodeURIComponent(female), /data-gender="FEMALE"/);
assert.match(decodeURIComponent(neutral), /data-gender="NEUTRAL"/);
assert.notEqual(male, female, 'mužský a ženský avatar se musí lišit');
assert.equal(generateAvatar('MALE', 'jirka'), male, 'stejný seed = stejný avatar');
assert.notEqual(generateAvatar('MALE', 'jiny'), male, 'jiný seed = jiný avatar');

// Napojení: formulář, ukládání na serveru, registrace
const details = readFileSync('src/components/private/profile/ProfileDetailsTab.tsx', 'utf8');
assert.match(details, /Pohlaví a děti/);
assert.match(details, /Muž/); assert.match(details, /Žena/);
assert.match(details, /Mám děti/); assert.match(details, /Nemám děti/);
assert.match(details, /Náhodný podle pohlaví/);
assert.match(details, /min-h-11/, 'dotykové cíle min. 44 px');
const hook = readFileSync('src/components/private/profile/useUserProfile.ts', 'utf8');
assert.match(hook, /generateAvatar\(gender\)/, 'generování musí brát zvolené pohlaví');
assert.match(hook, /hasChildrenInitial: hasChildren/);
const svc = readFileSync('src/services/userDataService.ts', 'utf8');
assert.match(svc, /Pohlaví musí být muž, žena/, 'server validuje pohlaví');
assert.match(svc, /hasChildrenInitial: data\.hasChildrenInitial/, 'server ukládá děti');
const overview = readFileSync('src/components/private/profile/ProfileOverviewTab.tsx', 'utf8');
assert.match(overview, /profileLayout\(gender, hasChildren\)/);
const auth = readFileSync('src/services/authService.ts', 'utf8');
assert.match(auth, /generateAvatar\(finalGender/, 'registrace generuje avatar podle pohlaví');
console.log('profil-pohlavi-deti-avatar PASS');

// Galerie 25 + 25, všechny odlišné
import { avatarGallery, generateAvatarFromPrompt, parseAvatarPrompt, isGeneratedAvatar } from '../src/utils/avatarGenerator';
const maleGallery = avatarGallery('MALE');
const femaleGallery = avatarGallery('FEMALE');
assert.equal(maleGallery.length, 25);
assert.equal(femaleGallery.length, 25);
assert.equal(new Set(maleGallery.map(a => a.src)).size, 25, 'mužských 25 musí být odlišných');
assert.equal(new Set(femaleGallery.map(a => a.src)).size, 25, 'ženských 25 musí být odlišných');
assert.ok(maleGallery.every(a => decodeURIComponent(a.src).includes('data-gender="MALE"')));
assert.ok(femaleGallery.every(a => decodeURIComponent(a.src).includes('data-gender="FEMALE"')));

// Generátor podle zadání
const promptWoman = parseAvatarPrompt('žena, dlouhé hnědé vlasy, brýle, zelené tričko, růžové pozadí');
assert.equal(promptWoman.gender, 'FEMALE');
assert.equal(promptWoman.options.hairColor, '#5a3a1e');
assert.equal(promptWoman.options.shirtColor, '#15803d');
assert.equal(promptWoman.options.glasses, true);
assert.ok(promptWoman.recognized.includes('pozadí'));
const promptMan = generateAvatarFromPrompt('muž s vousy, krátké černé vlasy, modrá košile');
assert.equal(promptMan.gender, 'MALE');
assert.ok(promptMan.recognized.includes('vousy'));
assert.equal(generateAvatarFromPrompt('muž s vousy, krátké černé vlasy, modrá košile').src, promptMan.src, 'stejné zadání = stejný avatar');
assert.equal(parseAvatarPrompt('drdol a náušnice', 'FEMALE').options.style, 3);

// Vlastní fotka a Google/Microsoft foto
assert.equal(isGeneratedAvatar('data:image/svg+xml;charset=utf-8,x'), true);
assert.equal(isGeneratedAvatar('data:image/jpeg;base64,abc'), false, 'vlastní fotku OAuth nepřepíše');
const details2 = readFileSync('src/components/private/profile/ProfileDetailsTab.tsx', 'utf8');
assert.match(details2, /Nahrát vlastní fotku/);
assert.match(details2, /accept="image\/png,image\/jpeg,image\/webp"/);
assert.match(details2, /Generátor avataru podle zadání/);
assert.match(details2, /Mužské avatary \(25\)/);
assert.match(details2, /Ženské avatary \(25\)/);
assert.match(details2, /foto z Google/);
assert.match(details2, /foto z Microsoftu/);
const oauth = readFileSync('src/services/oauthService.ts', 'utf8');
assert.match(oauth, /graph\.microsoft\.com\/v1\.0\/me\/photo/, 'Microsoft fotka z Graphu');
assert.match(oauth, /payload\.picture/, 'Google fotka z ID tokenu');
const routes = readFileSync('src/routes/authRoutes.ts', 'utf8');
assert.match(routes, /isGeneratedAvatar\(user\.avatar\)/, 'OAuth foto přepíše jen generovaný avatar');
console.log('profil-avatar-galerie-zadani-foto PASS');
