import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  USER_MANUAL_SECTIONS,
  filterManualSections,
  manualArticleCount,
  normalizeManualText,
} from '../src/config/userManual';
import { FACEBOOK_PAGE_URL } from '../src/config/socialLinks';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Manuál pokrývá všechny oblasti funkcí portálu, ne jen pár témat.
assert.ok(USER_MANUAL_SECTIONS.length >= 9, 'alespoň 9 sekcí manuálu');
assert.ok(manualArticleCount() >= 40, 'alespoň 40 položek manuálu');
const ids = USER_MANUAL_SECTIONS.flatMap((s) => s.articles.map((a) => a.id));
assert.equal(new Set(ids).size, ids.length, 'id položek jsou unikátní');
for (const section of USER_MANUAL_SECTIONS) {
  assert.ok(section.articles.length >= 2, `sekce ${section.id} má položky`);
  for (const article of section.articles) {
    // Jediný povolený externí odkaz je oficiální Facebook stránka projektu.
    assert.ok(article.link.startsWith('/') || article.link === FACEBOOK_PAGE_URL, `${article.id}: odkaz je interní cesta nebo oficiální Facebook`);
    assert.ok(article.summary.length >= 40, `${article.id}: má srozumitelné shrnutí`);
    assert.ok(article.keywords.length >= 10, `${article.id}: má klíčová slova pro hledání`);
  }
}

// Regrese ze screenshotu: hledání „Banner“ dřív nic nenašlo.
for (const query of ['Banner', 'banner', 'bannery', 'reklama na web', 'kód pro vložení']) {
  const found = filterManualSections(USER_MANUAL_SECTIONS, query);
  const titles = found.flatMap((s) => s.articles.map((a) => a.title));
  assert.ok(
    titles.some((t) => t.includes('Bannery pro partnery')),
    `hledání „${query}“ najde bannery`,
  );
}
const banner = USER_MANUAL_SECTIONS.flatMap((s) => s.articles).find((a) => a.id === 'bannery');
assert.equal(banner?.link, '/podporte-nas');
assert.ok(banner?.summary.includes('8 rozměrech'));
assert.ok(banner?.summary.includes('6 stylech'));
assert.ok(banner?.summary.includes('HTML kód'));

// Hledání funguje bez diakritiky a přes shrnutí i klíčová slova.
for (const [query, expected] of [
  ['soukrome zpravy', 'Soukromé zprávy'],
  ['2fa', 'Dvoufázové ověření'],
  ['coparent', 'CoParent Hub'],
  ['vyzivne', 'Kalkulačka výživného'],
  ['apk', 'Android aplikace'],
  ['offline', 'Offline režim'],
  ['sofie', 'Sofie'],
  ['ospod', 'OSPOD'],
  ['notifikace', 'Notifikace'],
  ['fiktivni spis', 'Fiktivní ukázkový spis'],
] as const) {
  const titles = filterManualSections(USER_MANUAL_SECTIONS, query)
    .flatMap((s) => s.articles.map((a) => a.title))
    .join(' | ');
  assert.ok(titles.includes(expected), `hledání „${query}“ najde „${expected}“`);
}
assert.equal(normalizeManualText('Příliš Žluťoučký'), 'prilis zlutoucky');
assert.equal(filterManualSections(USER_MANUAL_SECTIONS, '').length, USER_MANUAL_SECTIONS.length);
assert.equal(filterManualSections(USER_MANUAL_SECTIONS, 'xyzzy-nic').length, 0);

// Pravdivé hranice zůstávají v manuálu výslovně.
const allText = JSON.stringify(USER_MANUAL_SECTIONS);
assert.ok(allText.includes('nejsou právní poradenství'));
assert.ok(allText.includes('není Sofie'));
assert.ok(allText.includes('autor a majitel'));

// API vrací vestavěný manuál i bez článků v DB a UI hledá přes něj.
const route = read('src/routes/helpRoutes.ts');
assert.ok(route.includes('USER_MANUAL_SECTIONS'));
assert.ok(route.includes('serving built-in manual'), 'výpadek DB manuál neshodí');
const page = read('src/components/public/UserManualPage.tsx');
assert.ok(page.includes('filterManualSections(helpData, searchQuery)'));
assert.ok(page.includes('article.summary'));
assert.ok(page.includes('min-h-[44px]'));

console.log('uzivatelsky-manual-vsechny-funkce: PASS');
