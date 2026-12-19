import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanRegistrText, cleanSubjekty } from '../src/components/public/registr/registrText';
import { seedArticleAction } from '../src/services/articlesSync';
import { INSTANT_UNAVAILABLE_TEXT, welcomeMessage } from '../src/components/sofie/sofieChatModel';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// 1. Chat neslibuje okamžitou odpověď a neukazuje interní chybu.
assert.ok(!INSTANT_UNAVAILABLE_TEXT.includes('registru'));
assert.ok(!INSTANT_UNAVAILABLE_TEXT.includes('klíč'));
assert.ok(welcomeMessage(false).text.includes('pokud je právě dostupný'));

// 2. Přihlášení/registrace mají vlastní titulek, bez interních technologií.
const login = read('src/components/public/LoginPage.tsx');
assert.ok(login.includes('<SeoHead title="Přihlášení"'));
assert.ok(!login.includes('admin@tatovacesta.cz'));
assert.ok(!login.includes('Prisma/PostgreSQL'));
assert.ok(!login.includes('JWT token'));
assert.ok(login.includes('Zapomněli jste heslo?'));
assert.ok(read('src/components/public/RegisterPage.tsx').includes('<SeoHead title="Registrace"'));
// SeoHead nepřidává název webu dvakrát.
assert.ok(read('src/components/public/SeoHead.tsx').includes('cleanTitle'));

// 3. Kalkulačka odmítne záporný příjem (minus se nesmaže).
const calc = read('src/components/public/AlimonyCalculatorView.tsx');
assert.ok(calc.includes('/^\\d+$/'));
assert.ok(!calc.includes("replace(/\\D/g, '')"));
assert.ok(calc.includes('30,4 dne'));

// 4. Generátor: validace, e-mail pole, pravdivý nadpis.
const forms = read('src/components/public/ai/forms/useAiForms.ts');
assert.ok(forms.includes('generationError'));
assert.ok(forms.includes('Dokument zatím nelze vygenerovat'));
assert.ok(read('src/components/public/ai/forms/ProfileForm.tsx').includes('type="email"'));
assert.ok(!read('src/components/public/ai/forms/FormsHeader.tsx').includes('Oficiální Vzory'));

// 5. Fórum: zápis jen pro přihlášené (UI i API), správný zpětný odkaz.
const forum = read('src/components/public/community/ForumView.tsx');
assert.ok(forum.includes('Přihlásit se a založit téma'));
assert.ok(!forum.includes('Zpět na rozcestník Krizové pomoci'));
const forumRoutes = read('src/routes/forumRoutes.ts');
assert.ok(forumRoutes.includes("router.post('/threads', requireAuth"));
assert.ok(forumRoutes.includes("router.post('/threads/:id/posts', requireAuth"));

// 6. Videotéka bez videa neukazuje stopáž ani play.
const video = read('src/components/public/academy/VideothequeView.tsx');
assert.ok(video.includes('Video zatím není nahrané'));
assert.ok(video.includes('video.videoEmbedUrl ?'));

// 7. Novinky slučují CMS články, titulky jsou odkazy.
assert.ok(read('src/routes/newsRoutes.ts').includes('prisma.article.findMany'));
assert.ok(read('src/components/public/news/NewsHubView.tsx').includes('<a href={news.url}'));

// 8. Registr: čištění, deduplikace, stránkování.
assert.equal(cleanRegistrText('PhDr.Alena Nováková'), 'PhDr. Alena Nováková');
assert.equal(cleanRegistrText('Hradec Králov\uFFFD\uFFFD'), 'Hradec Králov');
assert.equal(cleanRegistrText('Praha,kraj'), 'Praha, kraj');
const deduped = cleanSubjekty([
  { type: 'SOUD', name: 'Okresní soud v Jihlavě', city: 'Jihlava', email: 'a@soud.cz', phone: '', reviewCount: 1 },
  { type: 'SOUD', name: 'Okresní soud v Jihlavě', city: 'Jihlava', email: 'x@špatná.cz', phone: '123', reviewCount: 3 },
]);
assert.equal(deduped.length, 1);
assert.equal(deduped[0].email, 'a@soud.cz');
assert.equal(deduped[0].phone, '123');
assert.ok(read('src/components/public/registr/RegistrList.tsx').includes('PAGE_SIZE = 24'));
assert.ok(!read('src/components/public/registr/RegistrAresCard.tsx').includes('P3 –'));

// 9. Aplikace: pravdivý podpis a označené poznámky CZ/SK.
assert.ok(read('src/config/androidApp.ts').includes('debug podpis projektu (mimo Google Play)'));
assert.ok(read('src/components/public/AndroidAppPage.tsx').includes('(slovensky)'));

// 10. Cookies: banner zapojený, nastavení v patičce.
assert.ok(read('src/App.tsx').includes('<CookieConsentBanner />'));
assert.ok(read('src/components/Footer.tsx').includes('Nastavení cookies'));
assert.ok(!read('src/pages/LegalDocsPage.tsx').includes('OFICIÁLNÍ ZNĚNÍ'));

// 11. Mapa stránek: prázdný stav a skutečné odkazy.
const sitemap = read('src/components/public/SitemapPage.tsx');
assert.ok(sitemap.includes('Nic jsme nenašli'));
assert.ok(sitemap.includes('href={item.path}'));

// 12. Loader neschovává obsah za inicializací.
assert.ok(read('src/components/common/GlobalStartupLoader.tsx').includes('removePreloader();'));
assert.ok(read('index.html').includes('var tips = ['));

// 13.–17. Texty, články, patička, kontakt, rychlé volby.
const ai = read('src/components/public/ai/AiAssistantView.tsx');
assert.ok(ai.includes('ReactMarkdown'));
assert.ok(!ai.includes('náho AI'));
assert.ok(read('src/components/public/ArticleCard.tsx').includes('Pomoc a podpora'));
assert.ok(read('src/components/public/ArticleDetailView.tsx').includes('normalizedContent'));
assert.ok(read('src/components/Footer.tsx').includes('Vytvořeno s láskou'));
assert.ok(read('src/components/Footer.tsx').includes('href="/kontakt"'));
const contact = read('src/components/public/ContactView.tsx');
assert.ok(contact.includes('mailto:info@tatovacesta.cz'));
assert.ok(contact.includes('privacyConsent'));
assert.ok(read('src/components/sofie/SofieChatWindow.tsx').includes('flex flex-wrap gap-1.5'));

// Článek s interními nástroji se při synchronizaci obnoví.
assert.equal(
  seedArticleAction(
    { published: true, title: 'x', content: 'Mailcow a Cockpit' },
    { title: 'x', content: 'veřejné znění' } as any,
  ),
  'refresh',
);

console.log('audit-realneho-uzivatele: PASS');
