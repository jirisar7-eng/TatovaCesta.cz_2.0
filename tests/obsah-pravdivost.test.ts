import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

describe('Pravdivost obsahu', () => {
  test('právní dokumenty mají provozovatele a banner revize', () => {
    const s = read('src/data/legalDocuments.ts');
    assert.ok(!s.includes('[REQUIRES_ADMIN_INPUT]'));
    assert.ok(s.includes('Jiří Šár, fyzická osoba'));
    assert.ok((s.match(/čeká na odbornou revizi/g) || []).length >= 7);
  });
  test('žádný VEDOS ani tatavacesta v klíčových souborech', () => {
    for (const f of ['src/components/Footer.tsx','src/components/public/PartnersView.tsx','src/services/dbStore/articles.ts'])
      assert.ok(!read(f).includes('VEDOS'), f);
    assert.ok(!read('src/components/public/VolunteerCodexPage.tsx').includes('tatavacesta'));
  });
  test('placeholder stránky nejsou publikované', () => {
    for (const f of ['src/services/dbStore/pages.ts','src/services/seedContent.ts']) {
      const s = read(f);
      assert.ok(!/Stránka je připravena pro budoucí obsah\..{0,400}?published: true/s.test(s), f);
    }
  });
  test('FAQ má novelu 2026 a krizové číslo', () => {
    const s = read('src/services/dbStore/miscContent.ts');
    assert.ok(s.includes('268/2025') && s.includes('112') && s.includes('faq-8'));
  });
  test('publikační brána blokuje TO VERIFY markery', () => {
    assert.ok(read('src/services/compliancePublish.ts').includes("'[TO VERIFY'"));
  });
});
