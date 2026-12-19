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
