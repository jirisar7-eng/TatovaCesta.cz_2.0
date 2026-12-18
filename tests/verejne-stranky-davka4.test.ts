import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');
const exists = (path: string) => existsSync(new URL(`../${path}`, import.meta.url));

describe('Veřejné stránky dávka 4 — navigace/pravdivost', () => {
  test('Footer: WEDOS + wedos.cz, Kalendář na /kalendar, o-nas na /o-projektu', () => {
    const footer = read('src/components/Footer.tsx');
    assert.ok(!footer.includes('VEDOS'));
    assert.ok(footer.includes('WEDOS Internet, a.s.'));
    assert.ok(footer.includes('https://www.wedos.cz'));
    assert.ok(footer.includes("handleNav('/kalendar')"));
    assert.ok(!footer.includes("handleNav('/agenda')"));
    assert.ok(!footer.includes("handleNav('/o-nas')"));
    assert.ok(footer.includes("handleNav('/o-projektu')"));
  });

  test('SponsorsView smazaná a bez importu', () => {
    assert.ok(!exists('src/components/public/SponsorsView.tsx'));
    assert.ok(!read('src/components/public/PublicPortal.tsx').includes('SponsorsView'));
  });

  test('navigation: CoParent /coparent-hub, dobrovolníci /dobrovolnictvi', () => {
    const nav = read('src/config/navigation.ts');
    assert.ok(nav.includes("id: 'cat-coparent'"));
    assert.ok(nav.includes("labelKey: 'CoParent Hub — Nástroj pro rodiče', url: '/coparent-hub'"));
    assert.ok(!nav.includes("url: '/portal/coparent'"));
    assert.ok(nav.includes("labelKey: 'Hledáme dobrovolníky', url: '/dobrovolnictvi'"));
    assert.ok(!nav.includes("url: '/dobrovolnici'"));
  });

  test('canonical: About /o-projektu, Partners /partneri, Volunteers /dobrovolnictvi', () => {
    assert.ok(read('src/components/public/AboutView.tsx').includes('canonicalPath="/o-projektu"'));
    assert.ok(read('src/components/public/PartnersView.tsx').includes('canonicalPath="/partneri"'));
    const volunteers = read('src/components/public/VolunteersPage.tsx');
    assert.ok(volunteers.includes('canonicalPath="/dobrovolnictvi"'));
    assert.ok(!volunteers.includes('canonicalPath="/o-projektu/dobrovolnici"'));
  });

  test('homepage CTA kotva: SituationSelectorAdapter renderuje id, překlep Vlašte pryč', () => {
    const adapter = read('src/puck/adapters/homepage/SituationSelectorAdapter.tsx');
    assert.ok(adapter.includes('id?: string'));
    assert.ok(adapter.includes('<section id={id}'));
    const data = read('src/puck/defaultPageData.ts');
    assert.ok(data.includes("ctaUrl: '#situace-home'"));
    assert.ok(data.includes("id: 'situace-home'"));
    assert.ok(!data.includes('Vlašte'));
  });

  test('CrisisCommunityPortal: Nonstop jen pro nonstop linky, ostatní oddělené, karty jsou button', () => {
    const portal = read('src/components/public/community/CrisisCommunityPortal.tsx');
    assert.ok(portal.includes('Nonstop linky (24/7)'));
    assert.ok(portal.includes('Další linky pomoci (nejsou nonstop)'));
    assert.ok(!portal.includes('Nonstop Krizové linky psychické pomoci'));
    assert.ok(portal.includes('nonstopHelplines'));
    assert.ok(portal.includes('otherHelplines'));
    // Liga otevřených mužů není nonstop
    const lom = portal.slice(portal.indexOf('Liga otevřených mužů'), portal.indexOf('Pražská linka důvěry'));
    assert.ok(lom.includes('nonstop: false'));
    assert.ok(!/<div[^>]*onClick/.test(portal), 'žádný klikací div');
    assert.ok(portal.includes('onClick={() => onNavigate(card.path)}'));
  });

  test('Logo je klávesnicí ovladatelné (button při onClick)', () => {
    const logo = read('src/components/common/Logo.tsx');
    assert.ok(logo.includes('<button'));
    assert.ok(logo.includes('type="button"'));
    assert.ok(logo.includes('aria-label="Táta má právo"'));
    assert.ok(!/<div[^>]*onClick/.test(logo), 'žádný klikací div v Logu');
  });

  test('mrtvý duplicitní kontaktní formulář a falešný handler smazané', () => {
    const routes = read('src/components/public/portal/contactLegalRoutes.tsx');
    assert.ok(!routes.includes('handleContactSubmit'));
    assert.ok(!routes.includes('Kontaktní formulář poradny'));
    assert.ok(routes.includes('<CmsPageRenderer slug="kontakt"'));
    const portal = read('src/components/public/PublicPortal.tsx');
    assert.ok(!portal.includes('handleContactSubmit'));
    assert.ok(!portal.includes('contactSubmitted'));
    assert.ok(!read('src/components/public/portal/routeContext.ts').includes('contact'));
  });

  test('spolek formulace pravdivě jako projekt/připravovaný spolek', () => {
    for (const f of [
      'src/config/navigation.ts',
      'src/components/public/SitemapPage.tsx',
      'src/components/common/CookieConsentBanner.tsx',
      'src/components/header/CompactControls.tsx',
      'src/components/header/StandardControls.tsx',
    ]) {
      const src = read(f);
      assert.ok(!src.includes('Mise spolku'), f);
      assert.ok(!src.includes('činnosti spolku'), f);
      assert.ok(!src.includes('smlouvy se spolkem'), f);
      assert.ok(!src.includes('dokumenty spolku'), f);
      assert.ok(!src.includes('Stanovy spolku'), f);
      assert.ok(!src.includes('zprávách spolku'), f);
      assert.ok(!src.includes('Team Center (Spolek)'), f);
    }
    assert.ok(read('src/components/public/SitemapPage.tsx').includes('připravovaný spolek'));
    assert.ok(read('src/components/public/SitemapPage.tsx').includes("path: '/dobrovolnictvi'"));
  });
});
