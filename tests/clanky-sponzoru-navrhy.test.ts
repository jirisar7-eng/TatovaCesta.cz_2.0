import assert from 'node:assert';
import { defaultArticles } from '../src/services/dbStore/articles';
import { classifyHomepageArticle } from '../src/puck/adapters/homepageNewsModel';
import { filterPublished, isVisiblePublished } from '../src/utils/publishedVisibility';

const slugs = [
  'dekujeme-spolecnosti-algotech',
  'dekujeme-spolecnosti-wedos',
  'dekujeme-spolecnosti-forpsi',
];

for (const slug of slugs) {
  const clanek = defaultArticles.find((a) => a.slug === slug);
  assert.ok(clanek, `návrh článku ${slug} existuje v seedu`);
  assert.equal(clanek.published, false, `${slug} je návrh, nepublikovaný`);
  assert.equal(clanek.category, 'Komunita a partneři');
  assert.equal(classifyHomepageArticle(clanek as any), 'komunita', `${slug} patří do novinek Komunita a partneři`);
  assert.equal(isVisiblePublished(clanek, undefined), false, `veřejnost návrh ${slug} nevidí`);
  assert.equal(filterPublished([clanek], undefined).length, 0, `veřejný seznam návrh ${slug} neobsahuje`);
  assert.equal(isVisiblePublished(clanek, { role: 'SUPER_ADMIN' }), true, `administrace návrh ${slug} vidí`);
  const text = `${clanek.title} ${clanek.summary} ${clanek.content}`.toLowerCase();
  for (const zakazane of ['bezplatn', 'oficiální sponzor', 'věnovala', 'poskytla', 'dohoda', 'smlouv', 'plně funkční']) {
    assert.ok(!text.includes(zakazane), `${slug} netvrdí nedoložené: ${zakazane}`);
  }
}

const wedos = defaultArticles.find((a) => a.slug === 'dekujeme-spolecnosti-wedos');
assert.ok(wedos?.content.includes('webhosting NoLimit'), 'WEDOS: jen ověřené využití NoLimit');

const forpsi = defaultArticles.find((a) => a.slug === 'dekujeme-spolecnosti-forpsi');
assert.ok(forpsi?.content.includes('jmenné servery FORPSI'), 'FORPSI: jen ověřené jmenné servery');
assert.ok(forpsi?.content.includes('19. prosince 2026'), 'FORPSI: datum ověření DNS');

const vsechnySlugy = defaultArticles.map((a) => a.slug);
assert.equal(new Set(vsechnySlugy).size, vsechnySlugy.length, 'slugy článků jsou jedinečné');

console.log('clanky-sponzoru-navrhy: PASS');
