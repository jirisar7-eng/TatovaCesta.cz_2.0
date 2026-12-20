import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  assertPublishablePublicContent,
  findPublicPlaceholderMarker,
} from '../src/utils/publicContentGuard';

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('publikační brána pozná placeholder i v Puck JSON a SEO textu', () => {
  assert.equal(
    findPublicPlaceholderMarker({ content: [{ props: { text: 'Stránka je připravena pro budoucí obsah.' } }] }),
    'stránka je připravena pro budoucí obsah',
  );
  assert.equal(findPublicPlaceholderMarker('Sekce se připravuje.'), 'sekce se připravuje');
  assert.equal(findPublicPlaceholderMarker('Skutečný obsah o péči o dítě.'), null);
  assert.throws(
    () => assertPublishablePublicContent('Nadpis', 'Lorem ipsum dolor sit amet'),
    /nelze publikovat/,
  );
  assert.doesNotThrow(() => assertPublishablePublicContent('Nadpis', 'Skutečný obsah.'));
});

test('placeholder nelze publikovat přes CMS stránky, články, sekce ani editor', () => {
  const pages = read('src/services/cms/pages.ts');
  const content = read('src/services/cms/content.ts');
  const pageRoutes = read('src/routes/pageRoutes.ts');
  const agentAdmin = read('src/routes/agentAdminRoutes.ts');

  // Vytvoření i aktualizace stránky/článku ověřují efektivní publikovaný stav.
  assert.match(pages, /assertPagePublishable\(\{ \.\.\.pageData, published: pageData\.published \?\? true \}\)/);
  assert.match(pages, /assertPagePublishable\(\{ \.\.\.existing, \.\.\.pageData \}\)/);
  assert.match(content, /assertArticlePublishable\(\{ \.\.\.artData, published: artData\.published \?\? true \}\)/);
  assert.match(content, /assertArticlePublishable\(\{ \.\.\.existing, \.\.\.artData \}\)/);

  // Koncept zůstává možný, odpublikování také; neznámý stav je fail-closed.
  assert.match(pages, /if \(page\?\.published === false\) return;/);
  assert.match(content, /if \(article\?\.published === false\) return;/);
  assert.match(pages, /Stránku nelze ověřit před publikací/);
  assert.match(content, /Článek nelze ověřit před publikací/);

  // Sekce publikované stránky a editorový upsert nesmí bránu obejít.
  assert.match(pages, /parent\.published !== false/);
  assert.match(pageRoutes, /lookupFailed \|\| existingPage\?\.published !== false/);
  assert.match(pageRoutes, /assertPublishablePublicContent\(title, formattedContent\)/);
  assert.match(agentAdmin, /assertCmsCollectionPublishable\(createData\)/);
  assert.match(agentAdmin, /assertCmsCollectionPublishable\(\{ \.\.\.existing, \.\.\.data \}\)/);
});

test('veřejné stránky neslibují poradnu, garanci, mentora ani odpověď', () => {
  const files = [
    'src/components/public/ContactView.tsx',
    'src/components/public/UserManualPage.tsx',
    'src/components/public/SitemapPage.tsx',
    'src/components/public/community/CrisisCommunityPortal.tsx',
    'src/components/public/community/LegalHelpView.tsx',
    'src/components/public/legal/CaseLawView.tsx',
    'src/puck/defaultPageData.ts',
    'src/puck/adapters/HeroAdapter.tsx',
    'src/services/PageService.ts',
    'src/services/dbStore/pages.ts',
    'src/routes/system.ts',
  ];
  const all = files.map(read).join('\n');
  for (const forbidden of [
    'Bezplatná právní poradna',
    'Odborná právní poradna',
    'poradenský tým se vám ozve',
    'ozveme se co nejdříve',
    'garantující střídavou péči',
    'garantující právo na oba rodiče',
    's garancí Kodexu',
    'Reálné anonymizované příběhy',
    'Reálné anonymizované kazuistiky',
    'Reálné příběhy a zkušenosti otců',
    'propojení se zkušeným mentorem',
    'spolupracujícími odborníky a advokáty',
    'rychlou a bezplatnou právní radu',
    'AI Asistent Synthesis OS',
    'trénovaného na českém opatrovnickém právu',
    'ověřenými vzory podání',
    'Celá databáze rozsudků',
    'přísnou anonymizací',
    'Spojení s ověřenými dobrovolníky',
  ]) {
    assert.ok(!all.includes(forbidden), forbidden);
  }

  assert.ok(all.includes('Nejde o právní poradenství'));
  assert.ok(all.includes('Modelové ilustrační kazuistiky'));
  assert.ok(all.includes('Přidělení mentora'));
  assert.ok(all.includes('odpověď ani lhůtu odpovědi nemůžeme zaručit'));
  assert.ok(all.includes('anonymitu však nelze zaručit'));
});
