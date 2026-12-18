import { prisma, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { AuditService } from '../auditService';
import { VerifiedInfoValidator } from '../verifiedInfoValidator';
import {
  CreateSourceProposalInput,
  ReviewSourceProposalInput,
  SubjectInformationSourceDto,
  SubjectVerificationStatus,
  SubjectVerifiedProfileDto,
  UpdateVerifiedProfileInput,
  WeeklyOpeningHours,
} from '../../types/verifiedSubjectInfo';
import { User } from '../../types';

export class SubjectVerifiedInfoServiceCore {
  /**
   * Helper to serialize WeeklyOpeningHours to string safely.
   */
  protected static serializeOpeningHours(hours?: WeeklyOpeningHours | null): string | null {
    if (!hours) return null;
    return JSON.stringify(hours);
  }

  /**
   * Helper to parse raw opening hours into WeeklyOpeningHours.
   */
  protected static parseOpeningHours(raw?: string | null): WeeklyOpeningHours | null {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const res = VerifiedInfoValidator.validateWeeklyOpeningHours(parsed);
      return res.valid && res.normalized ? res.normalized : null;
    } catch {
      return null;
    }
  }

  /**
   * Map Prisma profile record to DTO.
   */
  protected static mapPrismaProfileToDto(p: any): SubjectVerifiedProfileDto {
    return {
      id: p.id,
      subjektId: p.subjektId,
      officialWebsite: p.officialWebsite || null,
      officialPhone: p.officialPhone || null,
      officialEmail: p.officialEmail || null,
      openingHours: this.parseOpeningHours(p.openingHours),
      openingHoursRaw: p.openingHours || null,
      appointmentRequired: Boolean(p.appointmentRequired),
      bookingUrl: p.bookingUrl || null,
      accessibility: p.accessibility || null,
      dataBoxId: p.dataBoxId || null,
      submissionMethods: p.submissionMethods || null,
      status: p.status as SubjectVerificationStatus,
      staleAfterDays: p.staleAfterDays || 180,
      lastCheckedAt: p.lastCheckedAt ? p.lastCheckedAt.toISOString() : null,
      nextCheckAt: p.nextCheckAt ? p.nextCheckAt.toISOString() : null,
      verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
      verifiedById: p.verifiedById || null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    };
  }

  /**
   * Map Prisma source record to DTO.
   */
  protected static mapPrismaSourceToDto(s: any): SubjectInformationSourceDto {
    return {
      id: s.id,
      profileId: s.profileId || null,
      subjektId: s.subjektId,
      sourceLevel: s.sourceLevel,
      sourceUrl: s.sourceUrl,
      fieldKey: s.fieldKey,
      extractedValue: s.extractedValue,
      evidenceSnippet: s.evidenceSnippet || null,
      extractionMethod: s.extractionMethod,
      confidence: s.confidence != null ? s.confidence : null,
      status: s.status as SubjectVerificationStatus,
      createdById: s.createdById || null,
      reviewedById: s.reviewedById || null,
      reviewedAt: s.reviewedAt ? s.reviewedAt.toISOString() : null,
      rejectionReason: s.rejectionReason || null,
      fetchedAt: s.fetchedAt ? s.fetchedAt.toISOString() : s.createdAt.toISOString(),
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    };
  }

  /**
   * Get verified profile for a Subject.
   */
  public static async getVerifiedProfile(subjektId: string): Promise<SubjectVerifiedProfileDto | null> {
    if (!subjektId) return null;

    if (isPrismaAvailable()) {
      try {
        const p = await prisma.subjectVerifiedProfile.findUnique({
          where: { subjektId },
        });
        if (p) return this.mapPrismaProfileToDto(p);
      } catch (err) {
        console.warn('[VerifiedInfoService] Fallback getVerifiedProfile to dbStore:', err);
      }
    }

    const memProfile = dbStore.subjectVerifiedProfiles.find((p) => p.subjektId === subjektId);
    return memProfile || null;
  }

  /**
   * Get information sources for a Subject.
   */
  public static async getInformationSources(
    subjektId: string,
    filterStatus?: SubjectVerificationStatus
  ): Promise<SubjectInformationSourceDto[]> {
    if (!subjektId) return [];

    if (isPrismaAvailable()) {
      try {
        const where: any = { subjektId };
        if (filterStatus) where.status = filterStatus;

        const sources = await prisma.subjectInformationSource.findMany({
          where,
          orderBy: { createdAt: 'desc' },
        });
        return sources.map((s: any) => this.mapPrismaSourceToDto(s));
      } catch (err) {
        console.warn('[VerifiedInfoService] Fallback getInformationSources to dbStore:', err);
      }
    }

    return dbStore.subjectInformationSources.filter((s) => {
      if (s.subjektId !== subjektId) return false;
      if (filterStatus && s.status !== filterStatus) return false;
      return true;
    });
  }

}
