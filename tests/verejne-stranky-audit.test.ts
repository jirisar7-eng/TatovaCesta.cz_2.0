import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');
const slugs = (src: string) => [...src.matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);

describe('Audit veřejných stránek 18. 12. 2026', () => {
  test('každý hub odkaz má seedovanou stránku v MENU_MODULE_PAGES', () => {
    const menu = new Set(slugs(read('src/services/PageService.ts')));
    for (const slug of slugs(read('src/config/hubSubpages.ts'))) {
      assert.ok(menu.has(slug), `hub slug ${slug} chybí v MENU_MODULE_PAGES`);
    }
  });

  test('kontaktní formulář skutečně odesílá na endpoint a úspěch je až po odpovědi', () => {
    const view = read('src/components/public/ContactView.tsx');
    assert.ok(view.includes("apiFetch('/api/system/contact-message'"));
    assert.ok(view.includes('if (!res.ok) throw'));
    const route = read('src/routes/system.ts');
    assert.ok(route.includes("router.post('/contact-message'"));
    assert.ok(route.includes('status(503)'), 'bez DB fail-closed, ne falešný úspěch');
  });

  test('routování má hranici segmentu a zná /ai-admin', () => {
    const app = read('src/App.tsx');
    assert.ok(app.includes('hasSegmentPrefix'));
    assert.ok(app.includes("'/ai-admin'"));
    assert.ok(!app.includes("path.startsWith('/portal')"));
    assert.ok(app.includes('window.location.search + window.location.hash'));
  });

  test('žádné odkazy na neexistující routy z auditu', () => {
    for (const f of ['src/components/Footer.tsx', 'src/components/public/AboutView.tsx',
      'src/components/public/GdprComplianceCenterPage.tsx', 'src/components/public/ai/forms/FormsHeader.tsx']) {
      const src = read(f);
      assert.ok(!src.includes("'/komunita'"), f);
      assert.ok(!src.includes('/p/cookies'), f);
      assert.ok(!src.includes("'/profil'"), f);
      assert.ok(!src.includes("'/ochrana-osobnich-udaju'"), f);
    }
  });

  test('slugy v API voláních jsou kódované', () => {
    assert.ok(read('src/components/public/PublicComplianceView.tsx').includes('encodeURIComponent(slug)'));
    assert.ok(read('src/components/public/legal/LegalGuideDynamicView.tsx').includes('encodeURIComponent(slug)'));
  });
});
