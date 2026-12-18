import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');
const exists = (path: string) => existsSync(new URL(`../${path}`, import.meta.url));
const size = (path: string) => statSync(new URL(`../${path}`, import.meta.url)).size;

describe('Rastrová grafika místo SVG (logo, hero, sekce)', () => {
  test('nové obrázky existují a jsou rozumně velké pro mobil', () => {
    for (const f of ['public/images/logo.webp', 'public/images/hero-otec-syn.webp',
      'public/images/krizova-pomoc.webp', 'public/images/pravni-pomoc.webp']) {
      assert.ok(exists(f), f);
      assert.ok(size(f) < 400_000, `${f} je příliš velký`);
    }
  });

  test('žádný odkaz na odstraněnou public/icon.svg', () => {
    assert.equal(exists('public/icon.svg'), false);
    for (const f of ['index.html', 'public/manifest.json', 'public/sw.js',
      'src/context/ThemeContext.tsx', 'src/components/common/Logo.tsx']) {
      assert.ok(!read(f).includes('/icon.svg'), f);
    }
  });

  test('Logo a preloader používají rastrové logo, hero je na homepage', () => {
    assert.ok(read('src/components/common/Logo.tsx').includes('/images/logo.webp'));
    assert.ok(read('index.html').includes('/images/logo.webp'));
    const hero = read('src/components/public/Hero.tsx');
    assert.ok(hero.includes('/images/hero-otec-syn.webp'));
    assert.ok(hero.includes('umělou inteligencí'), 'AI fotografie musí být označená');
  });

  test('sekční obrázky krizové a právní pomoci jsou zapojené s alt textem', () => {
    const r = read('src/components/public/CmsPageRenderer.tsx');
    assert.ok(r.includes('/images/krizova-pomoc.webp'));
    assert.ok(r.includes('/images/pravni-pomoc.webp'));
    assert.ok(r.includes('alt={img.alt}'));
  });

  test('manifest a dynamický manifest deklarují pravdivé typy ikon', () => {
    const m = JSON.parse(read('public/manifest.json'));
    assert.ok(m.icons.every((i: any) => !i.src.endsWith('.svg')));
    const theme = read('src/context/ThemeContext.tsx');
    assert.ok(!theme.includes('"/favicon.ico",\n        "sizes": "any",\n        "type": "image/svg+xml"'));
  });
});
