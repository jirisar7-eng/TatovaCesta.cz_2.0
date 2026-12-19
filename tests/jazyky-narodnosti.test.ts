import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANGUAGES, getLanguage } from '../src/config/languages';
import { NAVIGATION_ITEMS } from '../src/config/navigation';
import { filterManualSections, USER_MANUAL_SECTIONS } from '../src/config/userManual';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Jazyky největších komunit v ČR + čeština, každý úplný.
const codes = LANGUAGES.map((l) => l.code);
assert.deepEqual(codes, ['cs', 'uk', 'sk', 'vi', 'ru', 'pl', 'de', 'en', 'ro', 'bg', 'hu', 'mn']);
for (const l of LANGUAGES) {
  assert.ok(l.nativeName && l.title && l.intro && l.crisisText.includes('112'), l.code);
  assert.equal(l.steps.length, 4, l.code);
  assert.ok(l.disclaimer.length > 20 && l.czechPortalNote.length > 20, l.code);
}
assert.equal(getLanguage('uk').nativeName, 'Українська');
assert.equal(getLanguage('xx').code, 'cs', 'neznámý jazyk padá na češtinu');

// Stránka, routa, hlavička a menu.
const page = read('src/components/public/LanguagesPage.tsx');
assert.ok(page.includes('href="tel:112"'));
assert.ok(page.includes('aria-pressed'));
assert.ok(page.includes('min-h-[44px]'));
const routes = read('src/components/public/portal/aboutComplianceRoutes.tsx');
assert.ok(routes.includes("slug === 'jazyky'"));
const header = read('src/components/Header.tsx');
assert.ok(header.includes('href="/jazyky"'));
assert.ok(NAVIGATION_ITEMS.some((i) => i.url === '/jazyky' && i.visibility === 'public'));

// Manuál najde jazyky i bez diakritiky.
const found = filterManualSections(USER_MANUAL_SECTIONS, 'ukrajinstina');
assert.ok(found.some((s) => s.articles.some((a) => a.id === 'jazyky')));

console.log('jazyky-narodnosti: PASS');
