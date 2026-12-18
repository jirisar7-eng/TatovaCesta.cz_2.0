import { EntityType } from '@prisma/client';
import { Subjekt, Review } from '../../types';
import { prisma, isPrismaAvailable, getPrismaClient, markPrismaUnavailable } from '../../db/prisma';
import { AresApiClient, AresVerifyResult } from '../ares';
import { dbStore } from '../dbStore';

import { SubjektServicePart1 } from './subjektPart1';

export class SubjektServicePart2 extends SubjektServicePart1 {
  /**
   * Update Subjekt (Strict whitelist to prevent Mass Assignment)
   */
  async updateSubjekt(id: string, data: any) {
    const allowedFields = {
      type: data.type ? (data.type as EntityType) : undefined,
      name: data.name !== undefined ? data.name : undefined,
      titleBefore: data.titleBefore !== undefined ? data.titleBefore : undefined,
      position: data.position !== undefined ? data.position : undefined,
      institution: data.institution !== undefined ? data.institution : undefined,
      city: data.city !== undefined ? data.city : undefined,
      region: data.region !== undefined ? data.region : undefined,
      address: data.address !== undefined ? data.address : undefined,
      email: data.email !== undefined ? data.email : undefined,
      phone: data.phone !== undefined ? data.phone : undefined,
      website: data.website !== undefined ? data.website : undefined,
      lat: data.lat !== undefined ? (typeof data.lat === 'number' && !isNaN(data.lat) ? data.lat : null) : undefined,
      lng: data.lng !== undefined ? (typeof data.lng === 'number' && !isNaN(data.lng) ? data.lng : null) : undefined,
      isVerified: data.isVerified !== undefined ? Boolean(data.isVerified) : undefined,
      status: data.status !== undefined ? (data.status as any) : undefined,
      verifiedById: data.verifiedById !== undefined ? data.verifiedById : undefined,
      verifiedAt: data.verifiedAt !== undefined ? data.verifiedAt : undefined,
      rejectedById: data.rejectedById !== undefined ? data.rejectedById : undefined,
      rejectedAt: data.rejectedAt !== undefined ? data.rejectedAt : undefined,
      rejectionReason: data.rejectionReason !== undefined ? data.rejectionReason : undefined,
    };

    if (!isPrismaAvailable()) {
      const idx = dbStore.subjekty.findIndex(item => item.id === id);
      if (idx !== -1) {
        const current = dbStore.subjekty[idx];
        const cleanedUpdate: any = {};
        for (const [key, val] of Object.entries(allowedFields)) {
          if (val !== undefined) cleanedUpdate[key] = val;
        }
        dbStore.subjekty[idx] = {
          ...current,
          ...cleanedUpdate,
          // Guard against overwriting critical system fields
          id: current.id,
          avgRating: current.avgRating,
          reviewCount: current.reviewCount,
          createdAt: current.createdAt,
          createdById: current.createdById,
        };
        return dbStore.subjekty[idx];
      }
      throw new Error('Subjekt nenalezen');
    }

    const updated = await prisma.subjekt.update({
      where: { id },
      data: allowedFields,
    });
    return updated;
  }

  /**
   * Delete Subjekt
   */
  async deleteSubjekt(id: string) {
    if (!isPrismaAvailable()) {
      dbStore.subjekty = dbStore.subjekty.filter(item => item.id !== id);
      return true;
    }

    await prisma.subjekt.delete({ where: { id } });
    return true;
  }

  /**
   * Add Review for a Subjekt or a specific Pracovnik
   * P0: Status is strictly enforced server-side as 'PENDING'.
   * P1: Duplicate submission check (1 review per authenticated user per subject/worker).
   */
  async addReview(data: {
    subjektId: string;
    pracovnikId?: string;
    userId?: string;
    rating: number;
    supportSharedCare?: number;
    professionalism?: number;
    speedAndDeadlines?: number;
    objektivita?: number;
    komunikace?: number;
    rychlost?: number;
    comment: string;
    isAnonymous?: boolean;
    status?: 'PENDING' | 'APPROVED';
  }) {
    // Rating range check: 1 to 5
    const cleanRating = Math.max(1, Math.min(5, Math.round(Number(data.rating))));
    const cleanComment = (data.comment || '').trim();

    // P0: Always enforce 'PENDING' for newly submitted reviews
    const reviewStatus = 'PENDING';

    if (!isPrismaAvailable()) {
      // Check duplicate review if user is authenticated
      if (data.userId) {
        const existing = dbStore.reviews.find(r => 
          r.userId === data.userId &&
          r.subjektId === data.subjektId &&
          (data.pracovnikId ? r.pracovnikId === data.pracovnikId : !r.pracovnikId)
        );
        if (existing) {
          throw new Error('DUPLICATE_REVIEW: Pro tento záznam jste již vložil(a) hodnocení.');
        }
      }

      const newRev: Review = {
        id: `rev-local-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        subjektId: data.subjektId,
        pracovnikId: data.pracovnikId || null,
        userId: data.userId || null,
        rating: cleanRating,
        supportSharedCare: Number(data.supportSharedCare || cleanRating),
        professionalism: Number(data.professionalism || cleanRating),
        speedAndDeadlines: Number(data.speedAndDeadlines || cleanRating),
        objektivita: data.objektivita ? Number(data.objektivita) : null,
        komunikace: data.komunikace ? Number(data.komunikace) : null,
        rychlost: data.rychlost ? Number(data.rychlost) : null,
        status: reviewStatus,
        comment: cleanComment,
        isAnonymous: data.isAnonymous ?? true,
        createdAt: new Date(),
      };
      dbStore.reviews.push(newRev);

      const subj = dbStore.subjekty.find(s => s.id === data.subjektId);
      if (subj) {
        if (!subj.reviews) subj.reviews = [];
        subj.reviews.push(newRev);
        // Note: review is PENDING, so it won't affect avgRating until approved
        await this.recalculateRating(data.subjektId);
      }
      return newRev;
    }

    try {
      if (data.userId) {
        const existing = await prisma.review.findFirst({
          where: {
            userId: data.userId,
            subjektId: data.subjektId,
            pracovnikId: data.pracovnikId || null,
          },
        });
        if (existing) {
          throw new Error('DUPLICATE_REVIEW: Pro tento záznam jste již vložil(a) hodnocení.');
        }
      }

      const created = await prisma.review.create({
        data: {
          subjektId: data.subjektId,
          pracovnikId: data.pracovnikId || null,
          userId: data.userId || null,
          rating: cleanRating,
          supportSharedCare: Number(data.supportSharedCare || cleanRating),
          professionalism: Number(data.professionalism || cleanRating),
          speedAndDeadlines: Number(data.speedAndDeadlines || cleanRating),
          objektivita: data.objektivita ? Number(data.objektivita) : null,
          komunikace: data.komunikace ? Number(data.komunikace) : null,
          rychlost: data.rychlost ? Number(data.rychlost) : null,
          status: reviewStatus,
          comment: cleanComment,
          isAnonymous: data.isAnonymous ?? true,
        },
      });

      // Rating recalculation (only counts APPROVED reviews)
      if (!data.pracovnikId) {
        await this.recalculateRating(data.subjektId);
      }

      return created;
    } catch (err: any) {
      if (err?.message?.includes('DUPLICATE_REVIEW')) {
        throw err;
      }
      const { markPrismaUnavailable } = await import('../../db/prisma');
      markPrismaUnavailable(err);
      return this.addReview(data);
    }
  }

  /**
   * Get pending reviews for moderation
   */
  async getPendingReviews() {
    if (!isPrismaAvailable()) {
      return dbStore.reviews
        .filter(r => r.status === 'PENDING')
        .map(r => {
          const subj = dbStore.subjekty.find(s => s.id === r.subjektId);
          return {
            ...r,
            subjektName: subj?.name || 'Neznámý subjekt',
          };
        });
    }

    try {
      const reviews = await prisma.review.findMany({
        where: { status: 'PENDING' },
        include: {
          subjekt: true,
          pracovnik: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      return reviews.map(r => ({
        ...r,
        subjektName: r.subjekt?.name,
        pracovnikName: r.pracovnik?.jmeno,
      }));
    } catch (err) {
      const { markPrismaUnavailable } = await import('../../db/prisma');
      markPrismaUnavailable(err);
      return this.getPendingReviews();
    }
  }

}
