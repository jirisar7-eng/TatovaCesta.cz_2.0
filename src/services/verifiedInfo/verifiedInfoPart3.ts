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

import { SubjectVerifiedInfoServicePart2 } from './verifiedInfoPart2';
import { roleAtLeast } from '../../config/rbac';

export class SubjectVerifiedInfoServicePart3 extends SubjectVerifiedInfoServicePart2 {
  /**
   * Direct update of Verified Profile by Admin.
   * STRICT SECURITY: Only ADMIN, SUPER_ADMIN can execute.
   */
  public static async updateVerifiedProfileDirect(
    subjektId: string,
    updateData: UpdateVerifiedProfileInput,
    adminUser: User
  ): Promise<SubjectVerifiedProfileDto> {
    if (!adminUser) {
      throw new Error('Neautorizovaný přístup');
    }

    const role = (adminUser.role || '').toUpperCase();
    if (!roleAtLeast(role, 'ADMIN')) {
      throw new Error('Nemáte oprávnění k přímé úpravě ověřeného profilu');
    }

    if (!subjektId) {
      throw new Error('ID subjektu je povinné');
    }

    let openingHoursStr: string | null = null;
    if (updateData.openingHours) {
      const hoursRes = VerifiedInfoValidator.validateWeeklyOpeningHours(updateData.openingHours);
      if (!hoursRes.valid || !hoursRes.normalized) {
        throw new Error(hoursRes.error || 'Nevalidní formát úředních hodin');
      }
      openingHoursStr = JSON.stringify(hoursRes.normalized);
    }

    const now = new Date();
    const staleDays = updateData.staleAfterDays || 180;
    const nextCheckDate = new Date();
    nextCheckDate.setDate(nextCheckDate.getDate() + staleDays);

    const profileData: any = {
      status: 'VERIFIED',
      staleAfterDays: staleDays,
      lastCheckedAt: now,
      nextCheckAt: nextCheckDate,
      verifiedAt: now,
      verifiedById: adminUser.id,
    };

    if (updateData.officialWebsite !== undefined) {
      if (updateData.officialWebsite) {
        const urlRes = VerifiedInfoValidator.validateSourceUrl(updateData.officialWebsite);
        if (!urlRes.valid) throw new Error(urlRes.error);
        profileData.officialWebsite = urlRes.normalizedUrl;
      } else {
        profileData.officialWebsite = null;
      }
    }

    if (updateData.officialPhone !== undefined) {
      profileData.officialPhone = updateData.officialPhone
        ? VerifiedInfoValidator.sanitizeText(updateData.officialPhone, 50)
        : null;
    }

    if (updateData.officialEmail !== undefined) {
      profileData.officialEmail = updateData.officialEmail
        ? VerifiedInfoValidator.sanitizeText(updateData.officialEmail, 150)
        : null;
    }

    if (openingHoursStr !== null) {
      profileData.openingHours = openingHoursStr;
    }

    if (updateData.appointmentRequired !== undefined) {
      profileData.appointmentRequired = Boolean(updateData.appointmentRequired);
    }

    if (updateData.bookingUrl !== undefined) {
      if (updateData.bookingUrl) {
        const urlRes = VerifiedInfoValidator.validateSourceUrl(updateData.bookingUrl);
        if (!urlRes.valid) throw new Error(urlRes.error);
        profileData.bookingUrl = urlRes.normalizedUrl;
      } else {
        profileData.bookingUrl = null;
      }
    }

    if (updateData.accessibility !== undefined) {
      profileData.accessibility = updateData.accessibility
        ? VerifiedInfoValidator.sanitizeText(updateData.accessibility, 200)
        : null;
    }

    if (updateData.dataBoxId !== undefined) {
      profileData.dataBoxId = updateData.dataBoxId
        ? VerifiedInfoValidator.sanitizeText(updateData.dataBoxId, 30)
        : null;
    }

    if (updateData.submissionMethods !== undefined) {
      profileData.submissionMethods = updateData.submissionMethods
        ? VerifiedInfoValidator.sanitizeText(updateData.submissionMethods, 1000)
        : null;
    }

    if (isPrismaAvailable()) {
      try {
        const updated = await prisma.subjectVerifiedProfile.upsert({
          where: { subjektId },
          create: {
            subjektId,
            ...profileData,
          },
          update: {
            ...profileData,
          },
        });

        await AuditService.recordLog(
          'DIRECT_UPDATE_VERIFIED_PROFILE',
          'SUBJEKT_VERIFIED_INFO',
          JSON.stringify({ subjektId, updatedFields: Object.keys(profileData) }),
          adminUser
        );

        return this.mapPrismaProfileToDto(updated);
      } catch (err) {
        console.warn('[VerifiedInfoService] Prisma update profile fallback:', err);
      }
    }

    let memProfile = dbStore.subjectVerifiedProfiles.find((p) => p.subjektId === subjektId);
    if (!memProfile) {
      memProfile = {
        id: 'prof-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        subjektId,
        appointmentRequired: false,
        status: 'VERIFIED',
        staleAfterDays: staleDays,
        lastCheckedAt: now.toISOString(),
        nextCheckAt: nextCheckDate.toISOString(),
        verifiedAt: now.toISOString(),
        verifiedById: adminUser.id,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      dbStore.subjectVerifiedProfiles.push(memProfile);
    }

    Object.assign(memProfile, {
      ...profileData,
      lastCheckedAt: now.toISOString(),
      nextCheckAt: nextCheckDate.toISOString(),
      verifiedAt: now.toISOString(),
      verifiedById: adminUser.id,
      updatedAt: now.toISOString(),
      openingHours: openingHoursStr ? this.parseOpeningHours(openingHoursStr) : memProfile.openingHours,
      openingHoursRaw: openingHoursStr || memProfile.openingHoursRaw,
    });

    await AuditService.recordLog(
      'DIRECT_UPDATE_VERIFIED_PROFILE',
      'SUBJEKT_VERIFIED_INFO',
      JSON.stringify({ subjektId, updatedFields: Object.keys(profileData) }),
      adminUser
    );

    return memProfile;
  }

  /**
   * Check for stale profiles and update status if past expiration.
   */
  public static async checkStaleProfiles(): Promise<{ staleCount: number; updatedIds: string[] }> {
    const now = new Date();
    const updatedIds: string[] = [];

    if (isPrismaAvailable()) {
      try {
        const staleProfiles = await prisma.subjectVerifiedProfile.findMany({
          where: {
            status: 'VERIFIED',
            nextCheckAt: { lt: now },
          },
          select: { id: true },
        });

        if (staleProfiles.length > 0) {
          const ids = staleProfiles.map((p) => p.id);
          await prisma.subjectVerifiedProfile.updateMany({
            where: { id: { in: ids } },
            data: { status: 'STALE' },
          });
          return { staleCount: ids.length, updatedIds: ids };
        }
        return { staleCount: 0, updatedIds: [] };
      } catch (err) {
        console.warn('[VerifiedInfoService] Prisma checkStaleProfiles fallback:', err);
      }
    }

    for (const p of dbStore.subjectVerifiedProfiles) {
      if (p.status === 'VERIFIED' && p.nextCheckAt && new Date(p.nextCheckAt) < now) {
        p.status = 'STALE';
        p.updatedAt = now.toISOString();
        updatedIds.push(p.id);
      }
    }

    return { staleCount: updatedIds.length, updatedIds };
  }
}
