import { prisma, markPrismaUnavailable, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { Page, PageSection, Category, Article, Faq, NavItem, MediaItem, User, WikiTerm, LegalGuide, LegalGuideChapter, AcademyVideo, Quiz, QuizQuestion, MementoCase } from '../../types';

export class VideosCms {

  static async getVideos(filters?: { status?: string; category?: string; search?: string }): Promise<AcademyVideo[]> {
    if (isPrismaAvailable()) {
      try {
        const where: any = {};
        if (filters?.status) where.status = filters.status;
        if (filters?.category && filters.category !== 'all') where.category = filters.category;
        if (filters?.search) {
          where.OR = [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
            { speaker: { contains: filters.search, mode: 'insensitive' } },
          ];
        }

        const items = await (prisma as any).academyVideo.findMany({
          where,
          orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        });

        return items.map((v: any) => ({
          id: v.id,
          slug: v.slug,
          title: v.title,
          category: v.category,
          categoryLabel: v.categoryLabel,
          duration: v.duration,
          speaker: v.speaker,
          speakerRole: v.speakerRole,
          thumbnailUrl: v.thumbnailUrl,
          videoEmbedUrl: v.videoEmbedUrl,
          sourceType: v.sourceType || 'youtube',
          description: v.description,
          summaryNotes: v.summaryNotes || [],
          attachments: v.attachments || [],
          order: v.order,
          status: v.status,
          seoTitle: v.seoTitle || undefined,
          seoDescription: v.seoDescription || undefined,
          createdBy: v.createdBy || undefined,
          updatedBy: v.updatedBy || undefined,
          createdAt: v.createdAt.toISOString(),
          updatedAt: v.updatedAt.toISOString(),
        }));
      } catch (err) {
        console.warn('Prisma getVideos error, falling back:', err);
      }
    }

    let result = [...dbStore.academyVideos];
    if (filters?.status) {
      result = result.filter((v) => v.status === filters.status);
    }
    if (filters?.category && filters.category !== 'all') {
      result = result.filter((v) => v.category === filters.category);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.speaker.toLowerCase().includes(q)
      );
    }
    return result.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  static async getVideoBySlug(slug: string): Promise<AcademyVideo | null> {
    if (isPrismaAvailable()) {
      try {
        const v = await (prisma as any).academyVideo.findUnique({
          where: { slug },
        });
        if (!v) return null;
        return {
          id: v.id,
          slug: v.slug,
          title: v.title,
          category: v.category,
          categoryLabel: v.categoryLabel,
          duration: v.duration,
          speaker: v.speaker,
          speakerRole: v.speakerRole,
          thumbnailUrl: v.thumbnailUrl,
          videoEmbedUrl: v.videoEmbedUrl,
          sourceType: v.sourceType || 'youtube',
          description: v.description,
          summaryNotes: v.summaryNotes || [],
          attachments: v.attachments || [],
          order: v.order,
          status: v.status,
          seoTitle: v.seoTitle || undefined,
          seoDescription: v.seoDescription || undefined,
          createdBy: v.createdBy || undefined,
          updatedBy: v.updatedBy || undefined,
          createdAt: v.createdAt.toISOString(),
          updatedAt: v.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getVideoBySlug error, falling back:', err);
      }
    }

    const item = dbStore.academyVideos.find((v) => v.slug === slug);
    return item ? { ...item } : null;
  }

  static async getVideoById(id: string): Promise<AcademyVideo | null> {
    if (isPrismaAvailable()) {
      try {
        const v = await (prisma as any).academyVideo.findUnique({
          where: { id },
        });
        if (!v) return null;
        return {
          id: v.id,
          slug: v.slug,
          title: v.title,
          category: v.category,
          categoryLabel: v.categoryLabel,
          duration: v.duration,
          speaker: v.speaker,
          speakerRole: v.speakerRole,
          thumbnailUrl: v.thumbnailUrl,
          videoEmbedUrl: v.videoEmbedUrl,
          sourceType: v.sourceType || 'youtube',
          description: v.description,
          summaryNotes: v.summaryNotes || [],
          attachments: v.attachments || [],
          order: v.order,
          status: v.status,
          seoTitle: v.seoTitle || undefined,
          seoDescription: v.seoDescription || undefined,
          createdBy: v.createdBy || undefined,
          updatedBy: v.updatedBy || undefined,
          createdAt: v.createdAt.toISOString(),
          updatedAt: v.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma getVideoById error, falling back:', err);
      }
    }

    const item = dbStore.academyVideos.find((v) => v.id === id);
    return item ? { ...item } : null;
  }

  static async createVideo(data: Partial<AcademyVideo>, user?: User | null): Promise<AcademyVideo> {
    const slug = data.slug || (data.title || 'video').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    if (isPrismaAvailable()) {
      try {
        const created = await (prisma as any).academyVideo.create({
          data: {
            slug,
            title: data.title || 'Nové video',
            category: data.category || 'rozhovory',
            categoryLabel: data.categoryLabel || 'Rozhovory s odborníky',
            duration: data.duration || '20 min',
            speaker: data.speaker || 'Lektor',
            speakerRole: data.speakerRole || 'Odborník',
            thumbnailUrl: data.thumbnailUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
            videoEmbedUrl: data.videoEmbedUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
            sourceType: data.sourceType || 'youtube',
            description: data.description || '',
            summaryNotes: data.summaryNotes || [],
            attachments: data.attachments || [],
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
            action: 'VIDEO_CREATE',
            module: 'CMS_VIDEOS',
            details: `Vytvořeno video '${created.title}' (${created.slug}).`,
          },
        });

        return {
          id: created.id,
          slug: created.slug,
          title: created.title,
          category: created.category,
          categoryLabel: created.categoryLabel,
          duration: created.duration,
          speaker: created.speaker,
          speakerRole: created.speakerRole,
          thumbnailUrl: created.thumbnailUrl,
          videoEmbedUrl: created.videoEmbedUrl,
          sourceType: created.sourceType || 'youtube',
          description: created.description,
          summaryNotes: created.summaryNotes || [],
          attachments: created.attachments || [],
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
        console.warn('Prisma createVideo error, falling back:', err);
      }
    }

    const newVideo: AcademyVideo = {
      id: 'vid-' + Date.now(),
      slug,
      title: data.title || 'Nové video',
      category: data.category || 'rozhovory',
      categoryLabel: data.categoryLabel || 'Rozhovory s odborníky',
      duration: data.duration || '20 min',
      speaker: data.speaker || 'Lektor',
      speakerRole: data.speakerRole || 'Odborník',
      thumbnailUrl: data.thumbnailUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
      videoEmbedUrl: data.videoEmbedUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      sourceType: data.sourceType || 'youtube',
      description: data.description || '',
      summaryNotes: data.summaryNotes || [],
      attachments: data.attachments || [],
      order: data.order || 0,
      status: data.status || 'PUBLISHED',
      seoTitle: data.seoTitle || undefined,
      seoDescription: data.seoDescription || undefined,
      createdBy: user?.email || 'admin',
      updatedBy: user?.email || 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    dbStore.academyVideos.push(newVideo);
    dbStore.logAudit('VIDEO_CREATE', 'CMS_VIDEOS', `Vytvořeno video '${newVideo.title}'.`, user);
    return newVideo;
  }

  static async updateVideo(id: string, data: Partial<AcademyVideo>, user?: User | null): Promise<AcademyVideo> {
    if (isPrismaAvailable()) {
      try {
        const updatePayload: any = {
          updatedBy: user?.email || 'admin',
        };
        if (data.title !== undefined) updatePayload.title = data.title;
        if (data.slug !== undefined) updatePayload.slug = data.slug;
        if (data.category !== undefined) updatePayload.category = data.category;
        if (data.categoryLabel !== undefined) updatePayload.categoryLabel = data.categoryLabel;
        if (data.duration !== undefined) updatePayload.duration = data.duration;
        if (data.speaker !== undefined) updatePayload.speaker = data.speaker;
        if (data.speakerRole !== undefined) updatePayload.speakerRole = data.speakerRole;
        if (data.thumbnailUrl !== undefined) updatePayload.thumbnailUrl = data.thumbnailUrl;
        if (data.videoEmbedUrl !== undefined) updatePayload.videoEmbedUrl = data.videoEmbedUrl;
        if (data.sourceType !== undefined) updatePayload.sourceType = data.sourceType;
        if (data.description !== undefined) updatePayload.description = data.description;
        if (data.summaryNotes !== undefined) updatePayload.summaryNotes = data.summaryNotes;
        if (data.attachments !== undefined) updatePayload.attachments = data.attachments;
        if (data.order !== undefined) updatePayload.order = data.order;
        if (data.status !== undefined) updatePayload.status = data.status;
        if (data.seoTitle !== undefined) updatePayload.seoTitle = data.seoTitle;
        if (data.seoDescription !== undefined) updatePayload.seoDescription = data.seoDescription;

        const updated = await (prisma as any).academyVideo.update({
          where: { id },
          data: updatePayload,
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'VIDEO_UPDATE',
            module: 'CMS_VIDEOS',
            details: `Upraveno video '${updated.title}' (${id}).`,
          },
        });

        return {
          id: updated.id,
          slug: updated.slug,
          title: updated.title,
          category: updated.category,
          categoryLabel: updated.categoryLabel,
          duration: updated.duration,
          speaker: updated.speaker,
          speakerRole: updated.speakerRole,
          thumbnailUrl: updated.thumbnailUrl,
          videoEmbedUrl: updated.videoEmbedUrl,
          sourceType: updated.sourceType || 'youtube',
          description: updated.description,
          summaryNotes: updated.summaryNotes || [],
          attachments: updated.attachments || [],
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
        console.warn('Prisma updateVideo error, falling back:', err);
      }
    }

    const idx = dbStore.academyVideos.findIndex((v) => v.id === id);
    if (idx === -1) throw new Error('Video nenalezeno.');

    const current = dbStore.academyVideos[idx];
    const updated: AcademyVideo = {
      ...current,
      ...data,
      updatedBy: user?.email || 'admin',
      updatedAt: new Date().toISOString(),
    };
    dbStore.academyVideos[idx] = updated;
    dbStore.logAudit('VIDEO_UPDATE', 'CMS_VIDEOS', `Upraveno video '${updated.title}'.`, user);
    return updated;
  }

  static async deleteVideo(id: string, user?: User | null): Promise<void> {
    if (isPrismaAvailable()) {
      try {
        const item = await (prisma as any).academyVideo.findUnique({ where: { id } });
        if (item) {
          await (prisma as any).academyVideo.delete({ where: { id } });
          await prisma.auditLog.create({
            data: {
              userId: user?.id,
              userEmail: user?.email,
              action: 'VIDEO_DELETE',
              module: 'CMS_VIDEOS',
              details: `Smazáno video '${item.title}' (${id}).`,
            },
          });
        }
        return;
      } catch (err) {
        console.warn('Prisma deleteVideo error, falling back:', err);
      }
    }

    const idx = dbStore.academyVideos.findIndex((v) => v.id === id);
    if (idx !== -1) {
      const title = dbStore.academyVideos[idx].title;
      dbStore.academyVideos.splice(idx, 1);
      dbStore.logAudit('VIDEO_DELETE', 'CMS_VIDEOS', `Smazáno video '${title}'.`, user);
    }
  }

  // ------------------------------------------------------
  // QUIZZES & TESTS (KVÍZY A TRENAŽÉRY)
  // ------------------------------------------------------
}
