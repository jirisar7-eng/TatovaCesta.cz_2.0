import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  sofieProfile,
  SOFIE_PROFILE_PATH,
  SOFIE_PROFILE_ALIASES,
  SOFIE_OPEN_CHAT_EVENT,
} from '../src/components/sofie/sofieProfileModel';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Profil je veřejný na /sofie (alias /profil-sofie), bez přihlášení.
assert.equal(SOFIE_PROFILE_PATH, '/sofie');
assert.deepEqual([...SOFIE_PROFILE_ALIASES], ['sofie', 'profil-sofie']);
const routes = read('src/components/public/portal/aboutComplianceRoutes.tsx');
assert.ok(routes.includes("slug === 'sofie' || slug === 'profil-sofie'"));
assert.ok(routes.includes('<SofieProfilePage'));
// Záměrně mimo CMS, aby profil nešlo omylem odpublikovat.
assert.ok(!routes.split("slug === 'sofie'")[1].split('return null')[0].includes('CmsPageRenderer'));

// Pravdivost: Sofie je AI, ne člověk ani advokátka; okamžité odpovědi
// nedává ona, osobně odpovídá přes frontu.
assert.equal(sofieProfile.name, 'Sofie');
assert.ok(sofieProfile.badge.includes('AI'));
assert.ok(sofieProfile.intro.includes('umělá inteligence'));
const allText = JSON.stringify(sofieProfile);
assert.ok(allText.includes('Nejsem člověk ani advokátka'));
assert.ok(allText.includes('nejsou právní poradenství'));
assert.ok(allText.includes('Okamžité odpovědi v chatu dává AI asistent portálu, ne já'));
assert.ok(allText.includes('rozhoduje zakladatel Jiří Šár'));
assert.ok(!allText.includes('SUPER_ADMIN'));
assert.ok(sofieProfile.duties.length >= 3);
assert.ok(sofieProfile.boundaries.length >= 3);

// Stránka: SEO, jedno téma, dotykové cíle min. 44 px, text min. 14 px.
const page = read('src/components/public/SofieProfilePage.tsx');
assert.ok(page.includes('canonicalPath={SOFIE_PROFILE_PATH}'));
assert.ok(page.includes('min-h-[44px]'));
assert.ok(!page.includes('text-xs'));
assert.ok(page.includes('Zeptat se Sofie'));

// Tlačítko na profilu skutečně otevře chatovací okno.
assert.equal(SOFIE_OPEN_CHAT_EVENT, 'sofie:open-chat');
assert.ok(page.includes('SOFIE_OPEN_CHAT_EVENT'));
const chat = read('src/components/sofie/SofieChatWindow.tsx');
assert.ok(chat.includes("window.addEventListener('sofie:open-chat'"));

// Profil je najitelný: menu i mapa stránek i sitemap.xml zdroj.
const nav = read('src/config/navigation.ts');
assert.ok(nav.includes("labelKey: 'Sofie — veřejný profil', url: '/sofie'"));
assert.ok(nav.includes("parentId: 'cat-community', visibility: 'public'"));
const sitemapPage = read('src/components/public/SitemapPage.tsx');
assert.ok(sitemapPage.includes("path: '/sofie'"));
const aiContext = read('src/services/aiContextService.ts');
assert.ok(aiContext.includes("publicMap.set('sofie'"));

console.log('verejny-profil-sofie: PASS');
