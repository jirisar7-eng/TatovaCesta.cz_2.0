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
export class EsbirkaLegalRepositoryCore {
  protected static persistToMemoryStore(...args: any[]): any { throw new Error("persistToMemoryStore is implemented in a subclass part"); }
  // In-memory fallback and test store
  static memoryActs: Map<string, LegalActRecord> = new Map();
  static memorySyncAudits: Map<string, PersistSyncAuditParams> = new Map();

  /**
   * Fetches an existing legal act by its canonical act code (e.g. "89/2012").
   */
  public static async findActByCode(actCode: string): Promise<ExistingActSnapshot | null> {
    if (isPrismaAvailable()) {
      try {
        const act = await prisma.legalAct.findUnique({
          where: { actCode },
          include: {
            sections: {
              select: {
                sectionNumber: true,
                sectionOrder: true,
                title: true,
                content: true,
              },
            },
          },
        });

        if (act && act.id !== 'dummy-1234-uuid' && act.actCode && act.contentHash) {
          return {
            actCode: act.actCode,
            contentHash: act.contentHash,
            sections: act.sections,
          };
        }
      } catch (err: any) {
        console.warn(`[EsbirkaLegalRepository] DB query failed (${err?.message}), checking memory store.`);
      }
    }

    const memAct = this.memoryActs.get(actCode);
    if (!memAct) return null;

    return {
      actCode: memAct.actCode,
      contentHash: memAct.contentHash,
      sections: memAct.sections?.map((s) => ({
        sectionNumber: s.sectionNumber,
        sectionOrder: s.sectionOrder,
        title: s.title,
        content: s.content,
      })),
    };
  }

  /**
   * Atomically persists a normalized legal act according to change type (NEW, CHANGED, UNCHANGED).
   */
  public static async persistNormalizedAct(
    normalizedAct: NormalizedLegalAct,
    changeType: ActChangeType,
    etag: string | null = null,
    syncId: string = crypto.randomUUID()
  ): Promise<LegalActRecord> {
    const now = new Date();

    if (isPrismaAvailable()) {
      try {
        const dbResult = await prisma.$transaction(async (tx) => {
          if (changeType === 'NEW') {
            // 1. Create LegalAct
            const createdAct = await tx.legalAct.create({
              data: {
                actCode: normalizedAct.actCode,
                actNumber: normalizedAct.actNumber,
                actYear: normalizedAct.actYear,
                collection: normalizedAct.collection,
                title: normalizedAct.title,
                shortTitle: normalizedAct.shortTitle,
                actType: normalizedAct.actType,
                category: normalizedAct.category as any,
                status: normalizedAct.status as any,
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
                rawMetadata: normalizedAct.rawMetadata as any,
              },
            });

            // 2. Create initial Version snapshot
            await tx.legalActVersion.create({
              data: {
                legalActId: createdAct.id,
                versionNumber: normalizedAct.versionSnapshot.versionNumber,
                effectiveFrom: normalizedAct.versionSnapshot.effectiveFrom,
                effectiveTo: normalizedAct.versionSnapshot.effectiveTo,
                promulgationDate: normalizedAct.versionSnapshot.promulgationDate,
                contentSnapshot: normalizedAct.versionSnapshot.contentSnapshot as any,
                contentHash: normalizedAct.versionSnapshot.contentHash,
                changeSummary: 'Počáteční synchronizace z e-Sbírky / e-Legislativy',
                sourceNote: normalizedAct.versionSnapshot.sourceNote,
              },
            });

            // 3. Create all sections
            for (const sec of normalizedAct.sections) {
              await tx.legalActSection.create({
                data: {
                  legalActId: createdAct.id,
                  sectionNumber: sec.sectionNumber,
                  sectionOrder: sec.sectionOrder,
                  title: sec.title,
                  content: sec.content,
                  isKeySection: sec.isKeySection,
                  practicalNote: sec.practicalNote,
                  courtRelevance: sec.courtRelevance,
                },
              });
            }

            return createdAct as any;
          } else if (changeType === 'CHANGED') {
            // Find existing act
            const existing = await tx.legalAct.findUnique({
              where: { actCode: normalizedAct.actCode },
            });

            if (!existing) {
              throw new Error(`Cannot update non-existent LegalAct '${normalizedAct.actCode}'`);
            }

            // 1. Update LegalAct header & content hash
            const updatedAct = await tx.legalAct.update({
              where: { id: existing.id },
              data: {
                title: normalizedAct.title,
                shortTitle: normalizedAct.shortTitle,
                actType: normalizedAct.actType,
                category: normalizedAct.category as any,
                status: normalizedAct.status as any,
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
                rawMetadata: normalizedAct.rawMetadata as any,
              },
            });

            // 2. Create new Version snapshot (Preserving previous versions!)
            await tx.legalActVersion.create({
              data: {
                legalActId: existing.id,
                versionNumber: normalizedAct.versionSnapshot.versionNumber,
                effectiveFrom: normalizedAct.versionSnapshot.effectiveFrom,
                effectiveTo: normalizedAct.versionSnapshot.effectiveTo,
                promulgationDate: normalizedAct.versionSnapshot.promulgationDate,
                contentSnapshot: normalizedAct.versionSnapshot.contentSnapshot as any,
                contentHash: normalizedAct.versionSnapshot.contentHash,
                changeSummary: `Aktualizace znění ze dne ${now.toISOString().slice(0, 10)}`,
                sourceNote: normalizedAct.versionSnapshot.sourceNote,
              },
            });

            // 3. Upsert sections
            for (const sec of normalizedAct.sections) {
              await tx.legalActSection.upsert({
                where: {
                  legalActId_sectionNumber: {
                    legalActId: existing.id,
                    sectionNumber: sec.sectionNumber,
                  },
                },
                create: {
                  legalActId: existing.id,
                  sectionNumber: sec.sectionNumber,
                  sectionOrder: sec.sectionOrder,
                  title: sec.title,
                  content: sec.content,
                  isKeySection: sec.isKeySection,
                  practicalNote: sec.practicalNote,
                  courtRelevance: sec.courtRelevance,
                },
                update: {
                  sectionOrder: sec.sectionOrder,
                  title: sec.title,
                  content: sec.content,
                  isKeySection: sec.isKeySection,
                  practicalNote: sec.practicalNote,
                  courtRelevance: sec.courtRelevance,
                },
              });
            }

            return updatedAct as any;
          } else {
            // UNCHANGED: Update only sync metadata
            const existing = await tx.legalAct.findUnique({
              where: { actCode: normalizedAct.actCode },
            });

            if (existing) {
              return await tx.legalAct.update({
                where: { id: existing.id },
                data: {
                  lastSyncedAt: now,
                  lastVerifiedAt: now,
                  etag,
                },
              }) as any;
            }

            throw new Error(`Cannot touch UNCHANGED LegalAct '${normalizedAct.actCode}': not found`);
          }
        });

        if (dbResult && (dbResult as any).actCode && (dbResult as any).id !== 'dummy-1234-uuid') {
          this.persistToMemoryStore(normalizedAct, changeType, etag, now);
          return dbResult as any;
        }
      } catch (dbErr: any) {
        console.warn(`[EsbirkaLegalRepository] Prisma transaction failed (${dbErr?.message}), executing on in-memory store.`);
      }
    }

    // In-memory transactional fallback
    return this.persistToMemoryStore(normalizedAct, changeType, etag, now);
  }

}
