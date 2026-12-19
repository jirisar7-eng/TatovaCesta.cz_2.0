import { prisma, isPrismaAvailable, markPrismaUnavailable, isFallbackAllowed } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { AuditService } from '../auditService';
import { redactCaseDownloads } from '../scanGate';
import { CarePlanService } from '../care/carePlanService';
import { CareOccurrenceEngine } from '../care/careOccurrenceEngine';
import { DeterministicJudgmentParser } from '../deterministicJudgmentParser';
import {
  User, ClientCase, CaseParticipant, CaseChild, CaseEvent, CaseDeadline,
  CaseTask, CaseNote, CaseDocument, CaseEvidence, CaseCommunication,
  CareArrangement, CaseTimelineItem,
} from '../../types';

export const getPrismaClient = () => prisma;

export class CaseCore {
  /**
   * Helper: check if user is admin
   */
  protected static isAdmin(user: User): boolean {
    return user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || (user.role as any) === 'SUPER_ADMIN_OWNER' || (user.role as any) === 'SYSTEM_ADMIN';
  }

  /**
   * Authorize access to a specific case by caseId
   */
  public static async authorizeCaseAccess(caseId: string, user: User): Promise<ClientCase> {
    const prisma = getPrismaClient();

    const activeCase = await this.getCaseById(caseId, user);
    if (!activeCase) {
      throw new Error('Případ nebyl nalezen.');
    }
    const caseOwner = activeCase.ownerId || (activeCase as any).userId;
    if (caseOwner && caseOwner !== user.id && !this.isAdmin(user)) {
      throw new Error('Přístup odepřen: Nemáte oprávnění k tomuto případu.');
    }
    return activeCase;
  }

  /**
   * Get all cases owned by user (or all if admin)
   */
  public static async getCasesForUser(targetUserId: string, requestingUser: User): Promise<ClientCase[]> {
    if (targetUserId !== requestingUser.id && !this.isAdmin(requestingUser)) {
      throw new Error('Přístup odepřen: Nemáte oprávnění zobrazit případy jiného uživatele.');
    }

    if (!isPrismaAvailable()) {
      return dbStore.cases.filter(c => c.ownerId === targetUserId || (c as any).userId === targetUserId);
    }

    try {
      const prisma = getPrismaClient();
      if (!prisma)
        throw new Error("Databáze není dostupná.");

      const found = await (prisma).case.findMany({
        where: { ownerId: targetUserId },
        include: {
          children: true,
          participants: true,
          careArrangements: true,
          documents: true,
          evidence: true,
          deadlines: true,
          tasks: true,
          events: true,
          notes: true,
          carePlans: {
            include: {
              days: true,
              holidayRules: true,
              children: true,
            }
          }
        },
        orderBy: { updatedAt: 'desc' },
      });
      return (found || []).map((c: any) => redactCaseDownloads(c));
    } catch (err: any) {
      if (!isFallbackAllowed()) throw err;
      markPrismaUnavailable(err);
      return dbStore.cases.filter(c => c.ownerId === targetUserId || (c as any).userId === targetUserId);
    }
  }

  /**
   * Get single case with all sub-modules loaded
   */
  public static async getCaseById(caseId: string, requestingUser: User): Promise<ClientCase | null> {
    if (!isPrismaAvailable()) {
      const memoryCase = dbStore.cases.find(c => c.id === caseId);
      if (memoryCase) {
        const caseOwner = memoryCase.ownerId || (memoryCase as any).userId;
        if (caseOwner && caseOwner !== requestingUser.id && !this.isAdmin(requestingUser)) {
          throw new Error('Přístup odepřen: Tento spis patří jinému uživateli.');
        }
        return memoryCase;
      }
      return null;
    }

    try {
      const prisma = getPrismaClient();
      if (!prisma)
        throw new Error("Databáze není dostupná.");

      const c = await (prisma).case.findUnique({
        where: { id: caseId },
        include: {
          children: true,
          participants: true,
          events: { orderBy: { eventDate: 'asc' } },
          deadlines: { orderBy: { dueDate: 'asc' } },
          tasks: { orderBy: { createdAt: 'desc' } },
          notes: { orderBy: { createdAt: 'desc' } },
          documents: { orderBy: { createdAt: 'desc' } },
          evidence: {
            include: { document: true, event: true },
            orderBy: { createdAt: 'desc' },
          },
          communications: { orderBy: { date: 'desc' } },
          careArrangements: { orderBy: { createdAt: 'desc' } },
          carePlans: {
            include: {
              days: true,
              holidayRules: true,
              children: true,
            }
          }
        },
      });
      if (c) {
        const caseOwner = c.ownerId || (c as any).userId;
        if (caseOwner && caseOwner !== requestingUser.id && !this.isAdmin(requestingUser)) {
          throw new Error('Přístup odepřen: Tento spis patří jinému uživateli.');
        }
        return redactCaseDownloads(c);
      }
      return null;
    } catch (err: any) {
      if (err.message && err.message.includes('Přístup odepřen')) {
        throw err;
      }
      if (!isFallbackAllowed()) throw err;
      markPrismaUnavailable(err);
      const memoryCase = dbStore.cases.find(c => c.id === caseId);
      if (memoryCase) {
        const caseOwner = memoryCase.ownerId || (memoryCase as any).userId;
        if (caseOwner && caseOwner !== requestingUser.id && !this.isAdmin(requestingUser)) {
          throw new Error('Přístup odepřen: Tento spis patří jinému uživateli.');
        }
        return memoryCase;
      }
      return null;
    }
  }

  /**
   * Auto-provisions a clean initial case for a father on first entrance
   */
  public static async createDefaultCaseForUser(userId: string, requestingUser: User, data: Partial<ClientCase> = {}): Promise<ClientCase> {
    const prisma = getPrismaClient();

    const user = await prisma.user.findUnique({ where: { id: userId } }) || requestingUser;
    const now = new Date().toISOString();
    const caseId = `case-${userId}-${Date.now()}`;

    const newCase: ClientCase = {
      id: caseId,
      ownerId: userId,
      title: data.title?.trim() || `Opatrovnická složka - ${user.name || 'Můj případ'}`,
      caseNumber: data.caseNumber?.trim() || '',
      court: data.court?.trim() || '',
      caseType: 'OPATROVNICKE',
      status: 'ACTIVE',
      description: data.description?.trim() || '',
      currentCareType: data.currentCareType || null,
      createdAt: now,
      updatedAt: now,
      children: [],
      participants: [
        {
          id: `part-${Date.now()}-1`,
          caseId,
          name: user.name || 'Otec',
          role: 'OTEC',
          email: user.email,
          institution: 'Otec',
          createdAt: now,
          updatedAt: now,
        },
      ],
      careArrangements: [],
    };


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const created = await (prisma).case.create({
      data: {
        id: caseId,
        ownerId: userId,
        title: newCase.title,
        caseNumber: newCase.caseNumber || null,
        court: newCase.court || null,
        caseType: newCase.caseType,
        status: newCase.status,
        description: newCase.description,
        currentCareType: newCase.currentCareType,
        participants: {
          create: [
            {
              name: user.name || 'Otec',
              role: 'OTEC',
              email: user.email,
              institution: 'Otec',
            },
          ],
        },
      },
      include: {
        children: true,
        participants: true,
        careArrangements: true,
      },
    });
    return created;
  }

  /** Smazání vlastního spisu včetně podřízených záznamů (kaskáda v DB). */
  public static async deleteCase(caseId: string, requestingUser: User): Promise<boolean> {
    const prisma = getPrismaClient();
    if (!prisma) throw new Error('Databáze není dostupná.');
    await this.authorizeCaseAccess(caseId, requestingUser);
    await prisma.case.delete({ where: { id: caseId } });
    await AuditService.recordLog('CASE_DELETED', 'ClientCase', `Smazání spisu ID: ${caseId}`, requestingUser);
    return true;
  }

  /**
   * Update core case attributes
   */
  public static async updateCase(caseId: string, requestingUser: User, data: Partial<ClientCase>): Promise<ClientCase> {
    const prisma = getPrismaClient();

    await this.authorizeCaseAccess(caseId, requestingUser);
    const now = new Date().toISOString();


    if (!prisma)
      throw new Error("Databáze není dostupná.");

    const updated = await (prisma).case.update({
      where: { id: caseId },
      data: {
        title: data.title,
        caseNumber: data.caseNumber,
        court: data.court,
        caseType: data.caseType,
        status: data.status,
        description: data.description,
        currentCareType: data.currentCareType,
        updatedAt: new Date(),
      },
    });
    await AuditService.recordLog(
      'CASE_UPDATED',
      'ClientCase',
      `Aktualizace spisu ID: ${caseId} (${data.title || ''})`,
      requestingUser
    );
    return updated;
  }

  // ----------------------------------------------------
  // CHILDREN CRUD
}
