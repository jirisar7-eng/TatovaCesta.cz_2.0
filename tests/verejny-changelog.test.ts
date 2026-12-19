import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CHANGELOG_ALIASES,
  CHANGELOG_NOTES,
  CHANGELOG_PATH,
  CHANGELOG_RELEASES,
  changelogFeatureCount,
} from '../src/config/changelog';
import { APP_VERSION } from '../src/config/appVersion';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Changelog je veřejný na /changelog (aliasy /historie-verzi,
// /co-je-noveho), bez přihlášení a záměrně mimo CMS.
assert.equal(CHANGELOG_PATH, '/changelog');
assert.deepEqual([...CHANGELOG_ALIASES], ['changelog', 'historie-verzi', 'co-je-noveho']);
const routes = read('src/components/public/portal/aboutComplianceRoutes.tsx');
assert.ok(
  routes.includes(
    "slug === 'changelog' || slug === 'historie-verzi' || slug === 'co-je-noveho'",
  ),
);
assert.ok(routes.includes('<ChangelogPage'));
assert.ok(!routes.split("slug === 'changelog'")[1].split('return null')[0].includes('CmsPageRenderer'));

// Aktuální verze v changelogu sedí s verzí aplikace všude.
assert.equal(CHANGELOG_RELEASES[0].version, APP_VERSION);
const pkg = JSON.parse(read('package.json'));
assert.equal(CHANGELOG_RELEASES[0].version, pkg.version);
const versionJson = JSON.parse(read('public/version.json'));
assert.equal(CHANGELOG_RELEASES[0].version, versionJson.version);

// Changelog pokrývá všechny oblasti funkcí, ne jen novinky.
const current = CHANGELOG_RELEASES[0];
assert.ok(current.groups.length >= 8, 'alespoň 8 oblastí funkcí');
assert.ok(changelogFeatureCount() >= 60, 'alespoň 60 položek funkcí celkem');
const allText = JSON.stringify(CHANGELOG_RELEASES);
for (const keyword of [
  'Krizová pomoc',
  'Právní poradna',
  'Judikatura',
  'CoParent Hub',
  'Kalkulačka výživného',
  'Generátor formulářů',
  'fórum',
  'Google',
  'Microsoft',
  'Dvoufázové ověření (2FA)',
  'Soukromé zprávy',
  'Web Push',
  'Můj případ',
  'Trezor dokumentů',
  'Fiktivní ukázkový spis',
  'Sofii do fronty',
  'Android aplikace (APK)',
  'offline',
  'Administrace',
  'Synthesis Control',
  'veřejný profil Sofie',
  'Projekty ekosystému Synthesis',
]) {
  assert.ok(allText.includes(keyword), `changelog obsahuje: ${keyword}`);
}
// Každá položka je neprázdná a v rámci verze jedinečná.
for (const release of CHANGELOG_RELEASES) {
  const items = release.groups.flatMap((group) => group.items);
  assert.ok(items.every((item) => item.trim().length > 10));
  assert.equal(new Set(items).size, items.length, `duplicity ve verzi ${release.version}`);
}

// Pravdivé hranice: žádné sliby právního poradenství ani AI bez modelu.
const notes = CHANGELOG_NOTES.join(' ');
assert.ok(notes.includes('nejsou právní poradenství'));
assert.ok(notes.includes('AI asistent portálu, ne Sofie osobně'));
assert.ok(notes.includes('jen se schváleným AI modelem'));
assert.ok(notes.includes('odbornou revizí'));
assert.ok(!allText.includes('SUPER_ADMIN'));
assert.ok(!allText.includes('Orion'));
assert.ok(!allText.includes('Copilot'));

// Stránka: SEO, hledání, dotykové cíle min. 44 px, text min. 14 px.
const page = read('src/components/public/ChangelogPage.tsx');
assert.ok(page.includes('canonicalPath={CHANGELOG_PATH}'));
assert.ok(page.includes('min-h-[44px]'));
assert.ok(!page.includes('text-xs'));
assert.ok(page.includes('Hledat funkci v changelogu'));
assert.ok(page.includes('CHANGELOG_NOTES'));

// Najitelnost: menu, mapa stránek, sitemap zdroj i offline seznam.
const nav = read('src/config/navigation.ts');
assert.ok(nav.includes("labelKey: 'Changelog — historie verzí a funkcí', url: '/changelog'"));
assert.ok(nav.includes("parentId: 'cat-community', visibility: 'public'"));
const sitemapPage = read('src/components/public/SitemapPage.tsx');
assert.ok(sitemapPage.includes("path: '/changelog'"));
const aiContext = read('src/services/aiContextService.ts');
assert.ok(aiContext.includes("publicMap.set('changelog'"));
const sw = read('public/sw.js');
assert.ok(sw.includes("'/changelog'"));

// Odkaz v patičce: desktopová i mobilní varianta.
const footer = read('src/components/Footer.tsx');
const footerLinks = footer.split("handleNav('/changelog')").length - 1;
assert.ok(footerLinks >= 2, 'odkaz na changelog v desktopové i mobilní patičce');
assert.ok(footer.includes('Changelog — co je nového'));

console.log('verejny-changelog: PASS');
