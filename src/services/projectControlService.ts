import { prisma, isPrismaAvailable } from '../db/prisma';
import { AuditService } from './auditService';
import crypto from 'crypto';
import type {
  ProjectControlOverview,
  ProjectTaskItem,
  ProjectTaskStatus,
  ProjectTaskPriority,
  ProjectTaskCategory,
  PortalContentItem,
  AuditRecommendationItem,
  ProjectPhaseItem,
} from '../types/projectControl';
import type { SynthesisStatus, SynthesisSeverity, SynthesisCategory } from '@prisma/client';

// In-Memory fallback store for tasks when database is offline
const inMemoryTasks: ProjectTaskItem[] = [];

// ==========================================
// STATIC/VERIFIED EVIDENCE DATA CATALOGS
// ==========================================

export { PORTAL_CONTENT_CATALOG, AUDIT_RECOMMENDATIONS_CATALOG, PROJECT_PHASES_CATALOG } from './projectControlCatalogs';
import { PORTAL_CONTENT_CATALOG, AUDIT_RECOMMENDATIONS_CATALOG, PROJECT_PHASES_CATALOG, BASELINE_TASKS } from './projectControlCatalogs';

export class ProjectControlService {
  /**
   * Initializes baseline tasks if in-memory store is empty.
   */
  private static ensureBaselineTasks() {
    if (inMemoryTasks.length === 0) {
      const now = new Date().toISOString();
      BASELINE_TASKS.forEach((task, idx) => {
        inMemoryTasks.push({
          id: `task-base-${idx + 1}`,
          ...task,
          createdAt: now,
          updatedAt: now,
        });
      });
    }
  }

  /**
   * Returns comprehensive overview metrics and data.
   */
  public static async getOverview(): Promise<ProjectControlOverview> {
    this.ensureBaselineTasks();
    const tasks = await this.getAllTasks();

    const counts: Record<ProjectTaskStatus, number> = {
      DONE: 0,
      IN_PROGRESS: 0,
      PLANNED: 0,
      IDEA: 0,
      BLOCKED: 0,
      ARCHIVED: 0,
    };

    const categoryCounts: Record<string, number> = {};
    const priorityCounts: Record<string, number> = {};

    tasks.forEach((t) => {
      counts[t.status] = (counts[t.status] || 0) + 1;
      categoryCounts[t.category] = (categoryCounts[t.category] || 0) + 1;
      priorityCounts[t.priority] = (priorityCounts[t.priority] || 0) + 1;
    });

    const totalRecommendations = AUDIT_RECOMMENDATIONS_CATALOG.length;
    const resolvedRecommendations = AUDIT_RECOMMENDATIONS_CATALOG.filter((r) => r.status === 'DONE').length;

    const completedPhasesCount = PROJECT_PHASES_CATALOG.filter((p) => p.status === 'DONE').length;
    const totalPhasesCount = PROJECT_PHASES_CATALOG.length;

    const verifiedPages = PORTAL_CONTENT_CATALOG.filter((c) => c.status === 'DONE').length;

    return {
      counts,
      categoryCounts,
      priorityCounts,
      totalContentItems: PORTAL_CONTENT_CATALOG.length,
      totalVerifiedPages: verifiedPages,
      totalRecommendations,
      resolvedRecommendations,
      completedPhasesCount,
      totalPhasesCount,
      systemHealth: {
        status: 'OK',
        prisma: isPrismaAvailable() ? 'connected' : 'in-memory-fallback',
        uptime: process.uptime(),
      },
      recentTickets: tasks.slice(0, 10),
    };
  }

  /**
   * Retrieves all portal content items with optional search/category filter.
   */
  public static getContentCatalog(filter?: { category?: string; search?: string; status?: string }): PortalContentItem[] {
    let items = [...PORTAL_CONTENT_CATALOG];

    if (filter?.category && filter.category !== 'ALL') {
      items = items.filter((i) => i.category === filter.category);
    }
    if (filter?.status && filter.status !== 'ALL') {
      items = items.filter((i) => i.status === filter.status);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase().trim();
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.path.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.features.some((f) => f.toLowerCase().includes(q))
      );
    }

    return items;
  }

  /**
   * Retrieves audit recommendations with optional filter.
   */
  public static getAuditRecommendations(filter?: { phase?: string; priority?: string; status?: string; search?: string }): AuditRecommendationItem[] {
    let items = [...AUDIT_RECOMMENDATIONS_CATALOG];

    if (filter?.phase && filter.phase !== 'ALL') {
      items = items.filter((i) => i.phase === filter.phase);
    }
    if (filter?.priority && filter.priority !== 'ALL') {
      items = items.filter((i) => i.priority === filter.priority);
    }
    if (filter?.status && filter.status !== 'ALL') {
      items = items.filter((i) => i.status === filter.status);
    }
    if (filter?.search) {
      const q = filter.search.toLowerCase().trim();
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.targetModule.toLowerCase().includes(q) ||
          i.auditFileName.toLowerCase().includes(q)
      );
    }

    return items;
  }

  /**
   * Retrieves all project phases.
   */
  public static getProjectPhases(): ProjectPhaseItem[] {
    return [...PROJECT_PHASES_CATALOG];
  }

  /**
   * Retrieves tasks/backlog items from Prisma or in-memory fallback.
   */
  public static async getAllTasks(filters?: {
    status?: ProjectTaskStatus | 'ALL';
    priority?: ProjectTaskPriority | 'ALL';
    category?: ProjectTaskCategory | 'ALL';
    search?: string;
  }): Promise<ProjectTaskItem[]> {
    this.ensureBaselineTasks();

    let tasks: ProjectTaskItem[] = [];

    if (isPrismaAvailable() && prisma) {
      try {
        const dbTickets = await prisma.synthesisTicket.findMany({
          orderBy: { createdAt: 'desc' },
          include: {
            assignedTo: { select: { name: true, email: true } },
            createdBy: { select: { name: true, email: true } },
          },
        });

        if (dbTickets.length > 0) {
          tasks = dbTickets.map((t) => this.mapPrismaTicketToTask(t));
        } else {
          // If DB is empty, use inMemory tasks
          tasks = [...inMemoryTasks];
        }
      } catch (err) {
        console.warn('[ProjectControlService] Failed to read tickets from Prisma, using fallback:', err);
        tasks = [...inMemoryTasks];
      }
    } else {
      tasks = [...inMemoryTasks];
    }

    // Apply filters
    if (filters?.status && filters.status !== 'ALL') {
      tasks = tasks.filter((t) => t.status === filters.status);
    }
    if (filters?.priority && filters.priority !== 'ALL') {
      tasks = tasks.filter((t) => t.priority === filters.priority);
    }
    if (filters?.category && filters.category !== 'ALL') {
      tasks = tasks.filter((t) => t.category === filters.category);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase().trim();
      tasks = tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          (t.notes && t.notes.toLowerCase().includes(q)) ||
          (t.assignedToName && t.assignedToName.toLowerCase().includes(q))
      );
    }

    return tasks;
  }

  /**
   * Creates a new project task / idea / ticket.
   */
  public static async createTask(
    input: {
      title: string;
      description: string;
      status?: ProjectTaskStatus;
      priority?: ProjectTaskPriority;
      category?: ProjectTaskCategory;
      assignedToName?: string;
      notes?: string;
    },
    user?: any,
    ip?: string
  ): Promise<ProjectTaskItem> {
    const now = new Date().toISOString();
    const status: ProjectTaskStatus = input.status || 'IDEA';
    const priority: ProjectTaskPriority = input.priority || 'P2_MEDIUM';
    const category: ProjectTaskCategory = input.category || 'CONTENT';

    const newTask: ProjectTaskItem = {
      id: 'task-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      ticketNumber: 200 + inMemoryTasks.length + 1,
      title: input.title.trim(),
      description: input.description.trim(),
      status,
      priority,
      category,
      source: 'MANUAL_ADMIN',
      assignedToName: input.assignedToName?.trim() || 'Nepřiřazeno',
      createdByName: user?.name || user?.email || 'Administrátor',
      createdAt: now,
      updatedAt: now,
      notes: input.notes?.trim(),
    };

    if (isPrismaAvailable() && prisma) {
      try {
        const dedupHash = crypto.createHash('sha256').update(`${newTask.title}-${Date.now()}`).digest('hex');
        const dbStatus = this.mapTaskStatusToPrisma(status);
        const dbSeverity = this.mapTaskPriorityToPrisma(priority);
        const dbCategory = this.mapTaskCategoryToPrisma(category);

        const created = await prisma.synthesisTicket.create({
          data: {
            title: newTask.title,
            description: newTask.description,
            source: 'MANUAL_ADMIN',
            severity: dbSeverity,
            category: dbCategory,
            status: dbStatus,
            dedupHash,
            createdById: user?.id,
          },
        });

        newTask.id = created.id;
        newTask.ticketNumber = created.ticketNumber;
      } catch (err) {
        console.warn('[ProjectControlService] Failed to persist task in Prisma, saving in-memory:', err);
      }
    }

    inMemoryTasks.unshift(newTask);

    await AuditService.recordLog(
      'CREATE',
      'PROJECT_CONTROL',
      `Vytvořen nový úkol / nápad: "${newTask.title}" (${status}, ${priority})`,
      user,
      ip || '127.0.0.1'
    );

    return newTask;
  }

  /**
   * Updates an existing project task.
   */
  public static async updateTask(
    id: string,
    updates: Partial<{
      title: string;
      description: string;
      status: ProjectTaskStatus;
      priority: ProjectTaskPriority;
      category: ProjectTaskCategory;
      assignedToName: string;
      notes: string;
    }>,
    user?: any,
    ip?: string
  ): Promise<ProjectTaskItem | null> {
    const taskIndex = inMemoryTasks.findIndex((t) => t.id === id || String(t.ticketNumber) === id);
    const now = new Date().toISOString();

    let updatedTask: ProjectTaskItem | null = null;

    if (taskIndex !== -1) {
      const current = inMemoryTasks[taskIndex];
      inMemoryTasks[taskIndex] = {
        ...current,
        ...updates,
        updatedAt: now,
        resolvedAt: updates.status === 'DONE' ? now : updates.status ? undefined : current.resolvedAt,
      };
      updatedTask = inMemoryTasks[taskIndex];
    }

    if (isPrismaAvailable() && prisma) {
      try {
        const isNum = !isNaN(Number(id)) && !id.includes('-');
        const where = isNum ? { ticketNumber: Number(id) } : { id };

        const updateData: any = { updatedAt: new Date() };
        if (updates.title) updateData.title = updates.title;
        if (updates.description) updateData.description = updates.description;
        if (updates.status) {
          updateData.status = this.mapTaskStatusToPrisma(updates.status);
          if (updates.status === 'DONE') updateData.resolvedAt = new Date();
        }
        if (updates.priority) updateData.severity = this.mapTaskPriorityToPrisma(updates.priority);
        if (updates.category) updateData.category = this.mapTaskCategoryToPrisma(updates.category);

        const dbUpdated = await prisma.synthesisTicket.update({
          where: where as any,
          data: updateData,
        });

        if (!updatedTask) {
          updatedTask = this.mapPrismaTicketToTask(dbUpdated);
        }
      } catch (err) {
        console.warn('[ProjectControlService] Failed to update task in Prisma:', err);
      }
    }

    if (updatedTask) {
      await AuditService.recordLog(
        'UPDATE',
        'PROJECT_CONTROL',
        `Aktualizován úkol ID ${id}: Stav: ${updatedTask.status}, Priorita: ${updatedTask.priority}`,
        user,
        ip || '127.0.0.1'
      );
    }

    return updatedTask;
  }

  /**
   * Deletes / archives a project task.
   */
  public static async deleteTask(id: string, user?: any, ip?: string): Promise<boolean> {
    const taskIndex = inMemoryTasks.findIndex((t) => t.id === id || String(t.ticketNumber) === id);
    let title = id;

    if (taskIndex !== -1) {
      title = inMemoryTasks[taskIndex].title;
      inMemoryTasks.splice(taskIndex, 1);
    }

    if (isPrismaAvailable() && prisma) {
      try {
        const isNum = !isNaN(Number(id)) && !id.includes('-');
        const where = isNum ? { ticketNumber: Number(id) } : { id };
        await prisma.synthesisTicket.delete({ where: where as any });
      } catch (err) {
        console.warn('[ProjectControlService] Failed to delete task in Prisma:', err);
      }
    }

    await AuditService.recordLog(
      'DELETE',
      'PROJECT_CONTROL',
      `Smazán / archivován úkol "${title}" (ID ${id})`,
      user,
      ip || '127.0.0.1'
    );

    return true;
  }

  // --- Helper Mapping Functions ---

  private static mapPrismaTicketToTask(ticket: any): ProjectTaskItem {
    let status: ProjectTaskStatus = 'PLANNED';
    switch (ticket.status) {
      case 'RESOLVED':
      case 'CLOSED':
      case 'RELEASED':
      case 'VERIFIED_LOCAL':
        status = 'DONE';
        break;
      case 'IN_PROGRESS':
      case 'IN_TRIAGE':
      case 'IN_PR':
        status = 'IN_PROGRESS';
        break;
      case 'BACKLOG':
      case 'DISCOVERED':
        status = 'PLANNED';
        break;
      case 'IGNORED_FALSE_POSITIVE':
        status = 'ARCHIVED';
        break;
      default:
        status = 'IDEA';
        break;
    }

    let priority: ProjectTaskPriority = 'P2_MEDIUM';
    switch (ticket.severity) {
      case 'P0_CRITICAL':
        priority = 'P0_CRITICAL';
        break;
      case 'P1_HIGH':
        priority = 'P1_HIGH';
        break;
      case 'P2_MEDIUM':
        priority = 'P2_MEDIUM';
        break;
      case 'P3_LOW':
        priority = 'P3_LOW';
        break;
      case 'INFO':
        priority = 'INFO';
        break;
    }

    let category: ProjectTaskCategory = 'CONTENT';
    switch (ticket.category) {
      case 'SECURITY':
        category = 'SECURITY';
        break;
      case 'DATA_INTEGRITY':
        category = 'DATA_INTEGRITY';
        break;
      case 'DEVOPS':
        category = 'DEVOPS';
        break;
      case 'PERFORMANCE':
        category = 'PERFORMANCE';
        break;
      case 'UX':
        category = 'UX';
        break;
      case 'API':
      case 'FUNCTIONAL':
      case 'PERSISTENCE':
        category = 'USER_PORTAL';
        break;
      default:
        category = 'CONTENT';
        break;
    }

    return {
      id: ticket.id,
      ticketNumber: ticket.ticketNumber,
      title: ticket.title,
      description: ticket.description,
      status,
      priority,
      category,
      source: ticket.source || 'MANUAL_ADMIN',
      sourcePath: ticket.sourcePath,
      assignedTo: ticket.assignedToId,
      assignedToName: ticket.assignedTo?.name || ticket.assignedTo?.email || 'Nepřiřazeno',
      createdByName: ticket.createdBy?.name || ticket.createdBy?.email || 'Systém',
      createdAt: ticket.createdAt ? new Date(ticket.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: ticket.updatedAt ? new Date(ticket.updatedAt).toISOString() : new Date().toISOString(),
      resolvedAt: ticket.resolvedAt ? new Date(ticket.resolvedAt).toISOString() : undefined,
    };
  }

  private static mapTaskStatusToPrisma(status: ProjectTaskStatus): SynthesisStatus {
    switch (status) {
      case 'DONE':
        return 'RESOLVED';
      case 'IN_PROGRESS':
        return 'IN_PROGRESS';
      case 'PLANNED':
        return 'BACKLOG';
      case 'IDEA':
        return 'DISCOVERED';
      case 'BLOCKED':
        return 'IN_TRIAGE';
      case 'ARCHIVED':
        return 'IGNORED_FALSE_POSITIVE';
      default:
        return 'DISCOVERED';
    }
  }

  private static mapTaskPriorityToPrisma(priority: ProjectTaskPriority): SynthesisSeverity {
    switch (priority) {
      case 'P0_CRITICAL':
        return 'P0_CRITICAL';
      case 'P1_HIGH':
        return 'P1_HIGH';
      case 'P2_MEDIUM':
        return 'P2_MEDIUM';
      case 'P3_LOW':
        return 'P3_LOW';
      case 'INFO':
        return 'INFO';
      default:
        return 'P2_MEDIUM';
    }
  }

  private static mapTaskCategoryToPrisma(category: ProjectTaskCategory): SynthesisCategory {
    switch (category) {
      case 'SECURITY':
        return 'SECURITY';
      case 'DATA_INTEGRITY':
        return 'DATA_INTEGRITY';
      case 'DEVOPS':
        return 'DEVOPS';
      case 'PERFORMANCE':
        return 'PERFORMANCE';
      case 'UX':
        return 'UX';
      default:
        return 'FUNCTIONAL';
    }
  }
}
