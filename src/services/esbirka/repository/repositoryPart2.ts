import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../../../db/prisma';
import { NormalizedLegalAct, NormalizedLegalSection, NormalizedLegalVersion, VersionValidityInfo, VersionValidityStatus } from '../validationTypes';
import { SyncAuditStatusType, ActChangeType } from '../syncTypes';
import { ExistingActSnapshot } from '../EsbirkaChangeDetector';
import { EsbirkaNormalizer } from '../EsbirkaNormalizer';
import { EsbirkaApiError } from '../errors';

export interface LegalActVersionRecord {
  id: string;
  legalActId: string;
  versionNumber: string;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  promulgationDate: Date | null;
  contentSnapshot: any;
  contentHash: string;
  changeSummary: string | null;
  sourceNote: string | null;
  createdAt: Date;
  isValidAtDate?: boolean;
  isCurrent?: boolean;
  validityStatus?: VersionValidityStatus;
}

export interface PersistSyncAuditParams {
  syncId: string;
  actCode: string;
  legalActId?: string | null;
  syncType?: string;
  status: SyncAuditStatusType;
  startedAt: Date;
  finishedAt?: Date | null;
  durationMs?: number | null;
  httpStatus?: number | null;
  apiCallsCount?: number;
  recordsReceived?: number;
  recordsNew?: number;
  recordsChanged?: number;
  recordsUnchanged?: number;
  errorsCount?: number;
  responseHash?: string | null;
  errorMessage?: string | null;
  initiatedBy?: string;
  quotaUsageIn24h?: number;
}

export interface LegalActRecord {
  id: string;
  actCode: string;
  actNumber: number;
  actYear: number;
  collection: string;
  title: string;
  shortTitle: string | null;
  actType: string;
  category: string;
  status: string;
  source: string;
  sourceUri: string | null;
  passedDate: Date | null;
  promulgationDate: Date | null;
  effectiveFrom: Date | null;
  effectiveTo: Date | null;
  lastAmendedDate: Date | null;
  lastSyncedAt: Date | null;
  lastVerifiedAt: Date | null;
  contentHash: string;
  etag: string | null;
  syncPriority: number;
  rawMetadata: any;
  createdAt: Date;
  updatedAt: Date;
  sections?: Array<{
    id: string;
    sectionNumber: string;
    sectionOrder: number;
    title: string | null;
    content: string;
    isKeySection: boolean;
    practicalNote: string | null;
    courtRelevance: string | null;
  }>;
  versions?: Array<{
    id: string;
    versionNumber: string;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    promulgationDate: Date | null;
    contentSnapshot: any;
    contentHash: string;
    changeSummary: string | null;
    sourceNote: string | null;
    createdAt: Date;
  }>;
}

/**
 * Enterprise Transactional Repository for Legal Acts, Versions, Sections, and Audits.
 *
 * Guarantees:
 * - Atomicity via Prisma $transaction (All-or-Nothing).
 * - Full historical versioning without destructive overwrites.
 * - Idempotent upserts keyed on unique identifiers.
 * - In-memory mirror for isolated testing and preview sandbox resilience.
 */
import { EsbirkaLegalRepositoryPart1 } from './repositoryPart1';

export class EsbirkaLegalRepositoryPart2 extends EsbirkaLegalRepositoryPart1 {
  /**
   * Fetches the latest sync audits, ordered by startedAt descending.
   */
  public static async getAllAudits(limit: number = 50): Promise<PersistSyncAuditParams[]> {
    if (isPrismaAvailable()) {
      try {
        const audits = await prisma.legalSyncAudit.findMany({
          orderBy: { startedAt: 'desc' },
          take: limit,
          include: {
            legalAct: {
              select: { title: true }
            }
          }
        });
        return audits.map((audit: any) => ({
          syncId: audit.id,
          actCode: audit.actCode,
          legalActId: audit.legalActId,
          legalActTitle: audit.legalAct?.title,
          syncType: audit.syncType,
          status: audit.status as any,
          startedAt: audit.startedAt,
          finishedAt: audit.finishedAt,
          durationMs: audit.durationMs,
          httpStatus: audit.httpStatus,
          apiCallsCount: audit.apiCallsCount,
          recordsReceived: audit.recordsReceived,
          recordsNew: audit.recordsNew,
          recordsChanged: audit.recordsChanged,
          recordsUnchanged: audit.recordsUnchanged,
          errorsCount: audit.errorsCount,
          responseHash: audit.responseHash,
          errorMessage: audit.errorMessage,
          initiatedBy: audit.initiatedBy,
          quotaUsageIn24h: audit.quotaUsageIn24h,
        }));
      } catch (err: any) {
        console.warn(`[EsbirkaLegalRepository] DB getAllAudits failed (${err?.message}), falling back to memory.`);
      }
    }

    return Array.from(this.memorySyncAudits.values())
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
      .slice(0, limit);
  }

  /**
   * Fetches all stored legal acts for client/API consumers.
   */
  public static async getAllActs(): Promise<LegalActRecord[]> {
    if (isPrismaAvailable()) {
      try {
        const acts = await prisma.legalAct.findMany({
          orderBy: { syncPriority: 'asc' },
          include: {
            sections: {
              orderBy: { sectionOrder: 'asc' },
            },
          },
        });
        if (acts && acts.length > 0 && (acts[0] as any)?.id !== 'dummy-1234-uuid' && (acts[0] as any)?.actCode) {
          return acts as any;
        }
      } catch (err: any) {
        console.warn(`[EsbirkaLegalRepository] DB getAllActs failed (${err?.message}), falling back to memory.`);
      }
    }

    return Array.from(this.memoryActs.values()).sort((a, b) => a.syncPriority - b.syncPriority);
  }

  /**
   * Fetches full details of a specific legal act by code.
   */
  public static async getActDetailsByCode(actCode: string): Promise<LegalActRecord | null> {
    const formattedCode = actCode.replace('-', '/');

    if (isPrismaAvailable()) {
      try {
        const act = await prisma.legalAct.findFirst({
          where: {
            OR: [
              { actCode: formattedCode },
              { actCode: actCode },
            ],
          },
          include: {
            sections: {
              orderBy: { sectionOrder: 'asc' },
            },
            versions: {
              orderBy: { effectiveFrom: 'desc' },
            },
          },
        });
        if (act && (act as any).id !== 'dummy-1234-uuid' && (act as any).actCode && (act as any).title) {
          return act as any;
        }
      } catch (err: any) {
        console.warn(`[EsbirkaLegalRepository] DB getActDetailsByCode failed (${err?.message}), falling back to memory.`);
      }
    }

    const memAct = this.memoryActs.get(formattedCode) || this.memoryActs.get(actCode);
    return memAct || null;
  }

  /**
   * Selects the single priority legal act that most urgently needs synchronization.
   * Priority rule: Acts never synced (lastSyncedAt is null) come first,
   * followed by acts with the oldest lastSyncedAt timestamp.
   */
  public static async findNextPriorityActToSync<T extends { actCode: string; cislo: number; rok: number; title: string }>(
    priorityList: T[]
  ): Promise<T> {
    if (priorityList.length === 0) {
      throw new Error('Priority list cannot be empty.');
    }

    // Map priority list with their lastSyncedAt from DB or memory
    const actsWithTimestamps: Array<{ target: T; lastSyncedAt: Date | null }> = [];

    for (const target of priorityList) {
      let lastSyncedAt: Date | null = null;

      if (isPrismaAvailable()) {
        try {
          const act = await prisma.legalAct.findUnique({
            where: { actCode: target.actCode },
            select: { lastSyncedAt: true },
          });
          if (act) {
            lastSyncedAt = act.lastSyncedAt;
          }
        } catch {
          // fallback to memory
        }
      }

      if (!lastSyncedAt) {
        const memAct = this.memoryActs.get(target.actCode);
        if (memAct) {
          lastSyncedAt = memAct.lastSyncedAt;
        }
      }

      actsWithTimestamps.push({ target, lastSyncedAt });
    }

    // Sort: null lastSyncedAt first, then oldest Date
    actsWithTimestamps.sort((a, b) => {
      if (a.lastSyncedAt === null && b.lastSyncedAt === null) return 0;
      if (a.lastSyncedAt === null) return -1;
      if (b.lastSyncedAt === null) return 1;
      return a.lastSyncedAt.getTime() - b.lastSyncedAt.getTime();
    });

    return actsWithTimestamps[0].target;
  }

  /**
   * Evaluates version validity based on effective dates and reference date.
   */
  public static determineVersionValidity(
    effectiveFrom: Date,
    effectiveTo: Date | null,
    referenceDate: Date = new Date()
  ): VersionValidityInfo {
    return EsbirkaNormalizer.determineVersionValidity(effectiveFrom, effectiveTo, referenceDate);
  }

}
