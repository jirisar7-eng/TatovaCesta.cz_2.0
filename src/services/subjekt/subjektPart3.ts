import { EntityType } from '@prisma/client';
import { Subjekt, Review } from '../../types';
import { prisma, isPrismaAvailable, getPrismaClient, markPrismaUnavailable } from '../../db/prisma';
import { AresApiClient, AresVerifyResult } from '../ares';
import { dbStore } from '../dbStore';

import { SubjektServicePart2 } from './subjektPart2';

export class SubjektServicePart3 extends SubjektServicePart2 {
  /**
   * Update review status (Approve / Reject) and recalculate rating
   */
  async updateReviewStatus(id: string, status: 'APPROVED' | 'REJECTED') {
    if (!isPrismaAvailable()) {
      const rev = dbStore.reviews.find(r => r.id === id);
      if (!rev) throw new Error('Recenze nenalezena');
      rev.status = status;

      // Update in subj.reviews as well if present
      const subj = dbStore.subjekty.find(s => s.id === rev.subjektId);
      if (subj && subj.reviews) {
        const subjRev = subj.reviews.find(r => r.id === id);
        if (subjRev) subjRev.status = status;
      }

      if (!rev.pracovnikId) {
        await this.recalculateRating(rev.subjektId);
      }
      return rev;
    }

    try {
      const rev = await prisma.review.findUnique({ where: { id } });
      if (!rev) throw new Error('Recenze nenalezena');

      const updated = await prisma.review.update({
        where: { id },
        data: { status },
      });

      if (!rev.pracovnikId) {
        await this.recalculateRating(rev.subjektId);
      }

      return updated;
    } catch (err: any) {
      if (err?.message?.includes('Recenze nenalezena')) throw err;
      const { markPrismaUnavailable } = await import('../../db/prisma');
      markPrismaUnavailable(err);
      return this.updateReviewStatus(id, status);
    }
  }

  /**
   * Delete review and recalculate rating
   */
  async deleteReview(id: string) {
    if (!isPrismaAvailable()) {
      const revIdx = dbStore.reviews.findIndex(r => r.id === id);
      if (revIdx === -1) return { success: false, error: 'Recenze nenalezena' };
      const [removed] = dbStore.reviews.splice(revIdx, 1);

      const subj = dbStore.subjekty.find(s => s.id === removed.subjektId);
      if (subj && subj.reviews) {
        subj.reviews = subj.reviews.filter(r => r.id !== id);
      }

      if (!removed.pracovnikId) {
        await this.recalculateRating(removed.subjektId);
      }
      return { success: true };
    }

    try {
      const rev = await prisma.review.findUnique({ where: { id } });
      if (!rev) return { success: false, error: 'Recenze nenalezena' };

      await prisma.review.delete({ where: { id } });
      if (!rev.pracovnikId) {
        await this.recalculateRating(rev.subjektId);
      }
      return { success: true };
    } catch (err: any) {
      const { markPrismaUnavailable } = await import('../../db/prisma');
      markPrismaUnavailable(err);
      return this.deleteReview(id);
    }
  }

  /**
   * Verifies an economic entity by IČO using official server-side ARES REST API v3.
   * Pure read-only verification: does not modify or create unapproved database records.
   */
  async verifySubjectByIco(ico: string | number): Promise<AresVerifyResult> {
    const aresClient = new AresApiClient();
    return await aresClient.fetchSubjectByIco(ico);
  }

  /**
   * Alias for verifySubjectByIco for backward compatibility.
   */
  async verifyIcoWithAres(ico: string | number): Promise<AresVerifyResult> {
    return this.verifySubjectByIco(ico);
  }

  /**
   * Recalculate average rating and review count for a Subjekt.
   * Only APPROVED general reviews (pracovnikId = null) are included.
   */
  async recalculateRating(subjektId: string) {
    if (!isPrismaAvailable()) {
      const subj = dbStore.subjekty.find(s => s.id === subjektId);
      if (subj) {
        const approvedReviews = dbStore.reviews.filter(
          r => r.subjektId === subjektId && r.status === 'APPROVED' && !r.pracovnikId
        );
        subj.reviewCount = approvedReviews.length;
        if (subj.reviewCount > 0) {
          const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
          subj.avgRating = Number((sum / approvedReviews.length).toFixed(1));
        } else {
          subj.avgRating = 0.0;
        }
      }
      return;
    }

    try {
      const reviews = await prisma.review.findMany({
        where: { subjektId, status: 'APPROVED', pracovnikId: null },
      });
      const reviewCount = reviews.length;
      let avgRating = 0.0;
      if (reviewCount > 0) {
        const sum = reviews.reduce((acc, curr) => acc + curr.rating, 0);
        avgRating = Number((sum / reviewCount).toFixed(1));
      }

      await prisma.subjekt.update({
        where: { id: subjektId },
        data: { avgRating, reviewCount },
      });
    } catch (err) {
      console.warn('Error recalculating rating in Prisma, falling back to dbStore:', err);
      const { markPrismaUnavailable } = await import('../../db/prisma');
      markPrismaUnavailable(err);
      return this.recalculateRating(subjektId);
    }
  }
}
