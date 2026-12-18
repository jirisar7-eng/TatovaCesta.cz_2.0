import { prisma, markPrismaUnavailable, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { Page, PageSection, Category, Article, Faq, NavItem, MediaItem, User, WikiTerm, LegalGuide, LegalGuideChapter, AcademyVideo, Quiz, QuizQuestion, MementoCase } from '../../types';

export class QuizzesCms {

  static async getQuizzes(filters?: { status?: string; category?: string; search?: string }): Promise<Quiz[]> {
    if (isPrismaAvailable()) {
      try {
        const where: any = {};
        if (filters?.status) where.status = filters.status;
        if (filters?.category && filters.category !== 'all') where.category = filters.category;
        if (filters?.search) {
          where.OR = [
            { title: { contains: filters.search, mode: 'insensitive' } },
            { description: { contains: filters.search, mode: 'insensitive' } },
          ];
        }

        const items = await (prisma as any).quiz.findMany({
          where,
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
          orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
        });

        return items.map((q: any) => ({
          id: q.id,
          slug: q.slug,
          title: q.title,
          category: q.category,
          badge: q.badge,
          icon: q.icon,
          description: q.description,
          recommendedStudyPath: q.recommendedStudyPath,
          difficulty: q.difficulty || 'MEDIUM',
          order: q.order,
          status: q.status,
          seoTitle: q.seoTitle || undefined,
          seoDescription: q.seoDescription || undefined,
          createdBy: q.createdBy || undefined,
          updatedBy: q.updatedBy || undefined,
          createdAt: q.createdAt.toISOString(),
          updatedAt: q.updatedAt.toISOString(),
          questions: (q.questions || []).map((qu: any) => ({
            id: qu.id,
            quizId: qu.quizId,
            questionText: qu.questionText,
            options: qu.options || [],
            correctAnswerIndex: qu.correctAnswerIndex ?? 0,
            explanation: qu.explanation,
            order: qu.order,
          })),
        }));
      } catch (err) {
        console.warn('Prisma getQuizzes error, falling back:', err);
      }
    }

    let result = [...dbStore.quizzes];
    if (filters?.status) {
      result = result.filter((q) => q.status === filters.status);
    }
    if (filters?.category && filters.category !== 'all') {
      result = result.filter((q) => q.category === filters.category);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q)
      );
    }
    return result.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  static async getQuizBySlug(slug: string): Promise<Quiz | null> {
    if (isPrismaAvailable()) {
      try {
        const q = await (prisma as any).quiz.findUnique({
          where: { slug },
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
        });
        if (!q) return null;
        return {
          id: q.id,
          slug: q.slug,
          title: q.title,
          category: q.category,
          badge: q.badge,
          icon: q.icon,
          description: q.description,
          recommendedStudyPath: q.recommendedStudyPath,
          difficulty: q.difficulty || 'MEDIUM',
          order: q.order,
          status: q.status,
          seoTitle: q.seoTitle || undefined,
          seoDescription: q.seoDescription || undefined,
          createdBy: q.createdBy || undefined,
          updatedBy: q.updatedBy || undefined,
          createdAt: q.createdAt.toISOString(),
          updatedAt: q.updatedAt.toISOString(),
          questions: (q.questions || []).map((qu: any) => ({
            id: qu.id,
            quizId: qu.quizId,
            questionText: qu.questionText,
            options: qu.options || [],
            correctAnswerIndex: qu.correctAnswerIndex ?? 0,
            explanation: qu.explanation,
            order: qu.order,
          })),
        };
      } catch (err) {
        console.warn('Prisma getQuizBySlug error, falling back:', err);
      }
    }

    const item = dbStore.quizzes.find((q) => q.slug === slug);
    return item ? { ...item } : null;
  }

  static async getQuizById(id: string): Promise<Quiz | null> {
    if (isPrismaAvailable()) {
      try {
        const q = await (prisma as any).quiz.findUnique({
          where: { id },
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
        });
        if (!q) return null;
        return {
          id: q.id,
          slug: q.slug,
          title: q.title,
          category: q.category,
          badge: q.badge,
          icon: q.icon,
          description: q.description,
          recommendedStudyPath: q.recommendedStudyPath,
          difficulty: q.difficulty || 'MEDIUM',
          order: q.order,
          status: q.status,
          seoTitle: q.seoTitle || undefined,
          seoDescription: q.seoDescription || undefined,
          createdBy: q.createdBy || undefined,
          updatedBy: q.updatedBy || undefined,
          createdAt: q.createdAt.toISOString(),
          updatedAt: q.updatedAt.toISOString(),
          questions: (q.questions || []).map((qu: any) => ({
            id: qu.id,
            quizId: qu.quizId,
            questionText: qu.questionText,
            options: qu.options || [],
            correctAnswerIndex: qu.correctAnswerIndex ?? 0,
            explanation: qu.explanation,
            order: qu.order,
          })),
        };
      } catch (err) {
        console.warn('Prisma getQuizById error, falling back:', err);
      }
    }

    const item = dbStore.quizzes.find((q) => q.id === id);
    return item ? { ...item } : null;
  }

  static async createQuiz(data: Partial<Quiz>, user?: User | null): Promise<Quiz> {
    const slug = data.slug || (data.title || 'kviz').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    if (isPrismaAvailable()) {
      try {
        const created = await (prisma as any).quiz.create({
          data: {
            slug,
            title: data.title || 'Nový kvíz',
            category: data.category || 'Právní povědomí',
            badge: data.badge || '10 Otázek',
            icon: data.icon || 'ShieldCheck',
            description: data.description || '',
            recommendedStudyPath: data.recommendedStudyPath || '/studia',
            difficulty: data.difficulty || 'MEDIUM',
            order: data.order || 0,
            status: data.status || 'PUBLISHED',
            seoTitle: data.seoTitle || null,
            seoDescription: data.seoDescription || null,
            createdBy: user?.email || 'admin',
            updatedBy: user?.email || 'admin',
            questions: {
              create: (data.questions || []).map((q, idx) => ({
                questionText: q.questionText,
                options: q.options || [],
                correctAnswerIndex: q.correctAnswerIndex ?? 0,
                explanation: q.explanation || '',
                order: q.order ?? idx + 1,
              })),
            },
          },
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'QUIZ_CREATE',
            module: 'CMS_QUIZZES',
            details: `Vytvořen nový kvíz '${created.title}' (${created.slug}).`,
          },
        });

        return {
          id: created.id,
          slug: created.slug,
          title: created.title,
          category: created.category,
          badge: created.badge,
          icon: created.icon,
          description: created.description,
          recommendedStudyPath: created.recommendedStudyPath,
          difficulty: created.difficulty,
          order: created.order,
          status: created.status,
          seoTitle: created.seoTitle || undefined,
          seoDescription: created.seoDescription || undefined,
          createdBy: created.createdBy || undefined,
          updatedBy: created.updatedBy || undefined,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
          questions: (created.questions || []).map((qu: any) => ({
            id: qu.id,
            quizId: qu.quizId,
            questionText: qu.questionText,
            options: qu.options || [],
            correctAnswerIndex: qu.correctAnswerIndex ?? 0,
            explanation: qu.explanation,
            order: qu.order,
          })),
        };
      } catch (err) {
        console.warn('Prisma createQuiz error, falling back:', err);
      }
    }

    const newQuiz: Quiz = {
      id: 'quiz-' + Date.now(),
      slug,
      title: data.title || 'Nový kvíz',
      category: data.category || 'Právní povědomí',
      badge: data.badge || '10 Otázek',
      icon: data.icon || 'ShieldCheck',
      description: data.description || '',
      recommendedStudyPath: data.recommendedStudyPath || '/studia',
      difficulty: data.difficulty || 'MEDIUM',
      order: data.order || 0,
      status: data.status || 'PUBLISHED',
      seoTitle: data.seoTitle || undefined,
      seoDescription: data.seoDescription || undefined,
      createdBy: user?.email || 'admin',
      updatedBy: user?.email || 'admin',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      questions: (data.questions || []).map((q, idx) => ({
        id: q.id || `q-${Date.now()}-${idx}`,
        quizId: 'quiz-' + Date.now(),
        questionText: q.questionText,
        options: q.options || [],
        correctAnswerIndex: q.correctAnswerIndex ?? 0,
        explanation: q.explanation || '',
        order: q.order ?? idx + 1,
      })),
    };

    dbStore.quizzes.push(newQuiz);
    dbStore.logAudit('QUIZ_CREATE', 'CMS_QUIZZES', `Vytvořen nový kvíz '${newQuiz.title}'.`, user);
    return newQuiz;
  }

  static async updateQuiz(id: string, data: Partial<Quiz>, user?: User | null): Promise<Quiz> {
    if (isPrismaAvailable()) {
      try {
        const updatePayload: any = {
          updatedBy: user?.email || 'admin',
        };
        if (data.title !== undefined) updatePayload.title = data.title;
        if (data.slug !== undefined) updatePayload.slug = data.slug;
        if (data.category !== undefined) updatePayload.category = data.category;
        if (data.badge !== undefined) updatePayload.badge = data.badge;
        if (data.icon !== undefined) updatePayload.icon = data.icon;
        if (data.description !== undefined) updatePayload.description = data.description;
        if (data.recommendedStudyPath !== undefined) updatePayload.recommendedStudyPath = data.recommendedStudyPath;
        if (data.difficulty !== undefined) updatePayload.difficulty = data.difficulty;
        if (data.order !== undefined) updatePayload.order = data.order;
        if (data.status !== undefined) updatePayload.status = data.status;
        if (data.seoTitle !== undefined) updatePayload.seoTitle = data.seoTitle;
        if (data.seoDescription !== undefined) updatePayload.seoDescription = data.seoDescription;

        if (data.questions) {
          await (prisma as any).quizQuestion.deleteMany({ where: { quizId: id } });
          updatePayload.questions = {
            create: data.questions.map((q, idx) => ({
              questionText: q.questionText,
              options: q.options || [],
              correctAnswerIndex: q.correctAnswerIndex ?? 0,
              explanation: q.explanation || '',
              order: q.order ?? idx + 1,
            })),
          };
        }

        const updated = await (prisma as any).quiz.update({
          where: { id },
          data: updatePayload,
          include: {
            questions: {
              orderBy: { order: 'asc' },
            },
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'QUIZ_UPDATE',
            module: 'CMS_QUIZZES',
            details: `Upraven kvíz '${updated.title}' (${id}).`,
          },
        });

        return {
          id: updated.id,
          slug: updated.slug,
          title: updated.title,
          category: updated.category,
          badge: updated.badge,
          icon: updated.icon,
          description: updated.description,
          recommendedStudyPath: updated.recommendedStudyPath,
          difficulty: updated.difficulty,
          order: updated.order,
          status: updated.status,
          seoTitle: updated.seoTitle || undefined,
          seoDescription: updated.seoDescription || undefined,
          createdBy: updated.createdBy || undefined,
          updatedBy: updated.updatedBy || undefined,
          createdAt: updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
          questions: (updated.questions || []).map((qu: any) => ({
            id: qu.id,
            quizId: qu.quizId,
            questionText: qu.questionText,
            options: qu.options || [],
            correctAnswerIndex: qu.correctAnswerIndex ?? 0,
            explanation: qu.explanation,
            order: qu.order,
          })),
        };
      } catch (err) {
        console.warn('Prisma updateQuiz error, falling back:', err);
      }
    }

    const idx = dbStore.quizzes.findIndex((q) => q.id === id);
    if (idx === -1) throw new Error('Kvíz nenalezen.');

    const current = dbStore.quizzes[idx];
    const updated: Quiz = {
      ...current,
      ...data,
      updatedBy: user?.email || 'admin',
      updatedAt: new Date().toISOString(),
    };
    dbStore.quizzes[idx] = updated;
    dbStore.logAudit('QUIZ_UPDATE', 'CMS_QUIZZES', `Upraven kvíz '${updated.title}'.`, user);
    return updated;
  }

  static async deleteQuiz(id: string, user?: User | null): Promise<void> {
    if (isPrismaAvailable()) {
      try {
        const item = await (prisma as any).quiz.findUnique({ where: { id } });
        if (item) {
          await (prisma as any).quiz.delete({ where: { id } });
          await prisma.auditLog.create({
            data: {
              userId: user?.id,
              userEmail: user?.email,
              action: 'QUIZ_DELETE',
              module: 'CMS_QUIZZES',
              details: `Smazán kvíz '${item.title}' (${id}).`,
            },
          });
        }
        return;
      } catch (err) {
        console.warn('Prisma deleteQuiz error, falling back:', err);
      }
    }

    const idx = dbStore.quizzes.findIndex((q) => q.id === id);
    if (idx !== -1) {
      const title = dbStore.quizzes[idx].title;
      dbStore.quizzes.splice(idx, 1);
      dbStore.logAudit('QUIZ_DELETE', 'CMS_QUIZZES', `Smazán kvíz '${title}'.`, user);
    }
  }

  // ------------------------------------------------------
  // MEMENTO CASES (PROCESNÍ CHYBY & MEMENTO)
  // ------------------------------------------------------
}
