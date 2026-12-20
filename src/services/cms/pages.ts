import { prisma, markPrismaUnavailable, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { Page, PageSection, Category, Article, Faq, NavItem, MediaItem, User, WikiTerm, LegalGuide, LegalGuideChapter, AcademyVideo, Quiz, QuizQuestion, MementoCase } from '../../types';
import { assertPublishablePublicContent } from '../../utils/publicContentGuard';

async function existingPageForGuard(id: string): Promise<any | null> {
  if (isPrismaAvailable()) {
    try {
      const page = await prisma.page.findUnique({ where: { id }, include: { sections: true } });
      if (page) return page;
    } catch { throw new Error('Stránku nelze ověřit před publikací.'); }
  }
  const local = dbStore.pages.find((page) => page.id === id);
  if (!local) return null;
  return { ...local, sections: dbStore.pageSections.filter((section) => section.pageId === id) };
}

function assertPagePublishable(page: any): void {
  if (page?.published === false) return;
  assertPublishablePublicContent(page?.title, page?.content, page?.seoTitle, page?.seoDescription, page?.sections);
}

export class PagesCms {
  // --- PAGES & SECTIONS ---
  static async getPages(): Promise<Page[]> {
    if (isPrismaAvailable()) {
      try {
        const pages = await prisma.page.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            sections: {
              orderBy: { order: 'asc' },
            },
          },
        });
        return pages.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          content: typeof p.content === 'string' ? p.content : JSON.stringify(p.content ?? ''),
          published: (p as any).published ?? true,
          seoTitle: (p as any).seoTitle || undefined,
          seoDescription: (p as any).seoDescription || undefined,
          sections: p.sections.map((s) => ({
            id: s.id,
            pageId: s.pageId,
            sectionKey: s.sectionKey,
            title: s.title || undefined,
            content: s.content || undefined,
            order: s.order,
            config: s.config || '{}',
            createdAt: s.createdAt.toISOString(),
            updatedAt: s.updatedAt.toISOString(),
          })),
          updatedAt: p.updatedAt.toISOString(),
        }));
      } catch (err) {
        console.warn('Prisma getPages error, falling back:', err);
      }
    }

    return dbStore.pages.map((p) => ({
      ...p,
      sections: dbStore.pageSections
        .filter((s) => s.pageId === p.id)
        .sort((a, b) => a.order - b.order),
    }));
  }

  static async getPageBySlug(slug: string): Promise<Page | null> {
    if (isPrismaAvailable()) {
      try {
        const p = await prisma.page.findUnique({
          where: { slug },
          include: {
            sections: {
              orderBy: { order: 'asc' },
            },
          },
        });
        if (!p) return null;
        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          content: typeof p.content === 'string' ? p.content : JSON.stringify(p.content ?? ''),
          published: (p as any).published ?? true,
          seoTitle: (p as any).seoTitle || undefined,
          seoDescription: (p as any).seoDescription || undefined,
          sections: p.sections.map((s) => ({
            id: s.id,
            pageId: s.pageId,
            sectionKey: s.sectionKey,
            title: s.title || undefined,
            content: s.content || undefined,
            order: s.order,
            config: s.config || '{}',
            createdAt: s.createdAt.toISOString(),
            updatedAt: s.updatedAt.toISOString(),
          })),
          updatedAt: p.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getPageBySlug error:', err);
      }
    }

    const page = dbStore.pages.find((p) => p.slug === slug);
    if (!page) return null;
    return {
      ...page,
      sections: dbStore.pageSections
        .filter((s) => s.pageId === page.id)
        .sort((a, b) => a.order - b.order),
    };
  }

  static async createPage(pageData: Omit<Page, 'id' | 'updatedAt'>, user?: User | null): Promise<Page> {
    assertPagePublishable({ ...pageData, published: pageData.published ?? true });
    if (isPrismaAvailable()) {
      try {
        const p = await prisma.page.create({
          data: {
            slug: pageData.slug,
            title: pageData.title,
            content: pageData.content || '',
            published: pageData.published ?? true,
            seoTitle: pageData.seoTitle,
            seoDescription: pageData.seoDescription,
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'PAGE_CREATE',
            module: 'CMS',
            details: `Vytvořena nová stránka '${p.title}' (${p.slug}).`,
          },
        });

        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          content: typeof p.content === 'string' ? p.content : JSON.stringify(p.content ?? ''),
          published: (p as any).published ?? true,
          seoTitle: (p as any).seoTitle || undefined,
          seoDescription: (p as any).seoDescription || undefined,
          sections: [],
          updatedAt: p.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma createPage error, falling back:', err);
      }
    }

    const newPage: Page = {
      ...pageData,
      id: 'pg-' + Date.now(),
      sections: [],
      updatedAt: new Date().toISOString(),
    };
    dbStore.pages.push(newPage);
    dbStore.logAudit('PAGE_CREATE', 'CMS', `Vytvořena nová stránka '${newPage.title}' (${newPage.slug}).`, user);
    return newPage;
  }

  static async updatePage(id: string, pageData: Partial<Page>, user?: User | null): Promise<Page> {
    if (pageData.published !== false) {
      const existing = await existingPageForGuard(id);
      if (!existing) {
        // Bez ověření stávajícího obsahu nelze bezpečně publikovat ani
        // měnit možná publikovanou stránku; odpublikování zůstává možné.
        throw new Error('Stránku nelze ověřit před publikací. Zkuste to znovu, nebo ji nejdřív odpublikujte.');
      }
      assertPagePublishable({ ...existing, ...pageData });
    }
    if (isPrismaAvailable()) {
      try {
        const p = await prisma.page.update({
          where: { id },
          data: {
            title: pageData.title,
            slug: pageData.slug,
            content: pageData.content,
            published: pageData.published,
            seoTitle: pageData.seoTitle,
            seoDescription: pageData.seoDescription,
          },
          include: {
            sections: { orderBy: { order: 'asc' } },
          },
        });

        const action = pageData.published === false ? 'PAGE_UNPUBLISH' : pageData.published === true ? 'PAGE_PUBLISH' : 'PAGE_UPDATE';

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action,
            module: 'CMS',
            details: `Aktualizována stránka '${p.title}' (publikováno: ${(p as any).published}).`,
          },
        });

        return {
          id: p.id,
          slug: p.slug,
          title: p.title,
          content: typeof p.content === 'string' ? p.content : JSON.stringify(p.content ?? ''),
          published: (p as any).published ?? true,
          seoTitle: (p as any).seoTitle || undefined,
          seoDescription: (p as any).seoDescription || undefined,
          sections: p.sections.map((s) => ({
            id: s.id,
            pageId: s.pageId,
            sectionKey: s.sectionKey,
            title: s.title || undefined,
            content: s.content || undefined,
            order: s.order,
            config: s.config || '{}',
            createdAt: s.createdAt.toISOString(),
            updatedAt: s.updatedAt.toISOString(),
          })),
          updatedAt: p.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma updatePage error, falling back:', err);
      }
    }

    const page = dbStore.pages.find((p) => p.id === id);
    if (!page) throw new Error('Stránka nenalezena');

    const wasPublished = page.published;
    Object.assign(page, pageData, { updatedAt: new Date().toISOString() });

    const auditAction = pageData.published !== undefined && pageData.published !== wasPublished
      ? (pageData.published ? 'PAGE_PUBLISH' : 'PAGE_UNPUBLISH')
      : 'PAGE_UPDATE';

    dbStore.logAudit(auditAction, 'CMS', `Aktualizována stránka '${page.title}' (publikováno: ${page.published}).`, user);
    
    return {
      ...page,
      sections: dbStore.pageSections
        .filter((s) => s.pageId === page.id)
        .sort((a, b) => a.order - b.order),
    };
  }

  static async deletePage(id: string, user?: User | null): Promise<void> {
    if (isPrismaAvailable()) {
      try {
        const page = await prisma.page.findUnique({ where: { id } });
        if (page) {
          await prisma.page.delete({ where: { id } });
          await prisma.auditLog.create({
            data: {
              userId: user?.id,
              userEmail: user?.email,
              action: 'PAGE_DELETE',
              module: 'CMS',
              details: `Smazána stránka '${page.title}'.`,
            },
          });
        }
        return;
      } catch (err) {
        console.warn('Prisma deletePage error, falling back:', err);
      }
    }

    const index = dbStore.pages.findIndex((p) => p.id === id);
    if (index !== -1) {
      const title = dbStore.pages[index].title;
      dbStore.pages.splice(index, 1);
      dbStore.pageSections = dbStore.pageSections.filter((s) => s.pageId !== id);
      dbStore.logAudit('PAGE_DELETE', 'CMS', `Smazána stránka '${title}'.`, user);
    }
  }

  // --- PAGE SECTIONS ---
  static async createSection(
    pageId: string,
    sectionData: Omit<PageSection, 'id' | 'pageId' | 'createdAt' | 'updatedAt'>,
    user?: User | null
  ): Promise<PageSection> {
    const parent = await existingPageForGuard(pageId);
    if (!parent) throw new Error('Stránku sekce nelze ověřit před publikací.');
    if (parent.published !== false) assertPublishablePublicContent(sectionData.title, sectionData.content, sectionData.config);
    if (isPrismaAvailable()) {
      try {
        const created = await prisma.pageSection.create({
          data: {
            pageId,
            sectionKey: sectionData.sectionKey,
            title: sectionData.title,
            content: sectionData.content,
            order: sectionData.order ?? 0,
            config: sectionData.config || '{}',
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'SECTION_CREATE',
            module: 'CMS',
            details: `Přidána nová sekce '${created.sectionKey}' na stránku ID ${pageId}.`,
          },
        });

        return {
          id: created.id,
          pageId: created.pageId,
          sectionKey: created.sectionKey,
          title: created.title || undefined,
          content: created.content || undefined,
          order: created.order,
          config: created.config || '{}',
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma createSection error, falling back:', err);
      }
    }

    const newSec: PageSection = {
      id: 'sec-' + Date.now(),
      pageId,
      sectionKey: sectionData.sectionKey,
      title: sectionData.title,
      content: sectionData.content,
      order: sectionData.order ?? (dbStore.pageSections.filter((s) => s.pageId === pageId).length + 1),
      config: sectionData.config || '{}',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbStore.pageSections.push(newSec);
    dbStore.logAudit('SECTION_CREATE', 'CMS', `Přidána nová sekce '${newSec.sectionKey}' na stránku ID ${pageId}.`, user);
    return newSec;
  }

  static async updateSection(
    sectionId: string,
    sectionData: Partial<PageSection>,
    user?: User | null
  ): Promise<PageSection> {
    let existingSection: any = dbStore.pageSections.find((section) => section.id === sectionId) || null;
    if (isPrismaAvailable()) {
      try { existingSection = await prisma.pageSection.findUnique({ where: { id: sectionId } }) || existingSection; } catch { throw new Error('Sekci nelze ověřit před publikací.'); }
    }
    if (!existingSection) throw new Error('Sekci nelze ověřit před publikací.');
    const parent = await existingPageForGuard(existingSection.pageId);
    if (!parent) throw new Error('Stránku sekce nelze ověřit před publikací.');
    if (parent.published !== false) {
      const effective = { ...existingSection, ...sectionData };
      assertPublishablePublicContent(effective.title, effective.content, effective.config);
    }
    if (isPrismaAvailable()) {
      try {
        const updated = await prisma.pageSection.update({
          where: { id: sectionId },
          data: {
            sectionKey: sectionData.sectionKey,
            title: sectionData.title,
            content: sectionData.content,
            order: sectionData.order,
            config: sectionData.config,
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'SECTION_UPDATE',
            module: 'CMS',
            details: `Aktualizována sekce ID ${sectionId} (${updated.sectionKey}).`,
          },
        });

        return {
          id: updated.id,
          pageId: updated.pageId,
          sectionKey: updated.sectionKey,
          title: updated.title || undefined,
          content: updated.content || undefined,
          order: updated.order,
          config: updated.config || '{}',
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma updateSection error, falling back:', err);
      }
    }

    const sec = dbStore.pageSections.find((s) => s.id === sectionId);
    if (!sec) throw new Error('Sekce nenalezena');

    Object.assign(sec, sectionData, { updatedAt: new Date().toISOString() });
    dbStore.logAudit('SECTION_UPDATE', 'CMS', `Aktualizována sekce ID ${sectionId} (${sec.sectionKey}).`, user);
    return sec;
  }

  static async deleteSection(sectionId: string, user?: User | null): Promise<void> {
    if (isPrismaAvailable()) {
      try {
        const sec = await prisma.pageSection.findUnique({ where: { id: sectionId } });
        if (sec) {
          await prisma.pageSection.delete({ where: { id: sectionId } });
          await prisma.auditLog.create({
            data: {
              userId: user?.id,
              userEmail: user?.email,
              action: 'SECTION_DELETE',
              module: 'CMS',
              details: `Smazána sekce '${sec.sectionKey}' (ID ${sectionId}).`,
            },
          });
        }
        return;
      } catch (err) {
        console.warn('Prisma deleteSection error, falling back:', err);
      }
    }

    const idx = dbStore.pageSections.findIndex((s) => s.id === sectionId);
    if (idx !== -1) {
      const secKey = dbStore.pageSections[idx].sectionKey;
      dbStore.pageSections.splice(idx, 1);
      dbStore.logAudit('SECTION_DELETE', 'CMS', `Smazána sekce '${secKey}' (ID ${sectionId}).`, user);
    }
  }

  static async reorderSections(
    pageId: string,
    orders: { id: string; order: number }[],
    user?: User | null
  ): Promise<PageSection[]> {
    if (isPrismaAvailable()) {
      try {
        for (const item of orders) {
          await prisma.pageSection.update({
            where: { id: item.id },
            data: { order: item.order },
          });
        }

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'SECTION_REORDER',
            module: 'CMS',
            details: `Změněno pořadí sekcí pro stránku ID ${pageId}.`,
          },
        });

        const updated = await prisma.pageSection.findMany({
          where: { pageId },
          orderBy: { order: 'asc' },
        });

        return updated.map((s) => ({
          id: s.id,
          pageId: s.pageId,
          sectionKey: s.sectionKey,
          title: s.title || undefined,
          content: s.content || undefined,
          order: s.order,
          config: s.config || '{}',
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
        }));
      } catch (err) {
        console.warn('Prisma reorderSections error, falling back:', err);
      }
    }

    for (const item of orders) {
      const s = dbStore.pageSections.find((x) => x.id === item.id);
      if (s) s.order = item.order;
    }

    dbStore.logAudit('SECTION_REORDER', 'CMS', `Změněno pořadí sekcí pro stránku ID ${pageId}.`, user);
    return dbStore.pageSections
      .filter((s) => s.pageId === pageId)
      .sort((a, b) => a.order - b.order);
  }
}
