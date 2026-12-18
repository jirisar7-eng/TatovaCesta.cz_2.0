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

import { prepareDraftForPublicationImpl, ensureLegalPack20DraftsImpl, getDraftPreviewImpl, getAllDraftsPreviewImpl } from './complianceDrafts';

import { ComplianceService } from './complianceService';

export async function recordConsentImpl(
  userId: string,
  docKey: string,
  docVersion: string,
  status: 'ACCEPTED' | 'REVOKED' = 'ACCEPTED',
  userEmail?: string,
  ipAddress: string = '127.0.0.1'
): Promise<UserConsent> {
  const key = ComplianceService.resolveKey(docKey);

  if (!docKey || !docVersion) {
    throw new Error('Chybí identifikátor dokumentu nebo verze.');
  }

  // STRICT FAIL-CLOSED SECURITY: DRAFT versions CANNOT be accepted, signed, or used for consent
  if (docVersion === '2.0.0-DRAFT' || docVersion.toUpperCase().includes('DRAFT')) {
    throw new Error('FAIL CLOSED: Pracovní návrh verze DRAFT (Legal Pack 2.0) nesmí být akceptován, podepsán ani použit pro souhlas.');
  }

  // SERVER-SIDE VALIDATION: Enforce EXACT version existence and PUBLISHED status
  const doc = await ComplianceService.getDocByKey(key);
  if (!doc) {
    throw new Error(`Dokument '${key}' neexistuje.`);
  }

  const versionData = doc.versions.find(v => v.version === docVersion);
  if (!versionData) {
    throw new Error(`Verze '${docVersion}' pro dokument '${key}' neexistuje.`);
  }

  if (versionData.status !== 'PUBLISHED') {
    // 403 / 409 style error string that will be passed down
    throw new Error(`FAIL CLOSED: Není možné udělit souhlas s nepublikovanou verzí dokumentu (DRAFT/ARCHIVED).`);
  }


  if (isPrismaAvailable()) {
    try {
      const consent = await prisma.consent.upsert({
        where: { userId_docKey_docVersion: { userId, docKey: key, docVersion } },
        update: { status, consentedAt: new Date(), ipAddress },
        create: { userId, docKey: key, docVersion, status, ipAddress },
      });

      await prisma.auditLog.create({
        data: {
          userId,
          userEmail,
          action: status === 'ACCEPTED' ? 'USER_CONSENT_ACCEPT' : 'USER_CONSENT_REVOKE',
          module: 'COMPLIANCE',
          details: `Uživatel ${userEmail || userId} ${status === 'ACCEPTED' ? 'potvrdil souhlas s' : 'odvolal souhlas s'} '${key}' (v${docVersion}).`,
          ipAddress,
        },
      });

      return {
        id: consent.id,
        userId: consent.userId,
        userEmail,
        docKey: consent.docKey,
        docVersion: consent.docVersion,
        versionId: consent.versionId || undefined,
        status: consent.status as 'ACCEPTED' | 'REVOKED',
        ipAddress: consent.ipAddress || ipAddress,
        consentedAt: safeIsoString(consent.consentedAt),
      };
    } catch (err) {
      console.warn('Prisma recordConsent error, falling back:', err);
    }
  }

  let existing = dbStore.userConsents.find((c) => c.userId === userId && c.docKey === key && c.docVersion === docVersion);
  if (existing) {
    existing.status = status;
    existing.consentedAt = new Date().toISOString();
    return existing;
  }

  const consent: UserConsent = {
    id: 'cns-' + Date.now(),
    userId,
    userEmail,
    docKey: key,
    docVersion,
    status,
    ipAddress,
    consentedAt: new Date().toISOString(),
  };

  dbStore.userConsents.push(consent);
  dbStore.logAudit('USER_CONSENT', 'COMPLIANCE', `Uživatel ${userEmail || userId} ${status === 'ACCEPTED' ? 'potvrdil souhlas s' : 'odvolal souhlas s'} '${key}' (v${docVersion}).`);
  return consent;
}

// 10. Get Consents List for Admin Compliance Registry

export async function getConsentsImpl(userId?: string, docKey?: string): Promise<ConsentRecord[]> {
  if (isPrismaAvailable()) {
    try {
      const whereClause: any = {};
      if (userId) whereClause.userId = userId;
      if (docKey) whereClause.docKey = ComplianceService.resolveKey(docKey);

      const consents = await prisma.consent.findMany({
        where: whereClause,
        include: {
          user: {
            select: { email: true, name: true },
          },
        },
        orderBy: { consentedAt: 'desc' },
      });

      return consents.map((c) => ({
        id: c.id,
        userId: c.userId,
        userEmail: c.user?.email || undefined,
        userName: c.user?.name || undefined,
        docKey: c.docKey,
        docVersion: c.docVersion,
        versionId: c.versionId || undefined,
        status: (c.status as 'ACCEPTED' | 'REVOKED') || 'ACCEPTED',
        ipAddress: c.ipAddress || '127.0.0.1',
        consentedAt: safeIsoString(c.consentedAt),
      }));
    } catch (err) {
      console.warn('Prisma getConsents error:', err);
    }
  }

  return dbStore.userConsents.map((c) => ({
    id: c.id,
    userId: c.userId,
    userEmail: c.userEmail,
    userName: 'Uživatel',
    docKey: c.docKey,
    docVersion: c.docVersion,
    versionId: c.versionId,
    status: c.status || 'ACCEPTED',
    ipAddress: c.ipAddress || '127.0.0.1',
    consentedAt: c.consentedAt,
  }));
}

// 11. Legacy support for updateDoc
