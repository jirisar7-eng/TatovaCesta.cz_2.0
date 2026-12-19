// Čistá logika (bez serverových závislostí), sdílená rendererem i migrací.
const LEGACY_LONG_BLOCKS = new Set([
  'ProcessTimelineBlock',
  'FeatureGridBlock',
  'ArticlesFeedBlock',
  'GuideSectionBlock',
  'WorkspaceSectionBlock',
  'AiSectionBlock',
  'KnowledgeCenterBlock',
  'CtaGridBlock',
  'FooterCtaBlock',
  'LifeSituationsGridBlock',
]);

export function parsePuckContent(content: unknown): { content: any[] } | null {
  let raw: any = content;
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); } catch { return null; }
  }
  if (raw && typeof raw === 'object' && Array.isArray(raw.content)) return raw;
  return null;
}

export function isLegacyLongHomepage(content: unknown): boolean {
  const puck = parsePuckContent(content);
  if (!puck) return true;
  if (puck.content.length > 4) return true;
  return puck.content.some((b: any) => LEGACY_LONG_BLOCKS.has(b?.type));
}

export const HOMEPAGE_NEWS_BLOCK = {
  type: 'HomepageNewsBlock',
  props: {
    id: 'novinky-home',
    title: 'Novinky',
    subtitle: 'Vývoj portálu, novinky v tématech, právo i komunita přehledně na jednom místě.',
    limitPerGroup: 3,
  },
};

export function isPreviousShortHomepage(content: unknown): boolean {
  const puck = parsePuckContent(content);
  if (!puck || puck.content.length !== 3) return false;
  const ids = puck.content.map((b: any) => b?.props?.id);
  const types = puck.content.map((b: any) => b?.type);
  return ids.join('|') === 'hero-home|situace-home|principle-home'
    && types.join('|') === 'HeroBlock|SituationSelectorBlock|PrincipleSectionBlock';
}

export function withHomepageNews<T extends { content: any[] }>(puck: T): T {
  if (!Array.isArray(puck.content) || puck.content.some((b: any) => b?.type === 'HomepageNewsBlock')) return puck;
  if (puck.content.length >= 4) return puck;
  const content = [...puck.content];
  const principleIndex = content.findIndex((b: any) => b?.type === 'PrincipleSectionBlock');
  content.splice(principleIndex >= 0 ? principleIndex : content.length, 0, HOMEPAGE_NEWS_BLOCK);
  return { ...puck, content };
}
