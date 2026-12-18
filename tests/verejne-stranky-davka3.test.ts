import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');

describe('Veřejné stránky – dávka 3', () => {
  test('LegalDocsPage čte veřejný endpoint, ne admin seznam', () => {
    const page = read('src/pages/LegalDocsPage.tsx');
    assert.ok(page.includes("apiFetch('/api/compliance/docs/public')"));
    assert.ok(!page.includes("apiFetch('/api/compliance/docs')"), 'admin endpoint nesmí číst veřejná stránka');
    assert.ok(page.includes('/api/compliance/docs/public/${encodeURIComponent(doc.key)}'), 'detail s obsahem');
    assert.ok(!page.includes("'guest-user'"));
    const routes = read('src/routes/complianceRoutes.ts');
    assert.ok(routes.includes("router.get('/api/compliance/docs/public'"));
    assert.ok(routes.includes("router.get('/api/compliance/docs', requireAuth"), 'admin seznam zůstává chráněný');
  });

  test('podpisy kodexu a dohody vyžadují přihlášení serverově i v UI', () => {
    const routes = read('src/routes/complianceRoutes.ts');
    assert.ok(routes.includes("router.post('/api/compliance/volunteer-agreement/sign', requireAuth"));
    assert.ok(routes.includes("router.post('/api/compliance/volunteer-codex/sign', requireAuth"));
    assert.ok(!routes.includes("'volunteer-guest'"));

    const codex = read('src/components/public/VolunteerCodexPage.tsx');
    assert.ok(!codex.includes('dobrovolnik@tatovacesta.cz'), 'žádný falešný e-mail');
    assert.ok(codex.includes('Kodex lze elektronicky podepsat jen po přihlášení'));
    assert.ok(codex.includes("onNavigate?.('/login')"));
    assert.ok(!codex.includes('akceptován v tomto zařízení'), 'žádný falešný úspěch podpisu');

    const hook = read('src/components/public/volunteerAgreement/useVolunteerAgreement.ts');
    assert.ok(hook.includes('isAuthenticated'));
    assert.ok(hook.includes('Pro podepsání dohody se musíte přihlásit.'));
    assert.ok(!hook.includes('Fallback simulation'));
    const form = read('src/components/public/volunteerAgreement/SignatureForm.tsx');
    assert.ok(form.includes('Dohodu lze elektronicky podepsat jen po přihlášení'));
  });

  test('GDPR centrum: hostovi výzva k přihlášení, canonical, tabulka', () => {
    const page = read('src/components/public/GdprComplianceCenterPage.tsx');
    assert.ok(!page.includes('alert('), 'žádné alert()');
    assert.ok(page.includes('canonicalPath="/zasady-ochrany-osobnich-udaju"'));
    assert.ok(page.includes('dostupné po přihlášení'));
    assert.ok(page.includes("onNavigate?.('/login')"));
    assert.ok(page.includes('overflow-x-auto'));
    assert.ok(page.includes('min-w-[640px]'));
    assert.ok(!page.includes("console.error('Consent log error:', err);\n      setConsentLogged(true)"), 'žádný falešný úspěch souhlasu');
  });

  test('AI stránky upozorní na přihlášení, fallback průvodce je šablona', () => {
    const notice = read('src/components/public/ai/AiLoginNotice.tsx');
    assert.ok(notice.includes('AI funkce jsou dostupné po přihlášení'));
    for (const f of ['AiAssistantView', 'AiCaseManagerView', 'AiSimulatorView', 'AiGuideView', 'AiFormsView']) {
      assert.ok(read(`src/components/public/ai/${f}.tsx`).includes('<AiLoginNotice'), f);
    }
    const guide = read('src/components/public/ai/AiGuideView.tsx');
    assert.ok(guide.includes('planIsFallbackTemplate'));
    assert.ok(guide.includes('orientační šablona'));
    assert.ok(guide.includes('nejde o výstup umělé inteligence'));
    // backend AI endpointy skutečně vyžadují přihlášení
    const aiRoutes = read('src/routes/aiRoutes.ts');
    for (const ep of ['/chat', '/guide-plan', '/simulator-evaluate', '/analyze-document', '/biff-convert']) {
      assert.ok(aiRoutes.includes(`router.post('${ep}', requireAuth`), ep);
    }
  });

  test('studie deep-link slug se předá a otevře detail, menu citova-vazba', () => {
    const routes = read('src/components/public/portal/legalAcademyRoutes.tsx');
    assert.ok(routes.includes('<StudyLibraryPage initialSlug={studySlug} />'));
    const page = read('src/components/public/StudyLibraryPage.tsx');
    assert.ok(page.includes('initialSlug'));
    assert.ok(page.includes("'citova-vazba': 'citova-vazba-prehled'"));
    assert.ok(page.includes('setSelectedStudy(match)'));
    assert.ok(page.includes('/api/cms/studies/slug/${encodeURIComponent(wantedSlug)}'));
    assert.ok(read('src/config/navigation.ts').includes("url: '/studie/citova-vazba'"));
  });

  test('sitemap doplňuje chybějící stránky a netvrdí úplnost', () => {
    const page = read('src/components/public/SitemapPage.tsx');
    for (const path of ['/spis', '/komunikace-biff', '/forum', '/podpora', '/zivotni-situace', '/studie/citova-vazba', '/projekty']) {
      assert.ok(page.includes(`path: '${path}'`), path);
    }
    assert.ok(page.includes('AI Simulátor opatrovnických situací'));
    assert.ok(!page.includes('Modelování harmonogramů střídavé péče'));
    assert.ok(!page.includes('Kompletní Mapa Webu'));
    assert.ok(!page.includes('adresář všech'));
    assert.ok(page.includes('Nejde o úplný výčet'));
  });

  test('user manual: žádný mrtvý odkaz, podpora na /podpora, error state', () => {
    const page = read('src/components/public/UserManualPage.tsx');
    assert.ok(!page.includes('href="#"'));
    assert.ok(!page.includes('/portal/podpora'));
    assert.ok(page.includes('href="/podpora"'));
    assert.ok(page.includes('loadError'));
    assert.ok(page.includes('Manuál se nepodařilo načíst'));
  });

  test('novinky: tlačítko bez URL skryté, tags guard, error vs empty', () => {
    const page = read('src/components/public/news/NewsHubView.tsx');
    assert.ok(!page.includes('Více informací'), 'mrtvé tlačítko bez URL pryč');
    assert.ok(page.includes('Array.isArray(news.tags)'));
    assert.ok(page.includes('loadError'));
    assert.ok(page.includes('Novinky se nepodařilo načíst'));
    assert.ok(page.includes('Žádné novinky nenalezeny'), 'empty stav zůstává odlišený');
  });

  test('články a FAQ: loading/error/empty a h1 na stránce', () => {
    const articles = read('src/components/public/ArticlesSection.tsx');
    assert.ok(articles.includes('Načítám články'));
    assert.ok(articles.includes('Články se nepodařilo načíst'));
    assert.ok(articles.includes('Zatím tu nejsou žádné články'));
    assert.ok(articles.includes("asPage ? 'h1' : 'h2'"));

    const faq = read('src/components/public/FaqSection.tsx');
    assert.ok(faq.includes('Načítám časté dotazy'));
    assert.ok(faq.includes('Časté dotazy se nepodařilo načíst'));
    assert.ok(faq.includes('Zatím tu nejsou žádné časté dotazy'));
    assert.ok(faq.includes("asPage ? 'h1' : 'h2'"));

    const routes = read('src/components/public/portal/primaryRoutes.tsx');
    assert.ok(routes.includes('<ArticlesSection onNavigate={onNavigate} asPage />'));
    assert.ok(routes.includes('<FaqSection asPage />'));
  });

  test('wiki: prázdný stav a hledání bez diakritiky', () => {
    const page = read('src/components/public/academy/WikiView.tsx');
    assert.ok(page.includes('Žádný pojem jsme nenašli'));
    assert.ok(page.includes("normalize('NFD')"));
    assert.ok(page.includes('normalizeText(t.term)'));
  });
});
