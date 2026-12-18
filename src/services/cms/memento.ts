import { prisma, markPrismaUnavailable, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { Page, PageSection, Category, Article, Faq, NavItem, MediaItem, User, WikiTerm, LegalGuide, LegalGuideChapter, AcademyVideo, Quiz, QuizQuestion, MementoCase } from '../../types';

export class MementoCms {

  static async getMementoCases(filters?: { status?: string; category?: string; search?: string }): Promise<MementoCase[]> {
    if (isPrismaAvailable()) {
      try {
        const where: any = {};
        if (filters?.status) where.status = filters.status;
        if (filters?.category && filters.category !== 'all') where.category = filters.category;
        if (filters?.search) {
          where.OR = [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { error: { contains: filters.search, mode: 'insensitive' } },
            { correctAction: { contains: filters.search, mode: 'insensitive' } },
          ];
        }

        const items = await (prisma as any).mementoCase.findMany({
          where,
          orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        });

        return items.map((m: any) => ({
          id: m.id,
          slug: m.slug,
          title: m.title,
          icon: m.icon || 'Flame',
          category: m.category || 'obecne',
          error: m.error,
          consequence: m.consequence,
          correctAction: m.correctAction,
          exampleBad: m.exampleBad,
          exampleGood: m.exampleGood,
          order: m.order,
          status: m.status,
          seoTitle: m.seoTitle || undefined,
          seoDescription: m.seoDescription || undefined,
          createdBy: m.createdBy || undefined,
          updatedBy: m.updatedBy || undefined,
          createdAt: m.createdAt.toISOString(),
          updatedAt: m.updatedAt.toISOString(),
        }));
      } catch (err) {
        console.warn('Prisma getMementoCases error, falling back:', err);
      }
    }

    let result = [...dbStore.mementoCases];
    if (filters?.status) {
      result = result.filter((m) => m.status === filters.status);
    }
    if (filters?.category && filters.category !== 'all') {
      result = result.filter((m) => m.category === filters.category);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.error.toLowerCase().includes(q) ||
          item.correctAction.toLowerCase().includes(q)
      );
    }
    return result.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  static async getMementoCaseBySlug(slug: string): Promise<MementoCase | null> {
    if (isPrismaAvailable()) {
      try {
        const m = await (prisma as any).mementoCase.findUnique({
          where: { slug },
        });
        if (!m) return null;
        return {
          id: m.id,
          slug: m.slug,
          title: m.title,
          icon: m.icon || 'Flame',
          category: m.category || 'obecne',
          error: m.error,
          consequence: m.consequence,
          correctAction: m.correctAction,
          exampleBad: m.exampleBad,
          exampleGood: m.exampleGood,
          order: m.order,
          status: m.status,
          seoTitle: m.seoTitle || undefined,
          seoDescription: m.seoDescription || undefined,
          createdBy: m.createdBy || undefined,
          updatedBy: m.updatedBy || undefined,
          createdAt: m.createdAt.toISOString(),
          updatedAt: m.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getMementoCaseBySlug error, falling back:', err);
      }
    }

    const item = dbStore.mementoCases.find((m) => m.slug === slug);
    return item ? { ...item } : null;
  }

  static async getMementoCaseById(id: string): Promise<MementoCase | null> {
    if (isPrismaAvailable()) {
      try {
        const m = await (prisma as any).mementoCase.findUnique({
          where: { id },
        });
        if (!m) return null;
        return {
          id: m.id,
          slug: m.slug,
          title: m.title,
          icon: m.icon || 'Flame',
          category: m.category || 'obecne',
          error: m.error,
          consequence: m.consequence,
          correctAction: m.correctAction,
          exampleBad: m.exampleBad,
          exampleGood: m.exampleGood,
          order: m.order,
          status: m.status,
          seoTitle: m.seoTitle || undefined,
          seoDescription: m.seoDescription || undefined,
          createdBy: m.createdBy || undefined,
          updatedBy: m.updatedBy || undefined,
          createdAt: m.createdAt.toISOString(),
          updatedAt: m.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getMementoCaseById error, falling back:', err);
      }
    }

    const item = dbStore.mementoCases.find((m) => m.id === id);
    return item ? { ...item } : null;
  }

  static async createMementoCase(data: Partial<MementoCase>, user?: User | null): Promise<MementoCase> {
    const slug = data.slug || (data.title || 'memento').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    if (isPrismaAvailable()) {
      try {
        const created = await (prisma as any).mementoCase.create({
          data: {
            slug,
            title: data.title || 'Nový memento případ',
            icon: data.icon || 'Flame',
            category: data.category || 'obecne',
            error: data.error || '',
            consequence: data.consequence || '',
            correctAction: data.correctAction || '',
            exampleBad: data.exampleBad || '',
            exampleGood: data.exampleGood || '',
            order: data.order || 0,
            status: data.status || 'PUBLISHED',
            seoTitle: data.seoTitle || null,
            seoDescription: data.seoDescription || null,
            createdBy: user?.email || 'admin',
            updatedBy: user?.email || 'admin',
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'MEMENTO_CREATE',
            module: 'CMS_MEMENTO',
            details: `Vytvořen memento případ '${created.title}' (${created.slug}).`,
          },
        });

        return {
          id: created.id,
          slug: created.slug,
          title: created.title,
          icon: created.icon || 'Flame',
          category: created.category || 'obecne',
          error: created.error,
          consequence: created.consequence,
          correctAction: created.correctAction,
          exampleBad: created.exampleBad,
          exampleGood: created.exampleGood,
          order: created.order,
          status: created.status,
          seoTitle: created.seoTitle || undefined,
          seoDescription: created.seoDescription || undefined,
          createdBy: created.createdBy || undefined,
          updatedBy: created.updatedBy || undefined,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma createMementoCase error, falling back:', err);
      }
    }

    const newCase: MementoCase = {
      id: 'case-' + Date.now(),
      slug,
      title: data.title || 'Nový memento případ',
      icon: data.icon || 'Flame',
      category: data.category || 'obecne',
      error: data.error || '',
      consequence: data.consequence || '',
      correctAction: data.correctAction || '',
      exampleBad: data.exampleBad || '',
      exampleGood: data.exampleGood || '',
      order: data.order || 0,
      status: data.status || 'PUBLISHED',
      seoTitle: data.seoTitle || undefined,
      seoDescription: data.seoDescription || undefined,
      createdBy: user?.email || 'admin',
      updatedBy: user?.email || 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbStore.mementoCases.push(newCase);
    dbStore.logAudit('MEMENTO_CREATE', 'CMS_MEMENTO', `Vytvořen memento případ '${newCase.title}'.`, user);
    return newCase;
  }

  static async updateMementoCase(id: string, data: Partial<MementoCase>, user?: User | null): Promise<MementoCase> {
    if (isPrismaAvailable()) {
      try {
        const updatePayload: any = {
          updatedBy: user?.email || 'admin',
        };
        if (data.title !== undefined) updatePayload.title = data.title;
        if (data.slug !== undefined) updatePayload.slug = data.slug;
        if (data.icon !== undefined) updatePayload.icon = data.icon;
        if (data.category !== undefined) updatePayload.category = data.category;
        if (data.error !== undefined) updatePayload.error = data.error;
        if (data.consequence !== undefined) updatePayload.consequence = data.consequence;
        if (data.correctAction !== undefined) updatePayload.correctAction = data.correctAction;
        if (data.exampleBad !== undefined) updatePayload.exampleBad = data.exampleBad;
        if (data.exampleGood !== undefined) updatePayload.exampleGood = data.exampleGood;
        if (data.order !== undefined) updatePayload.order = data.order;
        if (data.status !== undefined) updatePayload.status = data.status;
        if (data.seoTitle !== undefined) updatePayload.seoTitle = data.seoTitle;
        if (data.seoDescription !== undefined) updatePayload.seoDescription = data.seoDescription;

        const updated = await (prisma as any).mementoCase.update({
          where: { id },
          data: updatePayload,
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'MEMENTO_UPDATE',
            module: 'CMS_MEMENTO',
            details: `Upraven memento případ '${updated.title}' (${id}).`,
          },
        });

        return {
          id: updated.id,
          slug: updated.slug,
          title: updated.title,
          icon: updated.icon || 'Flame',
          category: updated.category || 'obecne',
          error: updated.error,
          consequence: updated.consequence,
          correctAction: updated.correctAction,
          exampleBad: updated.exampleBad,
          exampleGood: updated.exampleGood,
          order: updated.order,
          status: updated.status,
          seoTitle: updated.seoTitle || undefined,
          seoDescription: updated.seoDescription || undefined,
          createdBy: updated.createdBy || undefined,
          updatedBy: updated.updatedBy || undefined,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma updateMementoCase error, falling back:', err);
      }
    }

    const idx = dbStore.mementoCases.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Memento případ nenalezen.');

    const current = dbStore.mementoCases[idx];
    const updated: MementoCase = {
      ...current,
      ...data,
      updatedBy: user?.email || 'admin',
      updatedAt: new Date().toISOString(),
    };
    dbStore.mementoCases[idx] = updated;
    dbStore.logAudit('MEMENTO_UPDATE', 'CMS_MEMENTO', `Upraven memento případ '${updated.title}'.`, user);
    return updated;
  }

  static async deleteMementoCase(id: string, user?: User | null): Promise<void> {
    if (isPrismaAvailable()) {
      try {
        const item = await (prisma as any).mementoCase.findUnique({ where: { id } });
        if (item) {
          await (prisma as any).mementoCase.delete({ where: { id } });
          await prisma.auditLog.create({
            data: {
              userId: user?.id,
              userEmail: user?.email,
              action: 'MEMENTO_DELETE',
              module: 'CMS_MEMENTO',
              details: `Smazán memento případ '${item.title}' (${id}).`,
            },
          });
        }
        return;
      } catch (err) {
        console.warn('Prisma deleteMementoCase error, falling back:', err);
      }
    }

    const idx = dbStore.mementoCases.findIndex((m) => m.id === id);
    if (idx !== -1) {
      const title = dbStore.mementoCases[idx].title;
      dbStore.mementoCases.splice(idx, 1);
      dbStore.logAudit('MEMENTO_DELETE', 'CMS_MEMENTO', `Smazán memento případ '${title}'.`, user);
    }
  }
}
