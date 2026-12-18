import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');
describe('Stránka sponzorů a partnerů', () => {
  test('načítá data z administrace a články, ne pevný seznam', () => {
    const s = read('src/components/public/PartnersView.tsx');
    assert.ok(s.includes("fetch('/api/partners')"));
    assert.ok(s.includes("fetch('/api/cms/articles')"));
    assert.ok(!s.includes('SPONSORS_DATA'));
    assert.ok(s.includes('podmínky spolupráce zde neuvádíme'));
  });
  test('odkazy z menu a patičky', () => {
    assert.ok(read('src/config/navigation.ts').includes("url: '/partneri'"));
    assert.ok(read('src/components/Footer.tsx').includes("handleNav('/partneri')"));
  });
});
