import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');
const slugs = (src: string) => [...src.matchAll(/slug: '([^']+)'/g)].map((m) => m[1]);

describe('Veřejné stránky dávka 2 — právní (18. 12. 2026)', () => {
  test('LegalGuideDynamicView volá /slug/:slug a server ho má před /:id', () => {
    const view = read('src/components/public/legal/LegalGuideDynamicView.tsx');
    assert.ok(view.includes('`/api/cms/legal-guides/slug/${encodeURIComponent(slug)}`'));
    assert.ok(!view.includes('`/api/cms/legal-guides/${encodeURIComponent(slug)}`'));
    const routes = read('src/routes/academyRoutes.ts');
    const slugRoute = routes.indexOf("router.get('/api/cms/legal-guides/slug/:slug'");
    const idRoute = routes.indexOf("router.get('/api/cms/legal-guides/:id'");
    assert.ok(slugRoute >= 0 && idRoute > slugRoute, 'slug route musí být registrovaná před :id');
    assert.ok(routes.includes('CmsService.getLegalGuideBySlug(req.params.slug)'));
  });

  test('zdravotni-pece podstránky (subPath) dynamický hub nepřepíše', () => {
    const view = read('src/components/public/legal/LegalGuideDynamicView.tsx');
    assert.ok(view.includes('subPath'));
    assert.ok(view.includes('const isSubpage'));
    assert.ok(view.includes('if (isSubpage) { setLoading(false); return; }'), 'pro podstránku se hub nenačítá');
    assert.ok(view.includes('if (isSubpage) {\n    return <>{fallbackComponent}</>;'));
    const routes = read('src/components/public/portal/legalAcademyRoutes.tsx');
    assert.ok(routes.includes('slug="zdravotni-pece" subPath={subPath}'));
    assert.ok(routes.includes('<HealthcareGuideView subPath={subPath}'));
  });

  test('hub co-nedelat má 7 podstránek, všechny v MENU i s obsahem', () => {
    const hub = read('src/config/hubSubpages.ts');
    const block = hub.slice(hub.indexOf("'co-nedelat': ["));
    const sub = slugs(block.slice(0, block.indexOf('],')));
    assert.deepEqual(sub, [
      'co-nedelat/komunikace', 'co-nedelat/predavani', 'co-nedelat/dite',
      'co-nedelat/osp', 'co-nedelat/soud', 'co-nedelat/socialni-site', 'co-nedelat/ai',
    ]);
    const menu = new Set(slugs(read('src/services/PageService.ts')));
    const puck = read('src/puck/practicalExpansionData.ts');
    for (const slug of sub) {
      assert.ok(menu.has(slug), `${slug} chybí v MENU_MODULE_PAGES`);
      assert.ok(puck.includes(`'${slug}'`), `${slug} nemá Puck obsah`);
    }
  });

  test('MENU_MODULE_PAGES nemá osiřelé slugy bez obsahu (tvrzeni 9, ospod-a-z 3, dokumentace 2)', () => {
    const menu = slugs(read('src/services/PageService.ts'));
    const orphans = [
      'tvrzeni-druheho-rodice/dite-je-prilis-male', 'tvrzeni-druheho-rodice/rodice-se-nedomluvi',
      'tvrzeni-druheho-rodice/otec-je-agresor', 'tvrzeni-druheho-rodice/otec-neplati-alimenty',
      'tvrzeni-druheho-rodice/dite-ma-krouzky', 'tvrzeni-druheho-rodice/otec-chce-stridavku-pro-penize',
      'tvrzeni-druheho-rodice/dite-je-nemocne', 'tvrzeni-druheho-rodice/otec-nema-zkusenosti',
      'tvrzeni-druheho-rodice/soudni-znalec-nedoporucil',
      'ospod-a-z/domaci-setreni', 'ospod-a-z/co-aktivne-rikat', 'ospod-a-z/stiznost-175',
      'dokumentace-a-dokazy/jak-dokumentovat', 'dokumentace-a-dokazy/nahravky',
    ];
    for (const slug of orphans) assert.ok(!menu.includes(slug), `osiřelý ${slug} zůstal v MENU`);
    // Podstránky s obsahem (hub) v MENU zůstávají.
    for (const slug of slugs(read('src/config/hubSubpages.ts'))) {
      assert.ok(menu.includes(slug), `hub slug ${slug} chybí v MENU`);
    }
  });

  test('HealthcareGuideView i podstránky mají px-4', () => {
    const hub = read('src/components/public/legal/HealthcareGuideView.tsx');
    assert.ok(hub.includes('px-4 sm:px-6 max-w-5xl mx-auto'));
    const dir = new URL('../src/components/public/legal/healthcare/', import.meta.url);
    const subpages = readdirSync(dir).filter((f) => f.endsWith('Subpage.tsx'));
    assert.equal(subpages.length, 9);
    for (const f of subpages) {
      assert.ok(read(`src/components/public/legal/healthcare/${f}`).includes('px-4 sm:px-6 max-w-4xl mx-auto'), f);
    }
  });

  test('DocumentsView: filtry pokrývají všechny kategorie, TXT, bez cyrilice a bez „Oficiální vzory“', () => {
    const view = read('src/components/public/legal/DocumentsView.tsx');
    const categories = [...view.matchAll(/category: '([^']+)'/g)].map((m) => m[1]);
    assert.ok(new Set(categories).size >= 7, `kategorií je ${new Set(categories).size}`);
    assert.ok(view.includes('Array.from(new Set(DOCUMENT_TEMPLATES.map((d) => d.category)))'));
    assert.ok(view.includes("['all', ...categories].map"));
    assert.ok(view.includes('handleDownloadTxt'));
    assert.ok(view.includes("type: 'text/plain;charset=utf-8'"));
    assert.ok(view.includes('a.download = `${doc.id}.txt`'));
    assert.ok(view.includes('Stáhnout TXT'));
    assert.ok(!/[Ѐ-ӿ]/.test(view), 'v DocumentsView zůstala cyrilice');
    assert.ok(!view.includes('Oficiální Vzory'));
    assert.ok(!view.includes('Oficiální podání') && !view.includes('Oficiální výzva'));
    assert.ok(view.includes('Nejde o oficiální formuláře státní správy'));
  });

  test('ProfileForm: mobilní grid-cols-1 sm:2/3 a samostatné pole PSČ', () => {
    const form = read('src/components/public/ai/forms/ProfileForm.tsx');
    assert.ok(!/className="grid grid-cols-[23] /.test(form), 'zůstal pevný více-sloupcový grid');
    assert.ok(!/className="col-span-/.test(form), 'zůstal col-span bez sm: (přeteče mobil)');
    assert.ok(form.includes('grid-cols-1 sm:grid-cols-2'));
    assert.ok(form.includes('grid-cols-1 sm:grid-cols-3'));
    assert.ok(form.includes('value={profile.zip}'));
    assert.ok(form.includes('autoComplete="postal-code"'));
    assert.ok(!form.includes('PSČ a Město'));
    // PSČ se skutečně propisuje do generovaného dokumentu.
    assert.ok(read('src/components/public/ai/forms/useAiForms.ts').includes('profile.zip'));
  });

  test('Kalkulačka výživného má canonicalPath shodný s routou', () => {
    assert.ok(read('src/components/public/AlimonyCalculatorView.tsx')
      .includes('canonicalPath="/kalkulacka-vyzivneho"'));
    assert.ok(read('src/components/public/portal/communityAiRoutes.tsx')
      .includes("slug === 'kalkulacka-vyzivneho'"));
  });
});
