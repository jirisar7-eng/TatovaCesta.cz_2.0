import assert from 'node:assert';
import fs from 'node:fs';
import { DEFAULT_HOMEPAGE_PUCK_DATA } from '../src/puck/defaultPageData';
import { isLegacyLongHomepage, isPreviousShortHomepage, withHomepageNews } from '../src/puck/homepageGuard';
import { classifyHomepageArticle, firstNonEmptyHomepageNewsGroup, groupHomepageArticles } from '../src/puck/adapters/homepageNewsModel';

const article = (overrides: any) => ({
  id: overrides.slug,
  slug: overrides.slug,
  title: overrides.title || overrides.slug,
  summary: overrides.summary || '',
  content: '',
  published: true,
  category: overrides.category || '',
  createdAt: overrides.createdAt || '2026-12-01T00:00:00.000Z',
  updatedAt: overrides.updatedAt || overrides.createdAt || '2026-12-01T00:00:00.000Z',
  ...overrides,
});

assert.deepEqual(
  DEFAULT_HOMEPAGE_PUCK_DATA.content.map((block: any) => block.type),
  ['HeroBlock', 'SituationSelectorBlock', 'HomepageNewsBlock', 'PrincipleSectionBlock'],
  'krátká homepage obsahuje jeden kompaktní blok novinek',
);
assert.equal(isLegacyLongHomepage(DEFAULT_HOMEPAGE_PUCK_DATA), false, 'novinky nejsou stará dlouhá homepage');

const previous = {
  content: DEFAULT_HOMEPAGE_PUCK_DATA.content.filter((block: any) => block.type !== 'HomepageNewsBlock'),
  root: { props: {} },
};
assert.equal(isPreviousShortHomepage(previous), true, 'předchozí tříbloková homepage se pozná pro migraci');
assert.deepEqual(
  withHomepageNews(previous).content.map((block: any) => block.type),
  ['HeroBlock', 'SituationSelectorBlock', 'HomepageNewsBlock', 'PrincipleSectionBlock'],
  'renderer doplní novinky před princip',
);
assert.equal(withHomepageNews(DEFAULT_HOMEPAGE_PUCK_DATA), DEFAULT_HOMEPAGE_PUCK_DATA, 'novinky se neduplikují');

assert.equal(classifyHomepageArticle(article({ slug: 'a', category: 'Vývoj portálu' })), 'vyvoj');
assert.equal(classifyHomepageArticle(article({ slug: 'b', category: 'Dlouhodobý dopad na vývoj dítěte' })), 'temata');
assert.equal(classifyHomepageArticle(article({ slug: 'c', category: 'Česká praxe a judikatura' })), 'pravo');
assert.equal(classifyHomepageArticle(article({ slug: 'd', category: 'Partneři a Sponzoři' })), 'komunita');
assert.equal(classifyHomepageArticle(article({ slug: 'e', category: 'Praktické rady' })), 'temata');

const groups = groupHomepageArticles([
  article({ slug: 'stary-vyvoj', category: 'Vývoj portálu', createdAt: '2026-12-01T00:00:00.000Z' }),
  article({ slug: 'novy-vyvoj', category: 'Aktualizace portálu', createdAt: '2026-12-03T00:00:00.000Z' }),
  article({ slug: 'novy-vyvoj', category: 'Aktualizace portálu', createdAt: '2026-12-04T00:00:00.000Z' }),
  article({ slug: 'tema', category: 'Psychologie', createdAt: '2026-12-02T00:00:00.000Z' }),
  article({ slug: 'skryty', category: 'Vývoj portálu', published: false, createdAt: '2026-12-05T00:00:00.000Z' }),
], 3);
assert.deepEqual(groups.vyvoj.map((item) => item.slug), ['novy-vyvoj', 'stary-vyvoj'], 'nejnovější první, bez duplicit a nepublikovaných');
assert.equal(groups.temata.length, 1);
assert.equal(firstNonEmptyHomepageNewsGroup(groups), 'vyvoj');

const adapter = fs.readFileSync('src/puck/adapters/HomepageNewsAdapter.tsx', 'utf8');
for (const label of ['Vývoj portálu', 'Novinky v tématech']) {
  assert.ok(fs.readFileSync('src/puck/adapters/homepageNewsModel.ts', 'utf8').includes(label), `kategorie ${label}`);
}
assert.ok(adapter.includes("fetchCmsPublic('/api/cms/articles')"), 'články z CMS');
assert.ok(adapter.includes('role="tablist"'), 'kategorie jako záložky');
assert.ok(adapter.includes('href="/novinky"'), 'odkaz na všechny novinky');
assert.ok(adapter.includes('href={`/clanky/${article.slug || article.id}`}'), 'odkaz na detail článku');

const config = fs.readFileSync('src/puck/config.tsx', 'utf8');
assert.ok(config.includes('HomepageNewsBlock'), 'blok je v Puck administraci');
const sync = fs.readFileSync('src/services/homepageSync.ts', 'utf8');
assert.ok(sync.includes('isPreviousShortHomepage'), 'migrace aktualizuje předchozí krátkou homepage');
console.log('homepage-novinky-kategorie PASS');
