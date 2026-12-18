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
import { EsbirkaLegalRepositoryCore } from './repositoryCore';

export class EsbirkaLegalRepositoryPart1 extends EsbirkaLegalRepositoryCore {
  /**
   * Internal memory store persistence with full relational fidelity.
   */
  protected static persistToMemoryStore(
    normalizedAct: NormalizedLegalAct,
    changeType: ActChangeType,
    etag: string | null,
    now: Date
  ): LegalActRecord {
    let act = this.memoryActs.get(normalizedAct.actCode);

    if (changeType === 'NEW' || !act) {
      const actId = crypto.randomUUID();
      const sections = normalizedAct.sections.map((s) => ({
        id: crypto.randomUUID(),
        sectionNumber: s.sectionNumber,
        sectionOrder: s.sectionOrder,
        title: s.title,
        content: s.content,
        isKeySection: s.isKeySection,
        practicalNote: s.practicalNote,
        courtRelevance: s.courtRelevance,
      }));

      const version = {
        id: crypto.randomUUID(),
        versionNumber: normalizedAct.versionSnapshot.versionNumber,
        effectiveFrom: normalizedAct.versionSnapshot.effectiveFrom,
        effectiveTo: normalizedAct.versionSnapshot.effectiveTo,
        promulgationDate: normalizedAct.versionSnapshot.promulgationDate,
        contentSnapshot: normalizedAct.versionSnapshot.contentSnapshot,
        contentHash: normalizedAct.versionSnapshot.contentHash,
        changeSummary: 'Počáteční synchronizace z e-Sbírky (in-memory)',
        sourceNote: normalizedAct.versionSnapshot.sourceNote,
        createdAt: now,
      };

      act = {
        id: actId,
        actCode: normalizedAct.actCode,
        actNumber: normalizedAct.actNumber,
        actYear: normalizedAct.actYear,
        collection: normalizedAct.collection,
        title: normalizedAct.title,
        shortTitle: normalizedAct.shortTitle,
        actType: normalizedAct.actType,
        category: normalizedAct.category,
        status: normalizedAct.status,
        source: normalizedAct.source,
        sourceUri: normalizedAct.sourceUri,
        passedDate: normalizedAct.passedDate,
        promulgationDate: normalizedAct.promulgationDate,
        effectiveFrom: normalizedAct.effectiveFrom,
        effectiveTo: normalizedAct.effectiveTo,
        lastAmendedDate: normalizedAct.lastAmendedDate,
        lastSyncedAt: now,
        lastVerifiedAt: now,
        contentHash: normalizedAct.contentHash,
        etag,
        syncPriority: normalizedAct.syncPriority,
        rawMetadata: normalizedAct.rawMetadata,
        createdAt: now,
        updatedAt: now,
        sections,
        versions: [version],
      };

      this.memoryActs.set(normalizedAct.actCode, act);
      return act;
    }

    if (changeType === 'CHANGED') {
      act.title = normalizedAct.title;
      act.shortTitle = normalizedAct.shortTitle;
      act.contentHash = normalizedAct.contentHash;
      act.lastSyncedAt = now;
      act.lastVerifiedAt = now;
      act.etag = etag;
      act.updatedAt = now;

      // Add version snapshot without deleting previous
      if (!act.versions) act.versions = [];
      act.versions.push({
        id: crypto.randomUUID(),
        versionNumber: normalizedAct.versionSnapshot.versionNumber,
        effectiveFrom: normalizedAct.versionSnapshot.effectiveFrom,
        effectiveTo: normalizedAct.versionSnapshot.effectiveTo,
        promulgationDate: normalizedAct.versionSnapshot.promulgationDate,
        contentSnapshot: normalizedAct.versionSnapshot.contentSnapshot,
        contentHash: normalizedAct.versionSnapshot.contentHash,
        changeSummary: `Aktualizace znění ${now.toISOString().slice(0, 10)} (in-memory)`,
        sourceNote: normalizedAct.versionSnapshot.sourceNote,
        createdAt: now,
      });

      // Update sections
      act.sections = normalizedAct.sections.map((s) => ({
        id: crypto.randomUUID(),
        sectionNumber: s.sectionNumber,
        sectionOrder: s.sectionOrder,
        title: s.title,
        content: s.content,
        isKeySection: s.isKeySection,
        practicalNote: s.practicalNote,
        courtRelevance: s.courtRelevance,
      }));

      return act;
    }

    // UNCHANGED
    act.lastSyncedAt = now;
    act.lastVerifiedAt = now;
    act.etag = etag;
    act.updatedAt = now;

    return act;
  }

  /**
   * Persists or updates a synchronization audit log entry.
   */
  public static async recordSyncAudit(params: PersistSyncAuditParams): Promise<void> {
    const existing = this.memorySyncAudits.get(params.syncId);
    this.memorySyncAudits.set(params.syncId, {
      ...existing,
      ...params,
      quotaUsageIn24h: params.quotaUsageIn24h !== undefined ? params.quotaUsageIn24h : (existing?.quotaUsageIn24h ?? 1),
    });

    if (isPrismaAvailable()) {
      try {
        await prisma.legalSyncAudit.upsert({
          where: { id: params.syncId },
          create: {
            id: params.syncId,
            actCode: params.actCode,
            legalActId: params.legalActId || null,
            syncType: params.syncType || 'AUTOMATIC_CRON',
            startedAt: params.startedAt,
            finishedAt: params.finishedAt || null,
            durationMs: params.durationMs || null,
            status: params.status as any,
            httpStatus: params.httpStatus || null,
            apiCallsCount: params.apiCallsCount ?? 1,
            recordsReceived: params.recordsReceived ?? 0,
            recordsNew: params.recordsNew ?? 0,
            recordsChanged: params.recordsChanged ?? 0,
            recordsUnchanged: params.recordsUnchanged ?? 0,
            errorsCount: params.errorsCount ?? 0,
            responseHash: params.responseHash || null,
            errorMessage: params.errorMessage || null,
            initiatedBy: params.initiatedBy || 'SYSTEM',
            quotaUsageIn24h: params.quotaUsageIn24h ?? 1,
          },
          update: {
            finishedAt: params.finishedAt || null,
            durationMs: params.durationMs || null,
            status: params.status as any,
            httpStatus: params.httpStatus || null,
            recordsReceived: params.recordsReceived ?? 0,
            recordsNew: params.recordsNew ?? 0,
            recordsChanged: params.recordsChanged ?? 0,
            recordsUnchanged: params.recordsUnchanged ?? 0,
            errorsCount: params.errorsCount ?? 0,
            responseHash: params.responseHash || null,
            errorMessage: params.errorMessage || null,
            quotaUsageIn24h: params.quotaUsageIn24h ?? 1,
          },
        });
      } catch (dbErr: any) {
        console.warn(`[EsbirkaLegalRepository] Failed to persist sync audit to DB (${dbErr?.message}).`);
      }
    }
  }

  /**
   * Latest sync audit (any type/status) from DB, falling back to the
   * in-memory mirror. Lets the scheduler report the real last check
   * even after a process restart instead of "never".
   */
  public static async getLatestSyncAudit(): Promise<PersistSyncAuditParams | null> {
    if (isPrismaAvailable()) {
      try {
        const audit = await prisma.legalSyncAudit.findFirst({
          orderBy: { startedAt: 'desc' },
        });
        if (audit) {
          return {
            syncId: audit.id,
            actCode: audit.actCode,
            legalActId: audit.legalActId,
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
          };
        }
      } catch (err: any) {
        // Fallback to memory mirror below
      }
    }
    let latest: PersistSyncAuditParams | null = null;
    for (const audit of this.memorySyncAudits.values()) {
      if (!latest || new Date(audit.startedAt).getTime() > new Date(latest.startedAt).getTime()) {
        latest = audit;
      }
    }
    return latest;
  }

  /**
   * Gets a sync audit log by syncId.
   */
  public static async getSyncAudit(syncId: string): Promise<PersistSyncAuditParams | null> {
    if (isPrismaAvailable()) {
      try {
        const audit = await prisma.legalSyncAudit.findUnique({
          where: { id: syncId },
        });
        if (audit) {
          return {
            syncId: audit.id,
            actCode: audit.actCode,
            legalActId: audit.legalActId,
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
          };
        }
      } catch (err: any) {
        // Fallback
      }
    }

    return this.memorySyncAudits.get(syncId) || null;
  }

}
