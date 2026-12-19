import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { defaultStudies } from './dbStore/studies';
import type { Study } from '../types';

// Publikované studie (19. 12. 2026) existovaly jen v in-memory seedu
// defaultStudies, ale /api/cms/studies čte z Prisma DB, kam se seed nikdy
// nesynchronizoval — academySeed zakládá jen 3 přehledová témata jako DRAFT.
// Veřejná knihovna studií proto v produkci vracela prázdný seznam a E2E
// test „API publikovaných studií vrací seznam“ padal (0 položek).
// Tahle synchronizace běží při startu serveru stejně jako
// ensurePublishedSeedArticles a do DB doplní publikované studie ze seedu.
// Ruční úpravy z administrace nepřepisuje: existující studii s jiným
// obsahem nechá být (admin mohl text upravit nebo studii odpublikovat).

export type SeedStudyAction = 'create' | 'publish' | 'keep';

export function seedStudyAction(
  existing: { status: string; title: string; authors: string } | null | undefined,
  seed: Study,
): SeedStudyAction {
  if (!existing) return 'create';
  if (existing.status !== 'PUBLISHED' && existing.title === seed.title && existing.authors === seed.authors) return 'publish';
  return 'keep';
}

// Lokální /uploads PDF ze seedu není ověřené (soubor v repu je prázdný
// placeholder); do DB ho proto nezapisujeme, aby knihovna nenabízela
// rozbité stažení. Odkaz na zdroj (DOI) u studie zůstává.
export function seedStudyPdfUrl(seed: Study): string | undefined {
  if (!seed.pdfUrl || seed.pdfUrl.startsWith('/uploads/')) return undefined;
  return seed.pdfUrl;
}

export function publishedSeedStudies(): Study[] {
  return defaultStudies.filter((s) => s.status === 'PUBLISHED');
}

export async function ensurePublishedSeedStudies(): Promise<{ created: string[]; published: string[] }> {
  const result = { created: [] as string[], published: [] as string[] };
  const prismaClient = isPrismaAvailable() ? getPrismaClient() : null;
  if (!prismaClient) return result;

  for (const seed of publishedSeedStudies()) {
    try {
      const existing = await prismaClient.study.findUnique({ where: { slug: seed.slug } });
      const action = seedStudyAction(existing, seed);
      if (action === 'create') {
        const pdfUrl = seedStudyPdfUrl(seed);
        await prismaClient.study.create({
          data: {
            slug: seed.slug,
            title: seed.title,
            originalTitle: seed.originalTitle,
            authors: seed.authors,
            publicationYear: seed.publicationYear,
            publisher: seed.publisher,
            doi: seed.doi,
            sourceUrl: seed.sourceUrl,
            abstract: seed.abstract,
            summary: seed.summary,
            methodology: seed.methodology,
            findings: seed.findings,
            limitations: seed.limitations,
            relevance: seed.relevance,
            keywords: seed.keywords,
            evidenceLevel: seed.evidenceLevel,
            evidenceDirection: seed.evidenceDirection,
            causality: seed.causality,
            sourceType: seed.sourceType,
            category: seed.category,
            status: 'PUBLISHED',
            featured: seed.featured,
            pdfUrl,
            pdfMediaId: pdfUrl ? seed.pdfMediaId : undefined,
            pdfSize: pdfUrl ? seed.pdfSize : undefined,
            createdBy: seed.createdBy,
            updatedBy: seed.updatedBy,
          },
        });
        result.created.push(seed.slug);
      } else if (action === 'publish') {
        await prismaClient.study.update({ where: { slug: seed.slug }, data: { status: 'PUBLISHED' } });
        result.published.push(seed.slug);
      }
    } catch (err) {
      console.warn(`[StudiesSync] Prisma sync error pro ${seed.slug}:`, err);
    }
  }

  if (result.created.length || result.published.length) {
    console.log(`[StudiesSync] Studie synchronizovány: vytvořené=${result.created.length} publikované=${result.published.length}.`);
  }
  return result;
}
