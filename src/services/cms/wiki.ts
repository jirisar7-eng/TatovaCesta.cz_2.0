import { prisma, markPrismaUnavailable, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { Page, PageSection, Category, Article, Faq, NavItem, MediaItem, User, WikiTerm, LegalGuide, LegalGuideChapter, AcademyVideo, Quiz, QuizQuestion, MementoCase } from '../../types';

export class WikiCms {
  // --- WIKI / ENCYKLOPEDIE ---
  static async getWikiTerms(filter?: { status?: string; category?: string; search?: string; letter?: string }): Promise<WikiTerm[]> {
    if (isPrismaAvailable()) {
      try {
        const where: any = {};
        if (filter?.status) where.status = filter.status;
        if (filter?.category && filter.category !== 'all') where.category = filter.category;
        if (filter?.letter && filter.letter !== 'all') where.firstLetter = filter.letter.toUpperCase();
        if (filter?.search) {
          where.OR = [
            { term: { contains: filter.search, mode: 'insensitive' } },
            { definition: { contains: filter.search, mode: 'insensitive' } },
            { citation: { contains: filter.search, mode: 'insensitive' } },
          ];
        }

        const terms = await (prisma as any).wikiTerm.findMany({
          where,
          orderBy: [{ term: 'asc' }],
        });

        return terms.map((t: any) => ({
          id: t.id,
          slug: t.slug,
          term: t.term,
          firstLetter: t.firstLetter,
          category: t.category,
          categoryLabel: t.categoryLabel,
          citation: t.citation || undefined,
          definition: t.definition,
          practicalTips: Array.isArray(t.practicalTips) ? t.practicalTips : [],
          relatedTerms: Array.isArray(t.relatedTerms) ? t.relatedTerms : [],
          order: t.order,
          status: t.status,
          seoTitle: t.seoTitle || undefined,
          seoDescription: t.seoDescription || undefined,
          sources: Array.isArray(t.sources) ? t.sources : [],
          createdBy: t.createdBy || undefined,
          updatedBy: t.updatedBy || undefined,
          createdAt: t.createdAt.toISOString(),
          updatedAt: t.updatedAt.toISOString(),
        }));
      } catch (err) {
        console.warn('Prisma getWikiTerms error, falling back:', err);
      }
    }

    let result = [...dbStore.wikiTerms];
    if (filter?.status) {
      result = result.filter((t) => t.status === filter.status);
    }
    if (filter?.category && filter.category !== 'all') {
      result = result.filter((t) => t.category === filter.category);
    }
    if (filter?.letter && filter.letter !== 'all') {
      result = result.filter((t) => t.firstLetter.toUpperCase() === filter.letter!.toUpperCase());
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase();
      result = result.filter(
        (t) =>
          t.term.toLowerCase().includes(q) ||
          t.definition.toLowerCase().includes(q) ||
          (t.citation && t.citation.toLowerCase().includes(q))
      );
    }

    return result.sort((a, b) => a.term.localeCompare(b.term, 'cs'));
  }

  static async getWikiTermBySlug(slug: string): Promise<WikiTerm | null> {
    if (isPrismaAvailable()) {
      try {
        const t = await (prisma as any).wikiTerm.findUnique({
          where: { slug },
        });
        if (!t) return null;
        return {
          id: t.id,
          slug: t.slug,
          term: t.term,
          firstLetter: t.firstLetter,
          category: t.category,
          categoryLabel: t.categoryLabel,
          citation: t.citation || undefined,
          definition: t.definition,
          practicalTips: Array.isArray(t.practicalTips) ? t.practicalTips : [],
          relatedTerms: Array.isArray(t.relatedTerms) ? t.relatedTerms : [],
          order: t.order,
          status: t.status,
          seoTitle: t.seoTitle || undefined,
          seoDescription: t.seoDescription || undefined,
          sources: Array.isArray(t.sources) ? t.sources : [],
          createdBy: t.createdBy || undefined,
          updatedBy: t.updatedBy || undefined,
          createdAt: t.createdAt.toISOString(),
          updatedAt: t.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getWikiTermBySlug error, falling back:', err);
      }
    }

    return dbStore.wikiTerms.find((t) => t.slug === slug) || null;
  }

  static async getWikiTermById(id: string): Promise<WikiTerm | null> {
    if (isPrismaAvailable()) {
      try {
        const t = await (prisma as any).wikiTerm.findUnique({
          where: { id },
        });
        if (!t) return null;
        return {
          id: t.id,
          slug: t.slug,
          term: t.term,
          firstLetter: t.firstLetter,
          category: t.category,
          categoryLabel: t.categoryLabel,
          citation: t.citation || undefined,
          definition: t.definition,
          practicalTips: Array.isArray(t.practicalTips) ? t.practicalTips : [],
          relatedTerms: Array.isArray(t.relatedTerms) ? t.relatedTerms : [],
          order: t.order,
          status: t.status,
          seoTitle: t.seoTitle || undefined,
          seoDescription: t.seoDescription || undefined,
          sources: Array.isArray(t.sources) ? t.sources : [],
          createdBy: t.createdBy || undefined,
          updatedBy: t.updatedBy || undefined,
          createdAt: t.createdAt.toISOString(),
          updatedAt: t.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getWikiTermById error, falling back:', err);
      }
    }

    return dbStore.wikiTerms.find((t) => t.id === id) || null;
  }

  static async createWikiTerm(data: Partial<WikiTerm>, user?: User | null): Promise<WikiTerm> {
    const slug = data.slug || data.term?.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `wiki-${Date.now()}`;
    const firstLetter = (data.firstLetter || data.term?.trim().charAt(0) || 'A').toUpperCase();

    if (isPrismaAvailable()) {
      try {
        const created = await (prisma as any).wikiTerm.create({
          data: {
            slug,
            term: data.term || 'Nový pojem',
            firstLetter,
            category: data.category || 'pravo',
            categoryLabel: data.categoryLabel || 'Právní pojmy',
            citation: data.citation || null,
            definition: data.definition || '',
            practicalTips: data.practicalTips || [],
            relatedTerms: data.relatedTerms || [],
            order: data.order || 0,
            status: data.status || 'PUBLISHED',
            seoTitle: data.seoTitle || null,
            seoDescription: data.seoDescription || null,
            sources: data.sources || [],
            createdBy: user?.email || 'admin',
            updatedBy: user?.email || 'admin',
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'WIKI_CREATE',
            module: 'CMS_WIKI',
            details: `Vytvořen nový wiki pojem '${created.term}' (slug: ${created.slug}).`,
          },
        });

        return {
          id: created.id,
          slug: created.slug,
          term: created.term,
          firstLetter: created.firstLetter,
          category: created.category,
          categoryLabel: created.categoryLabel,
          citation: created.citation || undefined,
          definition: created.definition,
          practicalTips: created.practicalTips || [],
          relatedTerms: created.relatedTerms || [],
          order: created.order,
          status: created.status,
          seoTitle: created.seoTitle || undefined,
          seoDescription: created.seoDescription || undefined,
          sources: created.sources || [],
          createdBy: created.createdBy || undefined,
          updatedBy: created.updatedBy || undefined,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma createWikiTerm error, falling back:', err);
      }
    }

    const newTerm: WikiTerm = {
      id: 'wiki-' + Date.now(),
      slug,
      term: data.term || 'Nový pojem',
      firstLetter,
      category: data.category || 'pravo',
      categoryLabel: data.categoryLabel || 'Právní pojmy',
      citation: data.citation || undefined,
      definition: data.definition || '',
      practicalTips: data.practicalTips || [],
      relatedTerms: data.relatedTerms || [],
      order: data.order || 0,
      status: data.status || 'PUBLISHED',
      seoTitle: data.seoTitle || undefined,
      seoDescription: data.seoDescription || undefined,
      sources: data.sources || [],
      createdBy: user?.email || 'admin',
      updatedBy: user?.email || 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbStore.wikiTerms.push(newTerm);
    dbStore.logAudit('WIKI_CREATE', 'CMS_WIKI', `Vytvořen nový wiki pojem '${newTerm.term}'.`, user);
    return newTerm;
  }

  static async updateWikiTerm(id: string, data: Partial<WikiTerm>, user?: User | null): Promise<WikiTerm> {
    if (isPrismaAvailable()) {
      try {
        const updatePayload: any = {
          updatedBy: user?.email || 'admin',
        };
        if (data.term !== undefined) {
          updatePayload.term = data.term;
          if (!data.firstLetter && data.term.trim()) {
            updatePayload.firstLetter = data.term.trim().charAt(0).toUpperCase();
          }
        }
        if (data.slug !== undefined) updatePayload.slug = data.slug;
        if (data.firstLetter !== undefined) updatePayload.firstLetter = data.firstLetter.toUpperCase();
        if (data.category !== undefined) updatePayload.category = data.category;
        if (data.categoryLabel !== undefined) updatePayload.categoryLabel = data.categoryLabel;
        if (data.citation !== undefined) updatePayload.citation = data.citation;
        if (data.definition !== undefined) updatePayload.definition = data.definition;
        if (data.practicalTips !== undefined) updatePayload.practicalTips = data.practicalTips;
        if (data.relatedTerms !== undefined) updatePayload.relatedTerms = data.relatedTerms;
        if (data.order !== undefined) updatePayload.order = data.order;
        if (data.status !== undefined) updatePayload.status = data.status;
        if (data.seoTitle !== undefined) updatePayload.seoTitle = data.seoTitle;
        if (data.seoDescription !== undefined) updatePayload.seoDescription = data.seoDescription;
        if (data.sources !== undefined) updatePayload.sources = data.sources;

        const updated = await (prisma as any).wikiTerm.update({
          where: { id },
          data: updatePayload,
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'WIKI_UPDATE',
            module: 'CMS_WIKI',
            details: `Upraven wiki pojem '${updated.term}' (${id}).`,
          },
        });

        return {
          id: updated.id,
          slug: updated.slug,
          term: updated.term,
          firstLetter: updated.firstLetter,
          category: updated.category,
          categoryLabel: updated.categoryLabel,
          citation: updated.citation || undefined,
          definition: updated.definition,
          practicalTips: updated.practicalTips || [],
          relatedTerms: updated.relatedTerms || [],
          order: updated.order,
          status: updated.status,
          seoTitle: updated.seoTitle || undefined,
          seoDescription: updated.seoDescription || undefined,
          sources: updated.sources || [],
          createdBy: updated.createdBy || undefined,
          updatedBy: updated.updatedBy || undefined,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma updateWikiTerm error, falling back:', err);
      }
    }

    const idx = dbStore.wikiTerms.findIndex((t) => t.id === id);
    if (idx === -1) {
      throw new Error(`Wiki pojem s ID ${id} nebyl nalezen.`);
    }

    const current = dbStore.wikiTerms[idx];
    const updatedTerm: WikiTerm = {
      ...current,
      ...data,
      firstLetter: data.firstLetter ? data.firstLetter.toUpperCase() : (data.term ? data.term.trim().charAt(0).toUpperCase() : current.firstLetter),
      updatedBy: user?.email || 'admin',
      updatedAt: new Date().toISOString(),
    };

    dbStore.wikiTerms[idx] = updatedTerm;
    dbStore.logAudit('WIKI_UPDATE', 'CMS_WIKI', `Upraven wiki pojem '${updatedTerm.term}'.`, user);
    return updatedTerm;
  }

  static async deleteWikiTerm(id: string, user?: User | null): Promise<void> {
    if (isPrismaAvailable()) {
      try {
        const item = await (prisma as any).wikiTerm.findUnique({ where: { id } });
        if (item) {
          await (prisma as any).wikiTerm.delete({ where: { id } });
          await prisma.auditLog.create({
            data: {
              userId: user?.id,
              userEmail: user?.email,
              action: 'WIKI_DELETE',
              module: 'CMS_WIKI',
              details: `Smazán wiki pojem '${item.term}' (${id}).`,
            },
          });
        }
        return;
      } catch (err) {
        console.warn('Prisma deleteWikiTerm error, falling back:', err);
      }
    }

    const idx = dbStore.wikiTerms.findIndex((t) => t.id === id);
    if (idx !== -1) {
      const term = dbStore.wikiTerms[idx].term;
      dbStore.wikiTerms.splice(idx, 1);
      dbStore.logAudit('WIKI_DELETE', 'CMS_WIKI', `Smazán wiki pojem '${term}'.`, user);
    }
  }
}
