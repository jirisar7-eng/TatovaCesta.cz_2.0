import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { dbStore } from './dbStore';
import { DEFAULT_HOMEPAGE_PUCK_DATA } from '../puck/defaultPageData';
import { isLegacyLongHomepage } from '../puck/homepageGuard';

export { isLegacyLongHomepage, parsePuckContent } from '../puck/homepageGuard';

// Krátká homepage (jedno téma: hero + rozcestník situací + princip) je
// v kódu, ale produkční DB drží starou dlouhou Puck stránku a renderer ji
// upřednostní. Seed se při startu nevolá (P0 containment), takže se stará
// verze nikdy nepřepsala. Tahle migrace běží při startu a přepíše jen
// prokazatelně starou dlouhou homepage; krátkou (i ručně upravenou v
// administraci) nechá být.

export const HOMEPAGE_SLUGS = ['home', 'domu'] as const;

export async function ensureShortHomepage(): Promise<{ updated: string[] }> {
  const updated: string[] = [];
  const prismaClient = isPrismaAvailable() ? getPrismaClient() : null;

  for (const slug of HOMEPAGE_SLUGS) {
    if (prismaClient) {
      try {
        const existing = await prismaClient.page.findUnique({ where: { slug } });
        if (existing && isLegacyLongHomepage(existing.content)) {
          await prismaClient.page.update({
            where: { slug },
            data: { content: DEFAULT_HOMEPAGE_PUCK_DATA as any },
          });
          updated.push(slug);
        }
      } catch (err) {
        console.warn(`[HomepageSync] Prisma sync error pro ${slug}:`, err);
      }
    }
    const inStore = dbStore.pages.find((p) => p.slug === slug);
    if (inStore && isLegacyLongHomepage(inStore.content)) {
      inStore.content = DEFAULT_HOMEPAGE_PUCK_DATA as any;
      inStore.updatedAt = new Date().toISOString();
      if (!updated.includes(slug)) updated.push(slug);
    }
  }

  if (updated.length) {
    console.log(`[HomepageSync] Dlouhá homepage nahrazena krátkou (${updated.join(', ')}).`);
  }
  return { updated };
}
