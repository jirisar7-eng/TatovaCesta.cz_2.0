import type { Article } from '../../types';

export const HOMEPAGE_NEWS_GROUPS = [
  { id: 'vyvoj', label: 'Vývoj portálu', description: 'Nové funkce, opravy a změny na portálu.' },
  { id: 'temata', label: 'Novinky v tématech', description: 'Praktické rady, výzkum a témata kolem péče o dítě.' },
  { id: 'pravo', label: 'Právo a judikatura', description: 'Legislativa, soudní praxe a důležitá rozhodnutí.' },
  { id: 'komunita', label: 'Komunita a partneři', description: 'Příběhy, komunita, dobrovolníci a partneři projektu.' },
] as const;

export type HomepageNewsGroupId = typeof HOMEPAGE_NEWS_GROUPS[number]['id'];
export type HomepageNewsGroups = Record<HomepageNewsGroupId, Article[]>;

const normalize = (value: unknown): string => String(value || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase();

const includesAny = (value: string, words: string[]): boolean => words.some((word) => value.includes(word));

export function classifyHomepageArticle(article: Article): HomepageNewsGroupId {
  const category = normalize(article.category);
  const heading = normalize(`${article.title} ${article.summary}`);

  // „Vývoj dítěte“ je téma péče, ne vývoj portálu.
  const isChildDevelopment = includesAny(category, ['vyvoj ditete', 'vyvoj deti']);
  if (!isChildDevelopment && (
    includesAny(category, ['vyvoj portalu', 'aktualizace portalu', 'novinky portalu', 'vyvoj projektu', 'release', 'verze', 'systemove aktualizace'])
    || includesAny(heading, ['nova funkce portalu', 'aktualizace portalu', 'vyvoj portalu', 'nova verze portalu'])
  )) return 'vyvoj';

  if (includesAny(category, ['partner', 'sponzor', 'komunit', 'pribeh', 'dobrovoln'])) return 'komunita';
  if (includesAny(category, ['judikatura', 'pravo', 'legislativ', 'soudni praxe', 'ceska praxe'])) return 'pravo';
  return 'temata';
}

const articleTime = (article: Article): number => {
  const time = Date.parse(article.updatedAt || article.createdAt || '');
  return Number.isFinite(time) ? time : 0;
};

export function groupHomepageArticles(articles: Article[], limitPerGroup = 3): HomepageNewsGroups {
  const groups: HomepageNewsGroups = { vyvoj: [], temata: [], pravo: [], komunita: [] };
  const seen = new Set<string>();
  const limit = Math.max(1, Math.min(6, Math.floor(limitPerGroup) || 3));

  [...articles]
    .filter((article) => article && article.published !== false && article.title)
    .sort((a, b) => articleTime(b) - articleTime(a))
    .forEach((article) => {
      const key = article.slug || article.id;
      if (!key || seen.has(key)) return;
      seen.add(key);
      const group = classifyHomepageArticle(article);
      if (groups[group].length < limit) groups[group].push(article);
    });

  return groups;
}

export function firstNonEmptyHomepageNewsGroup(groups: HomepageNewsGroups): HomepageNewsGroupId {
  return HOMEPAGE_NEWS_GROUPS.find((group) => groups[group.id].length > 0)?.id || 'vyvoj';
}
