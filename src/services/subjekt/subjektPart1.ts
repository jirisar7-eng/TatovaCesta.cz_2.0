import { EntityType } from '@prisma/client';
import { Subjekt, Review } from '../../types';
import { prisma, isPrismaAvailable, getPrismaClient, markPrismaUnavailable } from '../../db/prisma';
import { AresApiClient, AresVerifyResult } from '../ares';
import { dbStore } from '../dbStore';

import { SubjektServiceCore } from './subjektCore';

export class SubjektServicePart1 extends SubjektServiceCore {
  /**
   * Add worker (pracovnik) to subjekt
   */
  async addPracovnik(data: {
    subjektId: string;
    jmeno: string;
    pozice?: string;
    telefon?: string;
    email?: string;
    kancelar?: string;
    status?: string;
    createdById?: string;
  }) {
    if (!isPrismaAvailable()) {
      const newPrac: any = {
        id: `prac-local-${Date.now()}`,
        subjektId: data.subjektId,
        jmeno: data.jmeno,
        pozice: data.pozice || null,
        telefon: data.telefon || null,
        email: data.email || null,
        kancelar: data.kancelar || null,
        status: data.status || 'APPROVED',
        createdById: data.createdById || null,
        createdAt: new Date(),
        reviews: [],
      };
      const subj = dbStore.subjekty.find(s => s.id === data.subjektId);
      if (subj) {
        if (!subj.pracovnici) subj.pracovnici = [];
        subj.pracovnici.push(newPrac);
      }
      return newPrac;
    }

    const created = await prisma.pracovnik.create({
      data: {
        subjektId: data.subjektId,
        jmeno: data.jmeno,
        pozice: data.pozice || null,
        telefon: data.telefon || null,
        email: data.email || null,
        kancelar: data.kancelar || null,
        status: data.status || 'APPROVED',
        createdById: data.createdById || null,
      },
    });
    return created;
  }

  /**
   * Get all pending workers for moderation
   */
  async getPendingPracovnici() {
    if (!isPrismaAvailable()) {
      const list: any[] = [];
      dbStore.subjekty.forEach(subj => {
        if (subj.pracovnici) {
          subj.pracovnici.forEach(p => {
            if (p.status === 'PENDING') {
              list.push({
                ...p,
                subjekt: subj,
                subjektName: subj.name,
              });
            }
          });
        }
      });
      return list;
    }

    const list = await prisma.pracovnik.findMany({
      where: { status: 'PENDING' },
      include: { subjekt: true },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((p) => ({
      ...p,
      subjektName: p.subjekt?.name,
    }));
  }

  /**
   * Get all workers for moderation/administration
   */
  async getAllPracovnici() {
    if (!isPrismaAvailable()) {
      const list: any[] = [];
      dbStore.subjekty.forEach(subj => {
        if (subj.pracovnici) {
          subj.pracovnici.forEach(p => {
            list.push({
              ...p,
              subjekt: subj,
              subjektName: subj.name,
            });
          });
        }
      });
      return list;
    }

    const list = await prisma.pracovnik.findMany({
      include: { subjekt: true },
      orderBy: { createdAt: 'desc' },
    });
    return list.map((p) => ({
      ...p,
      subjektName: p.subjekt?.name,
    }));
  }

  /**
   * Update worker status (APPROVED / REJECTED)
   */
  async updatePracovnikStatus(id: string, status: 'APPROVED' | 'REJECTED') {
    if (!isPrismaAvailable()) {
      let found: any = null;
      dbStore.subjekty.forEach(subj => {
        if (subj.pracovnici) {
          const p = subj.pracovnici.find((x: any) => x.id === id);
          if (p) {
            p.status = status;
            found = p;
          }
        }
      });
      return found || { id, status };
    }

    const updated = await prisma.pracovnik.update({
      where: { id },
      data: { status },
    });
    return updated;
  }

  /**
   * Delete worker
   */
  async deletePracovnik(id: string) {
    if (!isPrismaAvailable()) {
      dbStore.subjekty.forEach(subj => {
        if (subj.pracovnici) {
          subj.pracovnici = subj.pracovnici.filter((x: any) => x.id !== id);
        }
      });
      return { success: true };
    }

    await prisma.pracovnik.delete({ where: { id } });
    return { success: true };
  }

  /**
   * Create new Subjekt (Admin or user suggestion)
   */
  async createSubjekt(data: {
    type: EntityType | string;
    name: string;
    titleBefore?: string;
    position?: string;
    institution?: string;
    city: string;
    region: string;
    address?: string;
    email?: string;
    phone?: string;
    website?: string;
    isVerified?: boolean;
    lat?: number;
    lng?: number;
    status?: string;
    createdById?: string;
  }) {
    if (!isPrismaAvailable()) {
      const newId = `subj-local-${Date.now()}`;
      const newSubj: Subjekt = {
        id: newId,
        type: data.type as any,
        name: data.name,
        titleBefore: data.titleBefore || null,
        position: data.position || null,
        institution: data.institution || null,
        city: data.city,
        region: data.region,
        address: data.address || null,
        email: data.email || null,
        phone: data.phone || null,
        website: data.website || null,
        lat: typeof data.lat === 'number' ? data.lat : null,
        lng: typeof data.lng === 'number' ? data.lng : null,
        isVerified: data.isVerified ?? true,
        status: data.status ? (data.status as any) : (data.isVerified === false ? 'PENDING_VERIFICATION' : 'VERIFIED'),
        createdById: data.createdById || null,
        createdAt: new Date(),
        avgRating: 0.0,
        reviewCount: 0,
        pracovnici: [],
        reviews: [],
      };
      dbStore.subjekty.push(newSubj);
      return newSubj;
    }

    const created = await prisma.subjekt.create({
      data: {
        type: data.type as EntityType,
        name: data.name,
        titleBefore: data.titleBefore || null,
        position: data.position || null,
        institution: data.institution || null,
        city: data.city,
        region: data.region,
        address: data.address || null,
        email: data.email || null,
        phone: data.phone || null,
        website: data.website || null,
        lat: typeof data.lat === 'number' ? data.lat : null,
        lng: typeof data.lng === 'number' ? data.lng : null,
        isVerified: data.isVerified ?? true,
        status: data.status ? (data.status as any) : (data.isVerified === false ? 'PENDING_VERIFICATION' : 'VERIFIED'),
        createdById: data.createdById || null,
      },
    });
    return created;
  }

}
