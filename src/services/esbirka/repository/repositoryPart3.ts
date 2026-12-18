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
import { EsbirkaLegalRepositoryPart2 } from './repositoryPart2';

export class EsbirkaLegalRepositoryPart3 extends EsbirkaLegalRepositoryPart2 {
  /**
   * Retrieves all available time versions (časová znění) for a given legal act.
   * Versions are ordered by effectiveFrom descending.
   */
  public static async getActVersions(
    actCode: string,
    referenceDate: Date = new Date()
  ): Promise<LegalActVersionRecord[]> {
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
            versions: {
              orderBy: { effectiveFrom: 'desc' },
            },
          },
        });

        if (act && act.versions) {
          return act.versions.map((v) => {
            const valInfo = EsbirkaNormalizer.determineVersionValidity(v.effectiveFrom, v.effectiveTo, referenceDate);
            return {
              id: v.id,
              legalActId: v.legalActId,
              versionNumber: v.versionNumber,
              effectiveFrom: v.effectiveFrom,
              effectiveTo: v.effectiveTo,
              promulgationDate: v.promulgationDate,
              contentSnapshot: v.contentSnapshot,
              contentHash: v.contentHash,
              changeSummary: v.changeSummary,
              sourceNote: v.sourceNote,
              createdAt: v.createdAt,
              isValidAtDate: valInfo.isValidAtDate,
              isCurrent: valInfo.isCurrent,
              validityStatus: valInfo.status,
            };
          });
        }
      } catch (err: any) {
        console.warn(`[EsbirkaLegalRepository] DB getActVersions failed (${err?.message}), falling back to memory.`);
      }
    }

    const memAct = this.memoryActs.get(formattedCode) || this.memoryActs.get(actCode);
    if (!memAct || !memAct.versions) {
      return [];
    }

    const sorted = [...memAct.versions].sort((a, b) => {
      const aTime = a.effectiveFrom instanceof Date ? a.effectiveFrom.getTime() : new Date(a.effectiveFrom).getTime();
      const bTime = b.effectiveFrom instanceof Date ? b.effectiveFrom.getTime() : new Date(b.effectiveFrom).getTime();
      return bTime - aTime;
    });

    return sorted.map((v) => {
      const effectiveFromDate = v.effectiveFrom instanceof Date ? v.effectiveFrom : new Date(v.effectiveFrom);
      const effectiveToDate = v.effectiveTo ? (v.effectiveTo instanceof Date ? v.effectiveTo : new Date(v.effectiveTo)) : null;
      const valInfo = EsbirkaNormalizer.determineVersionValidity(effectiveFromDate, effectiveToDate, referenceDate);
      return {
        id: v.id,
        legalActId: memAct.id,
        versionNumber: v.versionNumber,
        effectiveFrom: effectiveFromDate,
        effectiveTo: effectiveToDate,
        promulgationDate: v.promulgationDate,
        contentSnapshot: v.contentSnapshot,
        contentHash: v.contentHash,
        changeSummary: v.changeSummary,
        sourceNote: v.sourceNote,
        createdAt: new Date(),
        isValidAtDate: valInfo.isValidAtDate,
        isCurrent: valInfo.isCurrent,
        validityStatus: valInfo.status,
      };
    });
  }

  /**
   * Retrieves specific version details / snapshot for historical legal inspection.
   */
  public static async getActVersionDetails(
    actCode: string,
    versionIdOrNumber: string,
    referenceDate: Date = new Date()
  ): Promise<LegalActVersionRecord | null> {
    const versions = await this.getActVersions(actCode, referenceDate);
    const found = versions.find(
      (v) => v.id === versionIdOrNumber || v.versionNumber === versionIdOrNumber
    );
    return found || null;
  }

  /**
   * Retrieves the wording (sections snapshot) of a legal act valid at a specific date.
   */
  public static async getActWordingAtDate(
    actCode: string,
    referenceDate: Date = new Date()
  ): Promise<{
    act: LegalActRecord;
    version: LegalActVersionRecord;
    validity: 'CURRENT' | 'PAST' | 'FUTURE';
    sections: any[];
    referenceDate: Date;
  } | null> {
    const act = await this.getActDetailsByCode(actCode);
    if (!act) return null;

    const versions = await this.getActVersions(actCode, referenceDate);
    if (versions.length === 0) return null;

    // Find the version valid at referenceDate
    const refMs = referenceDate.getTime();
    let matchingVersion = versions.find((v) => {
      const fromMs = v.effectiveFrom instanceof Date ? v.effectiveFrom.getTime() : new Date(v.effectiveFrom).getTime();
      const toMs = v.effectiveTo ? (v.effectiveTo instanceof Date ? v.effectiveTo.getTime() : new Date(v.effectiveTo).getTime()) : Infinity;
      return refMs >= fromMs && refMs <= toMs;
    });

    if (!matchingVersion) {
      matchingVersion = versions[0];
    }

    let status: 'CURRENT' | 'PAST' | 'FUTURE';
    const actFromMs = act.effectiveFrom ? (act.effectiveFrom instanceof Date ? act.effectiveFrom.getTime() : new Date(act.effectiveFrom).getTime()) : 0;
    const versionFromMs = matchingVersion.effectiveFrom instanceof Date ? matchingVersion.effectiveFrom.getTime() : new Date(matchingVersion.effectiveFrom).getTime();
    const versionToMs = matchingVersion.effectiveTo ? (matchingVersion.effectiveTo instanceof Date ? matchingVersion.effectiveTo.getTime() : new Date(matchingVersion.effectiveTo).getTime()) : null;
    const todayMs = new Date().getTime();

    if (refMs < actFromMs || refMs < versionFromMs) {
      status = 'FUTURE';
    } else if (versionToMs !== null && versionToMs < todayMs) {
      status = 'PAST';
    } else {
      status = 'CURRENT';
    }

    const rawSections = matchingVersion.contentSnapshot || act.sections || [];
    const sections = Array.isArray(rawSections) ? rawSections : [];

    return {
      act,
      version: matchingVersion,
      validity: status,
      sections,
      referenceDate,
    };
  }

  /**
   * Helper to extract sections array safely from a version content snapshot.
   */
  public static extractSectionsFromSnapshot(snapshot: any): any[] {
    if (Array.isArray(snapshot)) return snapshot;
    if (snapshot && typeof snapshot === 'object' && Array.isArray(snapshot.sections)) {
      return snapshot.sections;
    }
    return [];
  }

  /**
   * Resets all in-memory store states (for unit tests).
   */
  public static resetForTesting(): void {
    this.memoryActs.clear();
    this.memorySyncAudits.clear();
  }
}
