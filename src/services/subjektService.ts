// Fasáda po modularizaci (vlna P): implementace v subjekt/, veřejné API beze změny.
import { SubjektServicePart3 } from './subjekt/subjektPart3';
import { EntityType } from '@prisma/client';
import { Subjekt, Review } from '../types';
import { prisma, isPrismaAvailable, getPrismaClient, markPrismaUnavailable } from '../db/prisma';
import { AresApiClient, AresVerifyResult } from './ares';
import { dbStore } from './dbStore';

export class SubjektService extends SubjektServicePart3 {}

export const subjektService = new SubjektService();

/**
 * Standalone server-side function to verify a subject by IČO using official ARES REST API v3.
 */
export async function verifySubjectByIco(ico: string | number): Promise<AresVerifyResult> {
  return subjektService.verifySubjectByIco(ico);
}

/**
 * Transforms a raw database Subjekt model into a sanitized public DTO,
 * stripping internal moderator/audit fields (createdById, verifiedById, rejectionReason, etc.)
 */
export function toPublicSubjektDto(subjekt: any, isPrivileged: boolean = false): any {
  if (!subjekt) return null;

  if (isPrivileged) {
    return subjekt;
  }

  const {
    createdById,
    verifiedById,
    verifiedAt,
    rejectedById,
    rejectedAt,
    rejectionReason,
    informationSources,
    pendingSourcesCount,
    ...publicData
  } = subjekt;

  // Strip internal fields from workers
  if (publicData.pracovnici && Array.isArray(publicData.pracovnici)) {
    publicData.pracovnici = publicData.pracovnici.map((p: any) => {
      const { createdById: _pCreatedBy, ...publicWorker } = p;
      return publicWorker;
    });
  }

  // Strip internal user fields from reviews
  if (publicData.reviews && Array.isArray(publicData.reviews)) {
    publicData.reviews = publicData.reviews.map((r: any) => {
      const { userId: _rUserId, ...publicReview } = r;
      return publicReview;
    });
  }

  // Strip internal fields from verified profile
  if (publicData.verifiedProfile) {
    if (publicData.verifiedProfile.status === 'PENDING_REVIEW' || publicData.verifiedProfile.status === 'REJECTED') {
      publicData.verifiedProfile = null;
    } else {
      const {
        verifiedById: _vpVerifiedById,
        createdById: _vpCreatedById,
        reviewedById: _vpReviewedById,
        rejectionReason: _vpRejectionReason,
        informationSources: _vpInfoSources,
        ...publicProfile
      } = publicData.verifiedProfile;

      if (typeof publicProfile.openingHours === 'string') {
        try {
          publicProfile.openingHoursRaw = publicProfile.openingHours;
          publicProfile.openingHours = JSON.parse(publicProfile.openingHours);
        } catch {
          // keep as string
        }
      }

      publicData.verifiedProfile = publicProfile;
    }
  }

  return publicData;
}
