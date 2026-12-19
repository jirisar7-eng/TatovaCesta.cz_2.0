import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  FACEBOOK_GROUP_LABEL,
  FACEBOOK_GROUP_URL,
  FACEBOOK_PAGE_LABEL,
  FACEBOOK_PAGE_URL,
} from '../src/config/socialLinks';
import { filterManualSections, USER_MANUAL_SECTIONS } from '../src/config/userManual';
import { CHANGELOG_RELEASES } from '../src/config/changelog';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Oficiální adresy: stránka Táta má právo (vznikla 19. 12. 2026)
// a komunitní skupina Tátova cesta — jeden zdroj pravdy v configu.
assert.equal(FACEBOOK_PAGE_URL, 'https://www.facebook.com/profile.php?id=61597518761912');
assert.equal(FACEBOOK_GROUP_URL, 'https://www.facebook.com/groups/1016027114371699/');
assert.ok(FACEBOOK_PAGE_LABEL.includes('Táta má právo'));
assert.ok(FACEBOOK_GROUP_LABEL.includes('Tátova cesta'));

// Patička odkazuje na stránku i skupinu na desktopu i mobilu,
// externě a bezpečně, s cílem min. 44 px.
const footer = read('src/components/Footer.tsx');
assert.ok(footer.includes("from '../config/socialLinks'"));
assert.equal(footer.split('href={FACEBOOK_PAGE_URL}').length - 1, 2, 'stránka v patičce 2× (desktop+mobil)');
assert.equal(footer.split('href={FACEBOOK_GROUP_URL}').length - 1, 2, 'skupina v patičce 2× (desktop+mobil)');
assert.ok(footer.includes('target="_blank" rel="noopener noreferrer"'));

// Kontakt: karta sociálních sítí s oběma odkazy a pravdivým
// varováním (citlivé údaje ne, není to krizová linka).
const contact = read('src/components/public/ContactView.tsx');
assert.ok(contact.includes('href={FACEBOOK_PAGE_URL}'));
assert.ok(contact.includes('href={FACEBOOK_GROUP_URL}'));
assert.ok(contact.includes('Citlivé údaje o dětech ani spisu tam prosím nepište'));
assert.ok(contact.includes('Facebook není krizová linka'));

// Manuál: položka Facebook v sekci Komunita, hledání ji najde
// i bez diakritiky, odkaz vede na oficiální stránku.
const komunita = USER_MANUAL_SECTIONS.find((s) => s.id === 'komunita');
const fb = komunita?.articles.find((a) => a.id === 'facebook');
assert.ok(fb, 'manuál má položku facebook');
assert.equal(fb?.link, FACEBOOK_PAGE_URL);
assert.ok(fb?.summary.includes('Sofie'));
assert.ok(fb?.summary.includes('112'));
const found = filterManualSections(USER_MANUAL_SECTIONS, 'facebook skupina');
assert.ok(found.some((s) => s.articles.some((a) => a.id === 'facebook')));

// Externí odkazy v manuálu se otevírají bezpečně v novém okně.
const manualPage = read('src/components/public/UserManualPage.tsx');
assert.ok(manualPage.includes("article.link.startsWith('http')"));
assert.ok(manualPage.includes("rel: 'noopener noreferrer'"));

// JSON-LD organizace uvádí stránku v sameAs (propojení pro
// vyhledávače), changelog propojení pravdivě zmiňuje.
const index = read('index.html');
assert.ok(index.includes('"sameAs": ["https://www.facebook.com/profile.php?id=61597518761912"]'));
const changelogText = JSON.stringify(CHANGELOG_RELEASES[0]);
assert.ok(changelogText.includes('Facebook stránka Táta má právo propojená s portálem'));

console.log('facebook-stranka-propojeni: PASS');
