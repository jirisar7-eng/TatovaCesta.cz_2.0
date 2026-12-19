import assert from 'node:assert';
import { defaultArticles } from '../src/services/dbStore/articles';
import { classifyHomepageArticle } from '../src/puck/adapters/homepageNewsModel';
import { filterPublished, isVisiblePublished } from '../src/utils/publishedVisibility';

const clanek = defaultArticles.find((a) => a.slug === 'zacali-jsme-opravovat-portal-co-uz-funguje-a-co-je-overene');
assert.ok(clanek, 'návrh článku o opravách existuje v seedu');
assert.equal(clanek.published, false, 'článek je návrh, nepublikovaný');
assert.equal(clanek.category, 'Vývoj portálu');
assert.equal(classifyHomepageArticle(clanek as any), 'vyvoj', 'patří do novinek Vývoj portálu');
assert.equal(isVisiblePublished(clanek, undefined), false, 'veřejnost návrh nevidí');
assert.equal(filterPublished([clanek], undefined).length, 0, 'veřejný seznam návrh neobsahuje');
assert.equal(isVisiblePublished(clanek, { role: 'SUPER_ADMIN' }), true, 'administrace návrh vidí');
assert.ok(clanek.content.includes('není připravený jako finální produkce'), 'pravdivý verdikt QA');
assert.ok(clanek.content.includes('nenahrazuje právní poradenství'), 'upozornění na právní poradenství');
assert.ok(!clanek.content.includes('plně funkční'), 'žádné nepodložené tvrzení o plné funkčnosti');

console.log('clanek-opravy-portalu-navrh: PASS');
