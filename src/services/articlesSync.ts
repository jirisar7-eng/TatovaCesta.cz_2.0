import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { dbStore } from './dbStore';
import { defaultArticles } from './dbStore/articles';
import type { Article } from '../types';

// Články o opravách portálu a sponzorech (19. 12. 2026) existovaly jen
// v seedu defaultArticles, ale /api/cms/articles čte z Prisma DB, kam se
// seed nikdy nesynchronizoval — v Novinkách na homepage proto chyběly
// (Vývoj portálu 0, Komunita a partneři 0). Tahle synchronizace běží při
// startu serveru stejně jako ensureShortHomepage a do DB doplní právě
// tyhle publikované články. Ruční úpravy z administrace nepřepisuje:
// existující článek s jiným obsahem nechá být (admin mohl text upravit
// nebo článek záměrně odpublikovat).

export const PUBLISHED_SEED_ARTICLE_SLUGS = [
  'zacali-jsme-opravovat-portal-co-uz-funguje-a-co-je-overene',
  'dekujeme-spolecnosti-algotech',
  'dekujeme-spolecnosti-wedos',
  'dekujeme-spolecnosti-forpsi',
] as const;

// Staré články s nedoloženými tvrzeními o bezplatné podpoře; nahrazují je
// pravdivé články výše. Odpublikují se jen tehdy, pokud v DB ještě nesou
// původní nedoložený text.
export const REPLACED_ARTICLE_SLUGS = [
  'algotech-sponzor-cloud-vps',
  'wedos-sponzor-hosting',
  'forpsi-partner-domeny',
] as const;

const UNPROVEN_CLAIM_MARKERS = ['bezplatn', 'věnovala', 'oficiálním sponzorem'];

export function hasUnprovenClaim(text: string): boolean {
  const lower = String(text || '').toLowerCase();
  return UNPROVEN_CLAIM_MARKERS.some((marker) => lower.includes(marker));
}

export type SeedArticleAction = 'create' | 'publish' | 'refresh' | 'keep';

export function seedArticleAction(
  existing: { published: boolean; title: string; content: string } | null | undefined,
  seed: Article,
): SeedArticleAction {
  if (!existing) return 'create';
  if (!existing.published && existing.title === seed.title && existing.content === seed.content) return 'publish';
  // Veřejný článek nesmí popisovat interní administátorské nástroje;
  // starší znění s těmito markery nahradíme aktuálním seedem.
  if (existing.content !== seed.content && /(Mailcow|Cockpit|GitHub Publisher|1227 položek)/.test(existing.content)) return 'refresh';
  return 'keep';
}

export function replacedArticleShouldUnpublish(
  existing: { published: boolean; summary?: string; content: string } | null | undefined,
): boolean {
  if (!existing || !existing.published) return false;
  return hasUnprovenClaim(`${existing.summary || ''} ${existing.content}`);
}

// Pravdivé popisy partnerů (stejné jako v seedu dbStore); v DB se přepíšou
// jen tehdy, pokud ještě nesou nedoložené tvrzení o bezplatné podpoře.
export const TRUTHFUL_PARTNER_DESCRIPTIONS: Record<string, string> = {
  'partner-1': 'ALGOTECH a.s. patří mezi sponzory a technologické partnery projektu Táta má právo. Děkujeme za podporu technického zázemí portálu.',
  'partner-2': 'U WEDOS využíváme webhosting NoLimit a prostor pro soubory projektu ke stažení. Děkujeme za technologickou podporu portálu.',
  'partner-3': 'Doménu tatovacesta.cz obsluhují jmenné servery FORPSI. Děkujeme za podporu doménového zázemí portálu.',
};

export async function ensurePublishedSeedArticles(): Promise<{ created: string[]; published: string[]; unpublished: string[]; partnersFixed: string[] }> {
  const result = { created: [] as string[], published: [] as string[], unpublished: [] as string[], partnersFixed: [] as string[] };
  const seeds = PUBLISHED_SEED_ARTICLE_SLUGS
    .map((slug) => defaultArticles.find((a) => a.slug === slug))
    .filter((a): a is Article => Boolean(a));

  const prismaClient = isPrismaAvailable() ? getPrismaClient() : null;

  for (const seed of seeds) {
    if (prismaClient) {
      try {
        const existing = await prismaClient.article.findUnique({ where: { slug: seed.slug } });
        const action = seedArticleAction(existing, seed);
        if (action === 'create') {
          await prismaClient.article.create({
            data: {
              slug: seed.slug,
              title: seed.title,
              summary: seed.summary,
              content: seed.content,
              published: true,
              categoryName: seed.category,
              createdAt: new Date(seed.createdAt),
            },
          });
          result.created.push(seed.slug);
        } else if (action === 'publish') {
          await prismaClient.article.update({ where: { slug: seed.slug }, data: { published: true } });
          result.published.push(seed.slug);
        } else if (action === 'refresh') {
          await prismaClient.article.update({ where: { slug: seed.slug }, data: { title: seed.title, summary: seed.summary, content: seed.content } });
          result.published.push(seed.slug);
        }
      } catch (err) {
        console.warn(`[ArticlesSync] Prisma sync error pro ${seed.slug}:`, err);
      }
    }
    const inStore = dbStore.articles.find((a) => a.slug === seed.slug);
    if (!inStore) dbStore.articles.unshift({ ...seed, published: true });
    else if (seedArticleAction(inStore, seed) === 'publish') inStore.published = true;
    else if (seedArticleAction(inStore, seed) === 'refresh') { inStore.title = seed.title; inStore.summary = seed.summary; inStore.content = seed.content; }
  }

  for (const slug of REPLACED_ARTICLE_SLUGS) {
    if (prismaClient) {
      try {
        const existing = await prismaClient.article.findUnique({ where: { slug } });
        if (replacedArticleShouldUnpublish(existing)) {
          await prismaClient.article.update({ where: { slug }, data: { published: false } });
          result.unpublished.push(slug);
        }
      } catch (err) {
        console.warn(`[ArticlesSync] Prisma unpublish error pro ${slug}:`, err);
      }
    }
    const inStore = dbStore.articles.find((a) => a.slug === slug);
    if (inStore && replacedArticleShouldUnpublish(inStore)) inStore.published = false;
  }

  for (const [partnerId, description] of Object.entries(TRUTHFUL_PARTNER_DESCRIPTIONS)) {
    if (prismaClient) {
      try {
        const existing = await prismaClient.partner.findUnique({ where: { id: partnerId } });
        if (existing && hasUnprovenClaim(existing.description)) {
          await prismaClient.partner.update({ where: { id: partnerId }, data: { description } });
          result.partnersFixed.push(partnerId);
        }
      } catch (err) {
        console.warn(`[ArticlesSync] Prisma partner sync error pro ${partnerId}:`, err);
      }
    }
    const inStore = dbStore.partners.find((p) => p.id === partnerId);
    if (inStore && hasUnprovenClaim(inStore.description)) inStore.description = description;
  }

  if (result.created.length || result.published.length || result.unpublished.length || result.partnersFixed.length) {
    console.log(`[ArticlesSync] Články synchronizovány: vytvořené=${result.created.join(',') || '-'} publikované=${result.published.join(',') || '-'} odpublikované=${result.unpublished.join(',') || '-'} partneři=${result.partnersFixed.join(',') || '-'}.`);
  }
  return result;
}
