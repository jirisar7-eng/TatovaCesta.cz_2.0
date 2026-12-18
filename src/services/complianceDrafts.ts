import { prisma, isPrismaAvailable } from '../db/prisma';
import { dbStore } from './dbStore';
import { ComplianceDoc, LegalDocument, LegalDocumentVersion, UserConsent, ConsentRecord, User, LegalDocStatus } from '../types';
import { legalDrafts20Content, legalDrafts20Meta, LEGAL_PACK_2_0_WARNING } from '../data/legalDrafts20';

export function safeIsoString(val: any): string {
  if (!val) return new Date().toISOString();
  if (typeof val.toISOString === 'function') {
    return val.toISOString();
  }
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  } catch (err) {
    // ignore
  }
  return new Date().toISOString();
}

import { preflightPublicationImpl, publishVersionImpl, deactivateVersionImpl } from './compliancePublish';

import { ComplianceService } from './complianceService';

export async function prepareDraftForPublicationImpl(keyOrAlias: string): Promise<string> {
  await ComplianceService.ensureLegalPack20Drafts();
  const key = ComplianceService.resolveKey(keyOrAlias);
  const draftContent = legalDrafts20Content[key] || '';
  
  let candidateId = null;
  let connectionError = false;

  if (isPrismaAvailable()) {
    try {
      const doc = await prisma.legalDocument.findUnique({ where: { key }, include: { versions: true } });
      if (doc) {
        let candidate = doc.versions.find(v => v.version === '2.0.0');
        if (!candidate) {
          candidate = await prisma.legalDocumentVersion.create({
            data: {
              documentId: doc.id,
              version: '2.0.0',
              content: draftContent,
              status: 'DRAFT',
              author: 'Administrátor (Schváleno a připraveno z Legal Pack 2.0 SSOT)',
            }
          });
        } else {
          // DEFECT 1: Fail closed if version 2.0.0 exists and is not DRAFT
          if (candidate.status !== 'DRAFT') {
            throw new Error(`FAIL CLOSED: Verze 2.0.0 pro dokument '${key}' již existuje se statusem '${candidate.status}'. Historické, publikované a archivované právní verze jsou neměnné.`);
          }
          candidate = await prisma.legalDocumentVersion.update({
            where: { id: candidate.id },
            data: { content: draftContent }
          });
        }
        candidateId = candidate.id;
      }
    } catch (e: any) {
      if (e.message?.includes('FAIL CLOSED')) {
        throw e;
      }
      if (e?.code === 'P1001' || e?.message?.includes("Can't reach database server")) {
        connectionError = true;
      } else {
        console.warn('Prisma prepareDraftForPublication error:', e);
      }
    }
  }
  
  if (!candidateId) {
    if (isPrismaAvailable() && !connectionError && (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production')) {
      throw new Error(`FAIL CLOSED: Databáze selhala při přípravě konceptu pro '${key}'.`);
    }

    // In-memory fallback
    const storeDoc = dbStore.complianceDocs.find((d) => d.key === key);
    if (storeDoc) {
      if (!storeDoc.versions) storeDoc.versions = [];
      let candidate = storeDoc.versions.find((v) => v.version === '2.0.0');
      if (!candidate) {
        candidate = {
          id: `${storeDoc.id}-v2-0-0`,
          documentId: storeDoc.id,
          version: '2.0.0',
          content: draftContent,
          status: 'DRAFT',
          effectiveDate: new Date().toISOString(),
          author: 'Administrátor (Schváleno a připraveno z Legal Pack 2.0 SSOT)',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        storeDoc.versions.push(candidate);
      } else {
        // DEFECT 1: Fail closed if version 2.0.0 exists and is not DRAFT
        if (candidate.status !== 'DRAFT') {
          throw new Error(`FAIL CLOSED: Verze 2.0.0 pro dokument '${key}' již existuje se statusem '${candidate.status}'. Historické, publikované a archivované právní verze jsou neměnné.`);
        }
        candidate.content = draftContent;
      }
      candidateId = candidate.id;
    }
  }
  
  if (!candidateId) throw new Error(`Draft dokument '${key}' neexistuje v databázi pro přípravu verze 2.0.0.`);
  return candidateId;
}
// 17. Synchronize and ensure Legal Pack 2.0 Draft versions in DB and In-Memory

export async function ensureLegalPack20DraftsImpl(): Promise<{ synced: string[]; count: number }> {
  const keys = [
    'terms',
    'gdpr',
    'cookies',
    'legal',
    'volunteer_code',
    'ai_statement',
    'dohoda-o-spolupraci'
  ];

  const synced: string[] = [];

  // 1. In-Memory dbStore sync
  for (const key of keys) {
    const draftContent = legalDrafts20Content[key];
    const meta = legalDrafts20Meta[key];
    if (!draftContent || !meta) continue;

    const storeDoc = dbStore.complianceDocs.find((d) => d.key === key || ComplianceService.resolveKey(d.key) === key);
    if (storeDoc) {
      if (!storeDoc.versions) {
        storeDoc.versions = [];
      }
      const existingVer = storeDoc.versions.find((v) => v.version === '2.0.0-DRAFT');
      if (!existingVer) {
        storeDoc.versions.push({
          id: `${storeDoc.id}-v2-draft`,
          documentId: storeDoc.id,
          version: '2.0.0-DRAFT',
          content: draftContent,
          status: 'DRAFT',
          effectiveDate: '2026-09-10T00:00:00.000Z',
          author: 'Jiří Šár (Pracovní návrh Legal Pack 2.0)',
          createdAt: '2026-09-09T00:00:00.000Z',
          updatedAt: '2026-09-10T00:00:00.000Z',
        });
      } else {
        existingVer.content = draftContent;
        existingVer.status = 'DRAFT';
      }
    }
  }

  // 2. Prisma Database sync (if available)
  if (isPrismaAvailable()) {
    try {
      for (const key of keys) {
        const draftContent = legalDrafts20Content[key];
        const meta = legalDrafts20Meta[key];
        if (!draftContent || !meta) continue;

        let doc = await prisma.legalDocument.findUnique({
          where: { key },
          include: { versions: true }
        });

        if (!doc) {
          // Create container with initial v1.0.0 published version first
          doc = await prisma.legalDocument.create({
            data: {
              key,
              title: meta.title.replace(' (Draft 2.0)', ''),
              type: meta.type || 'TERMS',
              description: meta.description,
              versions: {
                create: {
                  version: '1.0.0',
                  content: `Počáteční verze dokumentu ${meta.title}.`,
                  status: 'PUBLISHED',
                  author: 'Jiří Šár (Správce)',
                  effectiveDate: new Date('2026-01-01'),
                }
              }
            },
            include: { versions: true }
          });
        }

        const existingDraft = doc.versions.find((v) => v.version === '2.0.0-DRAFT');
        if (existingDraft) {
          // Update DRAFT content while keeping status strictly DRAFT
          await prisma.legalDocumentVersion.update({
            where: { id: existingDraft.id },
            data: {
              content: draftContent,
              status: 'DRAFT',
              author: 'Jiří Šár (Pracovní návrh Legal Pack 2.0)',
              effectiveDate: new Date('2026-09-10'),
            }
          });
        } else {
          // Create 2.0.0-DRAFT version. Notice: PUBLISHED version remains PUBLISHED!
          await prisma.legalDocumentVersion.create({
            data: {
              documentId: doc.id,
              version: '2.0.0-DRAFT',
              content: draftContent,
              status: 'DRAFT',
              author: 'Jiří Šár (Pracovní návrh Legal Pack 2.0)',
              effectiveDate: new Date('2026-09-10'),
            }
          });
        }
        synced.push(key);
      }
    } catch (err) {
      console.warn('Prisma ensureLegalPack20Drafts warning:', err);
    }
  } else {
    synced.push(...keys);
  }

  return { synced, count: synced.length };
}

// 18. Admin Preview for a single Legal Pack 2.0 Draft

export async function getDraftPreviewImpl(keyOrAlias: string): Promise<any | null> {
  const key = ComplianceService.resolveKey(keyOrAlias);
  const meta = legalDrafts20Meta[key];
  const content = legalDrafts20Content[key];
  if (!meta || !content) {
    return null;
  }
  return {
    key,
    canonicalId: meta.canonicalId,
    title: meta.title,
    type: meta.type,
    description: meta.description,
    version: '2.0.0-DRAFT',
    status: 'DRAFT',
    effectiveDate: meta.effectiveDate,
    draftDate: meta.draftDate,
    author: meta.author,
    warningNotice: LEGAL_PACK_2_0_WARNING,
    isDraft: true,
    canAccept: false,
    content,
  };
}

// 19. Admin Preview for all Legal Pack 2.0 Drafts list

export async function getAllDraftsPreviewImpl(): Promise<any[]> {
  const keys = [
    'terms',
    'gdpr',
    'cookies',
    'legal',
    'volunteer_code',
    'ai_statement',
    'dohoda-o-spolupraci'
  ];
  const drafts: any[] = [];
  for (const key of keys) {
    const item = await ComplianceService.getDraftPreview(key);
    if (item) drafts.push(item);
  }
  return drafts;
}
