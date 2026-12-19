import assert from 'node:assert';
import { defaultArticles } from '../src/services/dbStore/articles';
import { groupHomepageArticles } from '../src/puck/adapters/homepageNewsModel';
import {
  PUBLISHED_SEED_ARTICLE_SLUGS,
  REPLACED_ARTICLE_SLUGS,
  hasUnprovenClaim,
  seedArticleAction,
  replacedArticleShouldUnpublish,
  TRUTHFUL_PARTNER_DESCRIPTIONS,
} from '../src/services/articlesSync';
import { dbStore } from '../src/services/dbStore';

// Publikované články existují v seedu a jsou publikované.
for (const slug of PUBLISHED_SEED_ARTICLE_SLUGS) {
  const clanek = defaultArticles.find((a) => a.slug === slug);
  assert.ok(clanek, `${slug} existuje v seedu`);
  assert.equal(clanek.published, true, `${slug} je publikovaný`);
}

// Staré sponzorské články s nedoloženými tvrzeními jsou odpublikované.
for (const slug of REPLACED_ARTICLE_SLUGS) {
  const clanek = defaultArticles.find((a) => a.slug === slug);
  assert.ok(clanek, `${slug} existuje v seedu`);
  assert.equal(clanek.published, false, `${slug} je odpublikovaný`);
  assert.ok(hasUnprovenClaim(`${clanek.summary} ${clanek.content}`), `${slug} nese nedoložené tvrzení`);
}

// Novinky na homepage: Vývoj portálu i Komunita a partneři mají články.
const groups = groupHomepageArticles(defaultArticles as any);
assert.ok(groups.vyvoj.some((a) => a.slug === 'zacali-jsme-opravovat-portal-co-uz-funguje-a-co-je-overene'), 'Vývoj portálu obsahuje článek o opravách');
assert.equal(groups.komunita.length, 3, 'Komunita a partneři má 3 články sponzorů');
assert.ok(!groups.komunita.some((a) => REPLACED_ARTICLE_SLUGS.includes(a.slug as any)), 'staré sponzorské články v novinkách nejsou');

// Synchronizace do DB: chybějící vytvořit, vlastní návrh publikovat,
// ručně upravený/odpublikovaný článek z administrace nepřepisovat.
const seed = defaultArticles.find((a) => a.slug === PUBLISHED_SEED_ARTICLE_SLUGS[0])!;
assert.equal(seedArticleAction(null, seed), 'create');
assert.equal(seedArticleAction({ published: false, title: seed.title, content: seed.content }, seed), 'publish');
assert.equal(seedArticleAction({ published: true, title: seed.title, content: seed.content }, seed), 'keep');
assert.equal(seedArticleAction({ published: false, title: 'Upravený nadpis', content: 'jiný text' }, seed), 'keep');

// Odpublikování starých článků jen s nedoloženým textem.
assert.equal(replacedArticleShouldUnpublish({ published: true, content: 'poskytla bezplatný server' }), true);
assert.equal(replacedArticleShouldUnpublish({ published: true, content: 'pravdivý popis bez tvrzení o ceně' }), false);
assert.equal(replacedArticleShouldUnpublish({ published: false, content: 'bezplatný' }), false);
assert.equal(replacedArticleShouldUnpublish(null), false);

// Popisy partnerů v seedu jsou pravdivé, bez nedoložených tvrzení.
for (const partner of dbStore.partners) {
  assert.ok(!hasUnprovenClaim(partner.description), `${partner.id} popis bez nedoloženého tvrzení`);
  assert.equal(partner.description, TRUTHFUL_PARTNER_DESCRIPTIONS[partner.id], `${partner.id} popis sedí se synchronizací`);
}

console.log('novinky-clanky-publikace: PASS');
