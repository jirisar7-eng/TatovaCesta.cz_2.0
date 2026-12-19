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

import { SubjectVerifiedInfoServicePart1 } from './verifiedInfoPart1';
import { roleAtLeast } from '../../config/rbac';

export class SubjectVerifiedInfoServicePart2 extends SubjectVerifiedInfoServicePart1 {
  /**
   * Review an information source proposal (APPROVE / REJECT).
   * STRICT SECURITY: Only MODERATOR, ADMIN, SUPER_ADMIN can review.
   * On APPROVE: Updates source status and applies field to SubjectVerifiedProfile.
   */
  public static async reviewSourceProposal(
    sourceId: string,
    reviewInput: ReviewSourceProposalInput,
    reviewer: User
  ): Promise<{ source: SubjectInformationSourceDto; profile?: SubjectVerifiedProfileDto }> {
    if (!reviewer) {
      const err: any = new Error('Neautorizovaný přístup k moderaci');
      err.statusCode = 401;
      throw err;
    }

    const role = (reviewer.role || '').toUpperCase();
    if (!roleAtLeast(role, 'MODERATOR')) {
      const err: any = new Error('Nemáte oprávnění moderovat ověřené informace subjektů');
      err.statusCode = 403;
      throw err;
    }

    if (!sourceId) {
      const err: any = new Error('ID zdroje je povinné');
      err.statusCode = 400;
      throw err;
    }

    // Load existing source upfront for Concurrency Guard & Four-Eyes Principle check
    let existingSource: any = null;
    if (isPrismaAvailable()) {
      try {
        existingSource = await prisma.subjectInformationSource.findUnique({
          where: { id: sourceId },
        });
      } catch (err) {
        console.warn('[VerifiedInfoService] Prisma findUnique error fallback:', err);
      }
    }
    if (!existingSource) {
      existingSource = dbStore.subjectInformationSources.find((s) => s.id === sourceId) || null;
    }

    if (!existingSource) {
      const err: any = new Error(`Zdroj s ID ${sourceId} nebyl nalezen`);
      err.statusCode = 404;
      throw err;
    }

    // CONCURRENCY GUARD: Only PENDING_REVIEW can be processed
    if (existingSource.status !== 'PENDING_REVIEW') {
      const err: any = new Error('Tento návrh byl již zpracován jiným moderátorem.');
      err.statusCode = 409;
      err.code = 'CONFLICT';
      throw err;
    }

    // IDOR / BOLA PROTECTION: If subjektId provided, verify source belongs to the same subject
    if (reviewInput.subjektId && existingSource.subjektId !== reviewInput.subjektId) {
      const err: any = new Error('Zdroj nepatří k zadanému subjektu.');
      err.statusCode = 403;
      err.code = 'FORBIDDEN';
      throw err;
    }

    // FOUR-EYES PRINCIPLE: Submitter cannot moderate their own proposal
    if (existingSource.createdById && reviewer.id && existingSource.createdById === reviewer.id) {
      const err: any = new Error('Nemůžete moderovat vlastní návrh.');
      err.statusCode = 403;
      err.code = 'FORBIDDEN';
      throw err;
    }

    const now = new Date();
    const nextCheckDate = new Date();
    nextCheckDate.setDate(nextCheckDate.getDate() + 180);

    if (reviewInput.decision === 'REJECT') {
      const reason = VerifiedInfoValidator.sanitizeText(reviewInput.rejectionReason, 500) || 'Zamítnuto moderátorem';

      if (isPrismaAvailable()) {
        try {
          const updateResult = await prisma.subjectInformationSource.updateMany({
            where: { id: sourceId, status: 'PENDING_REVIEW' },
            data: {
              status: 'REJECTED',
              reviewedById: reviewer.id,
              reviewedAt: now,
              rejectionReason: reason,
            },
          });

          if (updateResult.count === 0) {
            const err: any = new Error('Tento návrh byl již zpracován jiným moderátorem.');
            err.statusCode = 409;
            err.code = 'CONFLICT';
            throw err;
          }

          const updated = await prisma.subjectInformationSource.findUnique({
            where: { id: sourceId },
          });

          await AuditService.recordLog(
            'REJECT_SUBJECT_SOURCE',
            'SUBJEKT_VERIFIED_INFO',
            JSON.stringify({ sourceId, rejectionReason: reason }),
            reviewer
          );

          return { source: this.mapPrismaSourceToDto(updated!) };
        } catch (err: any) {
          if (err?.statusCode === 409) throw err;
          console.warn('[VerifiedInfoService] Prisma reject error fallback:', err);
        }
      }

      const memSource = dbStore.subjectInformationSources.find((s) => s.id === sourceId);
      if (!memSource) throw new Error(`Zdroj s ID ${sourceId} nebyl nalezen`);

      if (memSource.status !== 'PENDING_REVIEW') {
        const err: any = new Error('Tento návrh byl již zpracován jiným moderátorem.');
        err.statusCode = 409;
        err.code = 'CONFLICT';
        throw err;
      }

      memSource.status = 'REJECTED';
      memSource.reviewedById = reviewer.id;
      memSource.reviewedAt = now.toISOString();
      memSource.rejectionReason = reason;
      memSource.updatedAt = now.toISOString();

      await AuditService.recordLog(
        'REJECT_SUBJECT_SOURCE',
        'SUBJEKT_VERIFIED_INFO',
        JSON.stringify({ sourceId, rejectionReason: reason }),
        reviewer
      );

      return { source: memSource };
    }

    // Decision === 'APPROVE'
    if (isPrismaAvailable()) {
      try {
        const source = await prisma.subjectInformationSource.findUnique({
          where: { id: sourceId },
        });

        if (!source) throw new Error(`Zdroj s ID ${sourceId} nebyl nalezen`);
        if (source.status !== 'PENDING_REVIEW') {
          const err: any = new Error('Tento návrh byl již zpracován jiným moderátorem.');
          err.statusCode = 409;
          err.code = 'CONFLICT';
          throw err;
        }

        // Prepare profile update data based on fieldKey
        const profileUpdateData: any = {
          status: 'VERIFIED',
          lastCheckedAt: now,
          nextCheckAt: nextCheckDate,
          verifiedAt: now,
          verifiedById: reviewer.id,
        };

        if (source.fieldKey === 'openingHours') {
          profileUpdateData.openingHours = source.extractedValue;
        } else if (source.fieldKey === 'officialWebsite') {
          profileUpdateData.officialWebsite = source.extractedValue;
        } else if (source.fieldKey === 'officialPhone') {
          profileUpdateData.officialPhone = source.extractedValue;
        } else if (source.fieldKey === 'officialEmail') {
          profileUpdateData.officialEmail = source.extractedValue;
        } else if (source.fieldKey === 'accessibility') {
          profileUpdateData.accessibility = source.extractedValue;
        } else if (source.fieldKey === 'dataBoxId') {
          profileUpdateData.dataBoxId = source.extractedValue;
        } else if (source.fieldKey === 'submissionMethods') {
          profileUpdateData.submissionMethods = source.extractedValue;
        } else if (source.fieldKey === 'bookingUrl') {
          profileUpdateData.bookingUrl = source.extractedValue;
        } else if (source.fieldKey === 'appointmentRequired') {
          profileUpdateData.appointmentRequired = source.extractedValue === 'true' || source.extractedValue === '1';
        }

        // Update Source with atomic concurrency guard FIRST
        const updateResult = await prisma.subjectInformationSource.updateMany({
          where: { id: sourceId, status: 'PENDING_REVIEW' },
          data: {
            status: 'VERIFIED',
            reviewedById: reviewer.id,
            reviewedAt: now,
          },
        });

        if (updateResult.count === 0) {
          const err: any = new Error('Tento návrh byl již zpracován jiným moderátorem.');
          err.statusCode = 409;
          err.code = 'CONFLICT';
          throw err;
        }

        // Upsert Profile only after atomic status claim succeeded
        const profile = await prisma.subjectVerifiedProfile.upsert({
          where: { subjektId: source.subjektId },
          create: {
            subjektId: source.subjektId,
            ...profileUpdateData,
          },
          update: {
            ...profileUpdateData,
          },
        });

        // Link profileId to source
        await prisma.subjectInformationSource.update({
          where: { id: sourceId },
          data: { profileId: profile.id },
        });

        const updatedSource = await prisma.subjectInformationSource.findUnique({
          where: { id: sourceId },
        });

        await AuditService.recordLog(
          'APPROVE_SUBJECT_SOURCE',
          'SUBJEKT_VERIFIED_INFO',
          JSON.stringify({
            sourceId,
            subjektId: source.subjektId,
            fieldKey: source.fieldKey,
            profileId: profile.id,
          }),
          reviewer
        );

        return {
          source: this.mapPrismaSourceToDto(updatedSource!),
          profile: this.mapPrismaProfileToDto(profile),
        };
      } catch (err: any) {
        if (err?.statusCode === 409) throw err;
        console.warn('[VerifiedInfoService] Prisma approve error fallback:', err);
      }
    }

    // Memory Fallback
    const memSource = dbStore.subjectInformationSources.find((s) => s.id === sourceId);
    if (!memSource) throw new Error(`Zdroj s ID ${sourceId} nebyl nalezen`);

    if (memSource.status !== 'PENDING_REVIEW') {
      const err: any = new Error('Tento návrh byl již zpracován jiným moderátorem.');
      err.statusCode = 409;
      err.code = 'CONFLICT';
      throw err;
    }

    // Atomically claim state immediately to prevent race conditions
    memSource.status = 'VERIFIED';

    let memProfile = dbStore.subjectVerifiedProfiles.find((p) => p.subjektId === memSource.subjektId);

    if (!memProfile) {
      memProfile = {
        id: 'prof-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        subjektId: memSource.subjektId,
        appointmentRequired: false,
        status: 'VERIFIED',
        staleAfterDays: 180,
        lastCheckedAt: now.toISOString(),
        nextCheckAt: nextCheckDate.toISOString(),
        verifiedAt: now.toISOString(),
        verifiedById: reviewer.id,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      dbStore.subjectVerifiedProfiles.push(memProfile);
    } else {
      memProfile.status = 'VERIFIED';
      memProfile.lastCheckedAt = now.toISOString();
      memProfile.nextCheckAt = nextCheckDate.toISOString();
      memProfile.verifiedAt = now.toISOString();
      memProfile.verifiedById = reviewer.id;
      memProfile.updatedAt = now.toISOString();
    }

    if (memSource.fieldKey === 'openingHours') {
      memProfile.openingHours = this.parseOpeningHours(memSource.extractedValue);
      memProfile.openingHoursRaw = memSource.extractedValue;
    } else if (memSource.fieldKey === 'officialWebsite') {
      memProfile.officialWebsite = memSource.extractedValue;
    } else if (memSource.fieldKey === 'officialPhone') {
      memProfile.officialPhone = memSource.extractedValue;
    } else if (memSource.fieldKey === 'officialEmail') {
      memProfile.officialEmail = memSource.extractedValue;
    } else if (memSource.fieldKey === 'accessibility') {
      memProfile.accessibility = memSource.extractedValue;
    } else if (memSource.fieldKey === 'dataBoxId') {
      memProfile.dataBoxId = memSource.extractedValue;
    } else if (memSource.fieldKey === 'submissionMethods') {
      memProfile.submissionMethods = memSource.extractedValue;
    } else if (memSource.fieldKey === 'bookingUrl') {
      memProfile.bookingUrl = memSource.extractedValue;
    } else if (memSource.fieldKey === 'appointmentRequired') {
      memProfile.appointmentRequired = memSource.extractedValue === 'true' || memSource.extractedValue === '1';
    }

    memSource.status = 'VERIFIED';
    memSource.profileId = memProfile.id;
    memSource.reviewedById = reviewer.id;
    memSource.reviewedAt = now.toISOString();
    memSource.updatedAt = now.toISOString();

    await AuditService.recordLog(
      'APPROVE_SUBJECT_SOURCE',
      'SUBJEKT_VERIFIED_INFO',
      JSON.stringify({
        sourceId,
        subjektId: memSource.subjektId,
        fieldKey: memSource.fieldKey,
        profileId: memProfile.id,
      }),
      reviewer
    );

    return { source: memSource, profile: memProfile };
  }

}
