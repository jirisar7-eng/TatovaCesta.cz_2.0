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

import { ComplianceService } from './complianceService';

export async function preflightPublicationImpl(versionId: string): Promise<{ canPublish: boolean; status: 'BLOCKED' | 'READY'; blockers: string[]; warnings: string[]; candidateVersion: string; currentPublishedVersion: string | null; }> {
  let ver: any = null;
  let documentVersions: any[] = [];
  
  if (isPrismaAvailable()) {
    try {
      ver = await prisma.legalDocumentVersion.findUnique({
        where: { id: versionId },
        include: { document: { include: { versions: true } } }
      });
      if (ver) {
        documentVersions = ver.document.versions;
      }
    } catch (e) {
      // Fallback
    }
  }
  
  if (!ver) {
    for (const d of dbStore.complianceDocs) {
      if (d.versions) {
        const found = d.versions.find(v => v.id === versionId);
        if (found) {
          ver = found;
          documentVersions = d.versions;
          break;
        }
      }
    }
  }

  if (!ver || versionId.startsWith('draft-20-')) {
    return {
      canPublish: false,
      status: 'BLOCKED',
      blockers: ['Kandidátní verze neexistuje v databázi nebo se jedná o nepublikovatelné syntetické ID náhledu (draft-20-*).'],
      warnings: [],
      candidateVersion: 'unknown',
      currentPublishedVersion: null
    };
  }

  const blockers: string[] = [];
  const warnings: string[] = [];
  if (ver.status === 'PUBLISHED') blockers.push('Tato verze je již publikována.');
  else if (ver.status === 'ARCHIVED') blockers.push('Nelze publikovat archivovanou verzi.');
  if (ver.version.endsWith('-DRAFT') || ver.version.includes('DRAFT')) {
    blockers.push(`Pracovní verzi s příznakem DRAFT (${ver.version}) nelze publikovat přímo. Dokument musí být nejprve připraven a schválen jako ostré číslo verze (např. 2.0.0).`);
  }
  if (!ver.content || ver.content.trim().length === 0) blockers.push('Obsah dokumentu je prázdný.');
  const unresolvedMarkers = ['[LEGAL RESEARCH REQUIRED', '[TO VERIFY BEFORE PUBLICATION', '[REQUIRES_ADMIN_INPUT', '[PRODUCT INTENT — FUTURE]', '[PROPOSED CLAUSE]', '{{GENERATED_ID}}', '{{USER_'];
  unresolvedMarkers.forEach(marker => { if ((ver.content || '').includes(marker)) blockers.push(`Nalezen nevyřešený blokující marker: ${marker}`); });
  
  const publishedVer = (documentVersions || []).find(v => v.status === 'PUBLISHED');
  if (ver.version === publishedVer?.version) warnings.push('Publikovaná verze bude mít stejné číslo jako aktuálně publikovaná verze.');
  
  return { canPublish: blockers.length === 0, status: blockers.length === 0 ? 'READY' : 'BLOCKED', blockers, warnings, candidateVersion: ver.version, currentPublishedVersion: publishedVer ? publishedVer.version : null };
}

// 7. Publish a specific version ID

export async function publishVersionImpl(versionId: string, user?: User | null): Promise<LegalDocumentVersion> {
  const preflight = await ComplianceService.preflightPublication(versionId);
  if (!preflight.canPublish) {
    throw new Error('FAIL CLOSED: Dokument neprošel kontrolou před publikací. Blokátory: ' + preflight.blockers.join(' '));
  }

  if (isPrismaAvailable()) {
    let connectionError = false;
    try {
      const ver = await prisma.legalDocumentVersion.findUnique({
        where: { id: versionId },
        include: { document: true },
      });
      if (!ver) throw new Error('Verze neexistuje v databázi.');
      if (!ver.documentId || !ver.document) {
        throw new Error('Kandidátní verze nemá přiřazený platný LegalDocument.');
      }
      if (ver.status === 'PUBLISHED') {
        throw new Error('Verze je již publikována.');
      }
      if (ver.status === 'ARCHIVED') {
        throw new Error('Nelze publikovat archivovanou verzi.');
      }
      if (ver.version.includes('DRAFT')) {
        throw new Error('Nelze publikovat verzi s příznakem DRAFT.');
      }

      // ATOMIC PRISMA TRANSACTION (All 3 operations in one transaction client 'tx'):
      // 1. archive previous PUBLISHED version(s)
      // 2. promote candidate to PUBLISHED
      // 3. create COMPLIANCE_VERSION_PUBLISH audit record
      const updated = await prisma.$transaction(async (tx) => {
        const txVer = await tx.legalDocumentVersion.findUnique({
          where: { id: versionId },
          include: { document: true },
        });
        if (!txVer || txVer.documentId !== ver.documentId) {
          throw new Error('Kandidátní verze nebyla nalezena v transakci.');
        }
        if (txVer.status === 'PUBLISHED') {
          throw new Error('Verze byla mezitím publikována jiným procesem.');
        }

        // 1. Archive previous PUBLISHED
        await tx.legalDocumentVersion.updateMany({
          where: { documentId: txVer.documentId, status: 'PUBLISHED' },
          data: { status: 'ARCHIVED' },
        });

        // 2. Promote candidate to PUBLISHED
        const promoted = await tx.legalDocumentVersion.update({
          where: { id: versionId },
          data: { status: 'PUBLISHED', effectiveDate: new Date() },
        });

        // 3. Create mandatory audit record inside tx
        await tx.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'COMPLIANCE_VERSION_PUBLISH',
            module: 'COMPLIANCE',
            details: `Publikována verze v${promoted.version} dokumentu '${txVer.document.title}'. Starší publikované verze byly archivovány.`,
          },
        });

        return promoted;
      });

      return {
        id: updated.id,
        documentId: updated.documentId,
        version: updated.version,
        content: updated.content,
        status: updated.status as LegalDocStatus,
        effectiveDate: updated.effectiveDate.toISOString(),
        author: updated.author || 'Administrátor',
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (err: any) {
      if (err?.code === 'P1001' || err?.message?.includes("Can't reach database server")) {
        connectionError = true;
      } else {
        console.warn('Prisma publishVersion error:', err);
        throw new Error(`FAIL CLOSED: Publikace selhala v transakci a byla kompletně vrácena zpět (rollback). Důvod: ${err.message}`);
      }
    }

    if (!connectionError) {
      throw new Error('FAIL CLOSED: Databáze selhala při publikaci.');
    }
  }
  
  if (process.env.NODE_ENV === 'production' || process.env.APP_ENV === 'production') {
     throw new Error('FAIL CLOSED: Databáze není dostupná pro atomickou publikaci dokumentu.');
  }
  
  // In-memory atomic transaction simulation
  let targetDoc: any = null;
  let foundVersion: any = null;
  for (const d of dbStore.complianceDocs) {
    if (d.versions) {
      const found = d.versions.find(v => v.id === versionId);
      if (found) {
        targetDoc = d;
        foundVersion = found;
        break;
      }
    }
  }
  if (!targetDoc || !foundVersion) throw new Error('Verze neexistuje in-memory.');

  if (foundVersion.status === 'PUBLISHED') {
    throw new Error('Verze je již publikována.');
  }
  if (foundVersion.status === 'ARCHIVED') {
    throw new Error('Nelze publikovat archivovanou verzi.');
  }
  if (foundVersion.version.includes('DRAFT')) {
    throw new Error('Nelze publikovat verzi s příznakem DRAFT.');
  }

  // Complete deep snapshot for atomic rollback
  const docSnapshot = JSON.parse(JSON.stringify(targetDoc));
  const auditLogsSnapshot = [...dbStore.auditLogs];

  try {
    // 1. Archive previous PUBLISHED versions
    targetDoc.versions.forEach((v: any) => {
      if (v.status === 'PUBLISHED') v.status = 'ARCHIVED';
    });

    // 2. Promote candidate to PUBLISHED
    foundVersion.status = 'PUBLISHED';
    foundVersion.effectiveDate = new Date().toISOString();
    foundVersion.updatedAt = new Date().toISOString();

    targetDoc.version = foundVersion.version;
    targetDoc.content = foundVersion.content;
    targetDoc.status = 'PUBLISHED';
    targetDoc.effectiveDate = foundVersion.effectiveDate;
    targetDoc.updatedAt = new Date().toISOString();

    // 3. Create mandatory audit record
    dbStore.logAudit(
      'COMPLIANCE_VERSION_PUBLISH',
      'COMPLIANCE',
      `Publikována verze v${foundVersion.version} dokumentu '${targetDoc.title}'. Starší publikované verze byly archivovány.`,
      user
    );

    return foundVersion;
  } catch (err: any) {
    // Roll back all changes completely
    Object.assign(targetDoc, docSnapshot);
    targetDoc.versions = JSON.parse(JSON.stringify(docSnapshot.versions));
    dbStore.auditLogs = auditLogsSnapshot;
    throw new Error(`FAIL CLOSED: Publikace selhala v transakci a byla kompletně vrácena zpět (rollback). Důvod: ${err.message}`);
  }
}

// 8. Deactivate / Archive a specific version ID

export async function deactivateVersionImpl(versionId: string, user?: User | null): Promise<LegalDocumentVersion> {
  if (isPrismaAvailable()) {
    try {
      const ver = await prisma.legalDocumentVersion.findUnique({
        where: { id: versionId },
        include: { document: true },
      });

      if (!ver) throw new Error('Verze neexistuje.');

      const updated = await prisma.legalDocumentVersion.update({
        where: { id: versionId },
        data: { status: 'ARCHIVED' },
      });

      await prisma.auditLog.create({
        data: {
          userId: user?.id,
          userEmail: user?.email,
          action: 'COMPLIANCE_VERSION_DEACTIVATE',
          module: 'COMPLIANCE',
          details: `Deaktivována / archivována verze v${updated.version} dokumentu '${ver.document.title}'.`,
        },
      });

      return {
        id: updated.id,
        documentId: updated.documentId,
        version: updated.version,
        content: updated.content,
        status: updated.status as LegalDocStatus,
        effectiveDate: updated.effectiveDate.toISOString(),
        author: updated.author || 'Administrátor',
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      };
    } catch (err: any) {
      console.warn('Prisma deactivateVersion error:', err);
      throw err;
    }
  }

  throw new Error('Fallback nepodporuje přímou deaktivaci verze podle ID.');
}

// 9. Record User Consent
