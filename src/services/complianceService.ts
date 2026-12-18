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

import { recordConsentImpl, getConsentsImpl } from './complianceConsent';

export class ComplianceService {
  // Map public URL slugs or aliases to official document keys
  static resolveKey(slugOrKey: string): string {
    const map: Record<string, string> = {
      'podminky-uzivani': 'terms',
      'terms': 'terms',
      // Aliases sent by registration forms; without them recordConsent
      // failed with "Dokument neexistuje" and consents stayed at 0.
      'terms_and_conditions': 'terms',
      'gdpr': 'gdpr',
      'privacy': 'gdpr',
      'privacy_policy': 'gdpr',
      'cookies': 'cookies',
      'moje-pravni-dokumenty': 'legal',
      'legal_docs': 'legal',
      'legal': 'legal',
      'dobrovolnicky-kodex': 'volunteer_code',
      'volunteer_code': 'volunteer_code',
      'dohoda-o-spolupraci': 'dohoda-o-spolupraci',
      'e-dohoda': 'dohoda-o-spolupraci',
      'volunteer-agreement': 'dohoda-o-spolupraci',
      'volunteer_agreement': 'dohoda-o-spolupraci',
      'ai-prohlaseni': 'ai_statement',
      'ai_statement': 'ai_statement',
      'ai_disclaimer': 'ai_statement',
    };
    return map[slugOrKey] || map[slugOrKey?.toLowerCase()] || slugOrKey;
  }

  // 1. Get all documents summary for Compliance Center / Public listing
  static async getDocs(): Promise<ComplianceDoc[]> {
    if (isPrismaAvailable()) {
      try {
        const docs = await prisma.legalDocument.findMany({
          include: {
            versions: {
              orderBy: { createdAt: 'desc' },
            },
          },
          orderBy: { createdAt: 'asc' },
        });

        if (docs.length > 0) {
          return docs.map((d) => {
            const publishedVer = d.versions.find((v) => v.status === 'PUBLISHED') || d.versions[0];
            return {
              id: d.id,
              key: d.key,
              title: d.title,
              type: d.type,
              description: d.description || undefined,
              content: publishedVer?.content || '',
              version: publishedVer?.version || '1.0.0',
              effectiveDate: publishedVer ? safeIsoString(publishedVer.effectiveDate) : safeIsoString(d.createdAt),
              updatedAt: safeIsoString(d.updatedAt),
              status: (publishedVer?.status as LegalDocStatus) || 'PUBLISHED',
              author: publishedVer?.author || 'Administrátor',
              versions: d.versions.map((v) => ({
                id: v.id,
                documentId: v.documentId,
                version: v.version,
                content: v.content,
                status: v.status as LegalDocStatus,
                effectiveDate: safeIsoString(v.effectiveDate),
                author: v.author || 'Administrátor',
                createdAt: safeIsoString(v.createdAt),
                updatedAt: safeIsoString(v.updatedAt),
              })),
            };
          });
        }
      } catch (err) {
        console.warn('Prisma getDocs error, falling back:', err);
      }
    }
    return dbStore.complianceDocs;
  }

  // 2. Get document details with full version history by key or alias
  static async getDocByKey(keyOrAlias: string): Promise<LegalDocument | null> {
    const targetKey = this.resolveKey(keyOrAlias);

    if (isPrismaAvailable()) {
      try {
        const doc = await prisma.legalDocument.findUnique({
          where: { key: targetKey },
          include: {
            versions: {
              orderBy: { createdAt: 'desc' },
            },
          },
        });

        if (doc) {
          const publishedVer = doc.versions.find((v) => v.status === 'PUBLISHED') || doc.versions[0];
          const versionsList: LegalDocumentVersion[] = doc.versions.map((v) => ({
            id: v.id,
            documentId: v.documentId,
            version: v.version,
            content: v.content,
            status: v.status as LegalDocStatus,
            effectiveDate: v.effectiveDate.toISOString(),
            author: v.author || 'Administrátor',
            createdAt: v.createdAt.toISOString(),
            updatedAt: v.updatedAt.toISOString(),
          }));

          // Ensure 2.0.0-DRAFT is visible to Admin in versions list even if not yet persisted to Prisma
          if (!versionsList.some((v) => v.version === '2.0.0-DRAFT') && legalDrafts20Content[targetKey]) {
            versionsList.unshift({
              id: `${doc.id}-v2-draft`,
              documentId: doc.id,
              version: '2.0.0-DRAFT',
              content: legalDrafts20Content[targetKey],
              status: 'DRAFT',
              effectiveDate: '2026-09-10T00:00:00.000Z',
              author: 'Jiří Šár (Pracovní návrh Legal Pack 2.0)',
              createdAt: '2026-09-09T00:00:00.000Z',
              updatedAt: '2026-09-10T00:00:00.000Z',
            });
          }

          return {
            id: doc.id,
            key: doc.key,
            title: doc.title,
            type: doc.type,
            description: doc.description || undefined,
            createdAt: doc.createdAt.toISOString(),
            updatedAt: doc.updatedAt.toISOString(),
            versions: versionsList,
            currentVersion: publishedVer
              ? {
                  id: publishedVer.id,
                  documentId: publishedVer.documentId,
                  version: publishedVer.version,
                  content: publishedVer.content,
                  status: publishedVer.status as LegalDocStatus,
                  effectiveDate: publishedVer.effectiveDate.toISOString(),
                  author: publishedVer.author || 'Administrátor',
                  createdAt: publishedVer.createdAt.toISOString(),
                  updatedAt: publishedVer.updatedAt.toISOString(),
                }
              : undefined,
          };
        }
      } catch (err) {
        console.warn('Prisma getDocByKey error, falling back:', err);
      }
    }

    const doc = dbStore.complianceDocs.find((d) => d.key === targetKey || this.resolveKey(d.key) === targetKey);
    if (!doc) return null;

    const fallbackVersions = (doc as any).versions || [
      {
        id: doc.id + '-v1',
        documentId: doc.id,
        version: doc.version,
        content: doc.content,
        status: doc.status || 'PUBLISHED',
        effectiveDate: doc.effectiveDate,
        author: doc.author || 'Administrátor',
        createdAt: doc.effectiveDate,
        updatedAt: doc.updatedAt,
      },
    ];

    if (!fallbackVersions.some((v: any) => v.version === '2.0.0-DRAFT') && legalDrafts20Content[targetKey]) {
      fallbackVersions.unshift({
        id: `${doc.id}-v2-draft`,
        documentId: doc.id,
        version: '2.0.0-DRAFT',
        content: legalDrafts20Content[targetKey],
        status: 'DRAFT',
        effectiveDate: '2026-09-10T00:00:00.000Z',
        author: 'Jiří Šár (Pracovní návrh Legal Pack 2.0)',
        createdAt: '2026-09-09T00:00:00.000Z',
        updatedAt: '2026-09-10T00:00:00.000Z',
      });
    }

    const publishedVer = fallbackVersions.find((v: any) => v.status === 'PUBLISHED') || fallbackVersions[fallbackVersions.length - 1];

    return {
      id: doc.id,
      key: doc.key,
      title: doc.title,
      type: doc.type || 'TERMS',
      description: doc.description,
      createdAt: doc.effectiveDate,
      updatedAt: doc.updatedAt,
      currentVersion: publishedVer
        ? {
            id: publishedVer.id,
            documentId: doc.id,
            version: publishedVer.version,
            content: publishedVer.content,
            status: publishedVer.status || 'PUBLISHED',
            effectiveDate: publishedVer.effectiveDate,
            author: publishedVer.author || 'Administrátor',
            createdAt: publishedVer.createdAt || doc.effectiveDate,
            updatedAt: publishedVer.updatedAt || doc.updatedAt,
          }
        : undefined,
      versions: fallbackVersions,
    };
  }

  // 3. Public version lookup (returns current PUBLISHED version ONLY)
  static async getPublishedDoc(slugOrKey: string): Promise<ComplianceDoc | null> {
    const key = this.resolveKey(slugOrKey);
    const docs = await this.getDocs();
    const doc = docs.find((d) => d.key === key) || null;
    if (!doc || doc.status !== 'PUBLISHED') {
      return null;
    }
    // Fail-Closed: Strip all non-PUBLISHED versions from public API response
    return {
      ...doc,
      versions: doc.versions ? doc.versions.filter((v) => v.status === 'PUBLISHED') : undefined,
    };
  }

  // 4. Create new legal document container
  static async createDoc(
    data: { key: string; title: string; type: string; description?: string; initialVersion?: string; initialContent?: string },
    user?: User | null
  ): Promise<ComplianceDoc> {
    const key = this.resolveKey(data.key);
    const version = data.initialVersion || '1.0.0';
    const content = data.initialContent || `Tento dokument (${data.title}) je v procesu přípravy.`;
    const authorName = user?.name || 'Administrátor';

    if (isPrismaAvailable()) {
      try {
        const doc = await prisma.legalDocument.create({
          data: {
            key,
            title: data.title,
            type: data.type || 'TERMS',
            description: data.description || null,
          },
        });

        const ver = await prisma.legalDocumentVersion.create({
          data: {
            documentId: doc.id,
            version,
            content,
            status: 'PUBLISHED',
            author: authorName,
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'COMPLIANCE_DOC_CREATE',
            module: 'COMPLIANCE',
            details: `Vytvořen nový compliance dokument '${doc.title}' [${doc.key}] s verzí ${version}.`,
          },
        });

        return {
          id: doc.id,
          key: doc.key,
          title: doc.title,
          type: doc.type,
          description: doc.description || undefined,
          content: ver.content,
          version: ver.version,
          status: ver.status as LegalDocStatus,
          effectiveDate: ver.effectiveDate.toISOString(),
          updatedAt: doc.updatedAt.toISOString(),
          author: authorName,
        };
      } catch (err) {
        console.warn('Prisma createDoc error, falling back:', err);
      }
    }

    const doc: ComplianceDoc = {
      id: 'cmp-' + Date.now(),
      key,
      title: data.title,
      type: data.type || 'TERMS',
      description: data.description,
      content,
      version,
      status: 'PUBLISHED',
      effectiveDate: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      author: authorName,
    };

    const initialVersion: LegalDocumentVersion = {
      id: 'cmp-ver-' + Date.now(),
      documentId: doc.id,
      version,
      content,
      status: 'PUBLISHED',
      effectiveDate: new Date().toISOString(),
      author: authorName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    doc.versions = [initialVersion];

    dbStore.complianceDocs.push(doc);
    dbStore.logAudit('COMPLIANCE_DOC_CREATE', 'COMPLIANCE', `Vytvořen nový compliance dokument '${data.title}' [${key}] s verzí ${version}.`, user);
    return doc;
  }

  // 5. Update document container metadata
  static async updateDocMetadata(
    key: string,
    data: { title?: string; type?: string; description?: string },
    user?: User | null
  ): Promise<ComplianceDoc> {
    const targetKey = this.resolveKey(key);

    if (isPrismaAvailable()) {
      try {
        const updated = await prisma.legalDocument.update({
          where: { key: targetKey },
          data: {
            ...(data.title && { title: data.title }),
            ...(data.type && { type: data.type }),
            ...(data.description !== undefined && { description: data.description }),
          },
          include: {
            versions: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'COMPLIANCE_DOC_UPDATE',
            module: 'COMPLIANCE',
            details: `Aktualizována metadata dokumentu '${updated.title}' [${targetKey}].`,
          },
        });

        const latestVer = updated.versions[0];
        return {
          id: updated.id,
          key: updated.key,
          title: updated.title,
          type: updated.type,
          description: updated.description || undefined,
          content: latestVer?.content || '',
          version: latestVer?.version || '1.0.0',
          effectiveDate: latestVer?.effectiveDate.toISOString() || updated.createdAt.toISOString(),
          updatedAt: updated.updatedAt.toISOString(),
        };
      } catch (err) {
        console.warn('Prisma updateDocMetadata error, falling back:', err);
      }
    }

    const doc = dbStore.complianceDocs.find((d) => d.key === targetKey);
    if (!doc) throw new Error(`Dokument '${targetKey}' nenalezen.`);

    if (data.title) doc.title = data.title;
    if (data.type) doc.type = data.type;
    if (data.description !== undefined) doc.description = data.description;
    doc.updatedAt = new Date().toISOString();

    dbStore.logAudit('COMPLIANCE_DOC_UPDATE', 'COMPLIANCE', `Aktualizována metadata dokumentu '${doc.title}' [${targetKey}].`, user);
    return doc;
  }

  // 6. Create a NEW VERSION for a document. Historical versions are NEVER overwritten!
  static async createVersion(
    docKey: string,
    data: { version: string; content: string; status?: LegalDocStatus; effectiveDate?: string; author?: string },
    user?: User | null
  ): Promise<LegalDocumentVersion> {
    const targetKey = this.resolveKey(docKey);
    const newStatus = data.status || 'DRAFT';
    const authorName = data.author || user?.name || 'Administrátor';
    const effDate = data.effectiveDate ? new Date(data.effectiveDate) : new Date();

    if (isPrismaAvailable()) {
      try {
        const doc = await prisma.legalDocument.findUnique({ where: { key: targetKey } });
        if (!doc) throw new Error(`Dokument '${targetKey}' nenalezen.`);

        // Check if this exact version number already exists
        const existingVer = await prisma.legalDocumentVersion.findUnique({
          where: { documentId_version: { documentId: doc.id, version: data.version } },
        });

        if (existingVer) {
          throw new Error(`Verze ${data.version} pro dokument '${targetKey}' již existuje. Historické verze nesmí být přepsány! Zvolte nové číslo verze (SemVer).`);
        }

        // If new version is PUBLISHED, archive all previous published versions
        if (newStatus === 'PUBLISHED') {
          await prisma.legalDocumentVersion.updateMany({
            where: { documentId: doc.id, status: 'PUBLISHED' },
            data: { status: 'ARCHIVED' },
          });
        }

        const newVer = await prisma.legalDocumentVersion.create({
          data: {
            documentId: doc.id,
            version: data.version,
            content: data.content,
            status: newStatus,
            effectiveDate: effDate,
            author: authorName,
          },
        });

        await prisma.auditLog.create({
          data: {
            userId: user?.id,
            userEmail: user?.email,
            action: 'COMPLIANCE_VERSION_CREATE',
            module: 'COMPLIANCE',
            details: `Vytvořena nová verze v${data.version} (${newStatus}) pro dokument '${doc.title}'.`,
          },
        });

        return {
          id: newVer.id,
          documentId: newVer.documentId,
          version: newVer.version,
          content: newVer.content,
          status: newVer.status as LegalDocStatus,
          effectiveDate: newVer.effectiveDate.toISOString(),
          author: newVer.author || authorName,
          createdAt: newVer.createdAt.toISOString(),
          updatedAt: newVer.updatedAt.toISOString(),
        };
      } catch (err: any) {
        if (err.message.includes('Historické verze')) throw err;
        console.warn('Prisma createVersion error, falling back:', err);
      }
    }

    // Memory Fallback
    const doc = dbStore.complianceDocs.find((d) => d.key === targetKey);
    if (!doc) throw new Error(`Dokument '${targetKey}' nenalezen.`);

    if (doc.version === data.version) {
      throw new Error(`Verze ${data.version} pro dokument '${targetKey}' již existuje. Zvolte nové číslo verze.`);
    }

    const versionRecord = {
      id: doc.id + '-v' + Date.now(),
      documentId: doc.id,
      version: data.version,
      content: data.content,
      status: newStatus,
      effectiveDate: effDate.toISOString(),
      author: authorName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (!doc.versions) doc.versions = [];
    doc.versions.push(versionRecord);

    if (newStatus === 'PUBLISHED') {
      doc.version = data.version;
      doc.content = data.content;
      doc.status = newStatus;
      doc.effectiveDate = effDate.toISOString();
      doc.updatedAt = new Date().toISOString();
      doc.author = authorName;
    }

    dbStore.logAudit('COMPLIANCE_VERSION_CREATE', 'COMPLIANCE', `Vytvořena nová verze v${data.version} (${newStatus}) pro dokument '${doc.title}'.`, user);

    return versionRecord;
  }

  static async preflightPublication(versionId: string): Promise<{ canPublish: boolean; status: 'BLOCKED' | 'READY'; blockers: string[]; warnings: string[]; candidateVersion: string; currentPublishedVersion: string | null; }> {
    return preflightPublicationImpl(versionId);
  }

  static async publishVersion(versionId: string, user?: User | null): Promise<LegalDocumentVersion> {
    return publishVersionImpl(versionId, user);
  }

  static async deactivateVersion(versionId: string, user?: User | null): Promise<LegalDocumentVersion> {
    return deactivateVersionImpl(versionId, user);
  }

  static async recordConsent(
    userId: string,
    docKey: string,
    docVersion: string,
    status: 'ACCEPTED' | 'REVOKED' = 'ACCEPTED',
    userEmail?: string,
    ipAddress: string = '127.0.0.1'
  ): Promise<UserConsent> {
    return recordConsentImpl(userId, docKey, docVersion, status, userEmail, ipAddress);
  }

  static async getConsents(userId?: string, docKey?: string): Promise<ConsentRecord[]> {
    return getConsentsImpl(userId, docKey);
  }

  static async updateDoc(key: string, title: string, content: string, version: string, user?: User | null): Promise<ComplianceDoc> {
    const targetKey = this.resolveKey(key);
    return this.createVersion(targetKey, { version, content, status: 'PUBLISHED' }, user).then(() => {
      return this.updateDocMetadata(targetKey, { title }, user);
    });
  }

  // 12. User consents helper
  static async getUserConsents(userId: string): Promise<UserConsent[]> {
    return this.getConsents(userId);
  }

  // 13. Record Cookie Consent
  static async recordCookieConsent(
    userId: string | null,
    sessionHash: string | null,
    preferences: { essential?: boolean; functional?: boolean; analytics?: boolean; marketing?: boolean },
    ipAddress: string = '127.0.0.1'
  ): Promise<any> {
    const data = {
      userId,
      sessionHash,
      essential: preferences.essential !== false, // default true
      functional: preferences.functional || false,
      analytics: preferences.analytics || false,
      marketing: preferences.marketing || false,
      version: '1.0',
      ipAddress,
    };

    if (isPrismaAvailable()) {
      try {
        const consent = await (prisma as any).cookieConsent.create({
          data,
        });
        return consent;
      } catch (err) {
        console.warn('Prisma recordCookieConsent error, falling back:', err);
      }
    }

    const consent = {
      id: 'cc-' + Date.now(),
      ...data,
      consentAt: new Date(),
    };
    (dbStore as any).cookieConsents = (dbStore as any).cookieConsents || [];
    (dbStore as any).cookieConsents.push(consent);
    return consent;
  }

  // 14. Get Cookie Consent
  static async getCookieConsent(userIdOrSession: string): Promise<any> {
    if (isPrismaAvailable()) {
      try {
        const consent = await (prisma as any).cookieConsent.findFirst({
          where: {
            OR: [
              { userId: userIdOrSession },
              { sessionHash: userIdOrSession },
            ]
          },
          orderBy: { consentAt: 'desc' },
        });
        if (consent) return consent;
      } catch (err) {
        console.warn('Prisma getCookieConsent error, falling back:', err);
      }
    }
    const list = (dbStore as any).cookieConsents || [];
    return list.find((c: any) => c.userId === userIdOrSession || c.sessionHash === userIdOrSession) || null;
  }

  // 15. Create Legal Audit Log
  static async logLegalAudit(
    userId: string | null,
    action: string,
    entity: string,
    entityId?: string,
    metadata?: any
  ): Promise<any> {
    const metadataJson = metadata ? JSON.stringify(metadata) : null;
    const data = {
      userId,
      action,
      entity,
      entityId,
      metadataJson,
    };

    if (isPrismaAvailable()) {
      try {
        const log = await (prisma as any).legalAuditLog.create({
          data,
        });
        return log;
      } catch (err) {
        console.warn('Prisma logLegalAudit error, falling back:', err);
      }
    }

    const log = {
      id: 'al-' + Date.now(),
      ...data,
      createdAt: new Date(),
    };
    (dbStore as any).legalAuditLogs = (dbStore as any).legalAuditLogs || [];
    (dbStore as any).legalAuditLogs.push(log);
    return log;
  }

  // 16. Get Legal Audit Logs. Real DB rows only; a DB failure is an
  // error (UNKNOWN), never an in-memory substitute. No hash is invented:
  // `hash` is present only when the stored metadata carries one, and its
  // presence alone is not verification.
  static async getLegalAuditLogs(): Promise<any[]> {
    const withHash = (l: any) => {
      let hash: string | undefined;
      try {
        const meta = typeof l.metadataJson === 'string' ? JSON.parse(l.metadataJson) : l.metadataJson;
        if (meta && typeof meta.hash === 'string' && /^[a-f0-9]{32,}$/i.test(meta.hash)) hash = meta.hash;
        if (meta && typeof meta.auditHash === 'string' && /^[a-f0-9]{32,}$/i.test(meta.auditHash)) hash = meta.auditHash;
      } catch { /* metadata not JSON: no hash */ }
      return hash;
    };
    if (isPrismaAvailable()) {
      const logs = await (prisma as any).legalAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 200,
        include: { user: { select: { email: true, name: true } } },
      });
      return logs.map((l: any) => ({
        id: l.id,
        userId: l.userId,
        userEmail: l.user?.email || null,
        userName: l.user?.name || null,
        action: l.action,
        entity: l.entity,
        entityId: l.entityId,
        metadataJson: l.metadataJson,
        hash: withHash(l) || null,
        source: 'DATABASE',
        createdAt: l.createdAt.toISOString ? l.createdAt.toISOString() : l.createdAt,
      }));
    }
    const list = (dbStore as any).legalAuditLogs || [];
    return list.map((l: any) => ({
      ...l,
      hash: withHash(l) || null,
      source: 'IN_MEMORY',
      createdAt: l.createdAt?.toISOString ? l.createdAt.toISOString() : l.createdAt,
    }));
  }

  static async prepareDraftForPublication(keyOrAlias: string): Promise<string> {
    return prepareDraftForPublicationImpl(keyOrAlias);
  }

  static async ensureLegalPack20Drafts(): Promise<{ synced: string[]; count: number }> {
    return ensureLegalPack20DraftsImpl();
  }

  static async getDraftPreview(keyOrAlias: string): Promise<any | null> {
    return getDraftPreviewImpl(keyOrAlias);
  }

  static async getAllDraftsPreview(): Promise<any[]> {
    return getAllDraftsPreviewImpl();
  }

}
