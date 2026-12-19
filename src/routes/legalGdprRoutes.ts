import { getClearCookieOptions } from '../utils/cookieUtils';
import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { verify } from '@node-rs/argon2';
import { sendWelcomeEmail, sendPasswordResetEmail, sendAccountDeletedEmail, sendQuickCreateEmail } from '../services/emailService.ts';
import { getMailcowMailboxes, createMailcowMailbox, deleteMailcowMailbox, updateMailcowPassword, checkMailcowHealth, getMailcowDomains } from '../services/mailcowService.ts';
import { AuthService } from '../services/authService.ts';
import { TextService } from '../services/textService.ts';
import { ThemeService } from '../services/themeService.ts';
import { ModuleService } from '../services/moduleService.ts';
import { CmsService } from '../services/cmsService.ts';
import { StudyService } from '../services/studyService.ts';
import { MinioStorageService } from '../services/minioStorageService.ts';
import { ClamAvService } from '../services/clamAvService.ts';
import { ComplianceService } from '../services/complianceService.ts';
import { AuditService } from '../services/auditService.ts';
import { BrandingService } from '../services/brandingService.ts';
import { sanitizeSvg } from '../utils/svgSanitizer.ts';
import { SettingsService } from '../services/settingsService.ts';
import { seedDatabaseIfEmpty, ensureSuperAdminAccount } from '../services/seedService.ts';
import { ensureAcademyContentSeed } from '../services/academySeed.ts';
import { aiModelRegistry } from '../services/ai/aiModelRegistry.ts';
import { ensureAllModulePagesExist, convertAllPagesToPuck } from '../services/PageService.ts';
import { seedSystemTemplates } from '../services/templateService';
import { UserDataService } from '../services/userDataService.ts';
import { GithubPublisherService } from '../services/githubPublisherService.ts';
import { EsbirkaService } from '../services/EsbirkaService.ts';
import { EsbirkaScheduler } from '../services/esbirka/EsbirkaScheduler.ts';
import { EsbirkaLegalRepository } from '../services/esbirka/EsbirkaLegalRepository.ts';
import { subjektService } from '../services/subjektService.ts';
import { dbStore } from '../services/dbStore.ts';
import { StateAdminHubService } from '../services/stateAdmin/StateAdminHubService.ts';
import { OAuthService } from '../services/oauthService.ts';
import { roleAtLeast } from '../config/rbac';
import { PasskeyService } from '../services/passkeyService.ts';
import { TotpService } from '../services/totpService.ts';
import { getDns, addDns, deleteDns } from '../controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from '../db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from '../middleware/authMiddleware';
import { sendHeartbeat, controlConfigured } from '../services/synthesisControlClient';
import { cookieOptions, authRateLimiter, auditRateLimiter } from './sharedServerHelpers';
import { resolveConsentTargetUserId } from '../utils/consentTarget';

const router = express.Router();

// Veřejný seznam právních dokumentů: jen publikovaná verze, bez
// historie verzí (koncepty patří do administrace) a bez autora.
// Plná data včetně konceptů má admin endpoint /api/compliance/docs.
const toPublicLegalDoc = (d: any) => ({
  id: d.id, key: d.key, title: d.title, type: d.type,
  description: d.description, content: d.content, version: d.version,
  effectiveDate: d.effectiveDate, updatedAt: d.updatedAt, status: d.status,
});

router.get('/api/legal/documents', async (_req, res) => {
  try {
    const docs = await ComplianceService.getDocs();
    res.json(docs.filter((d: any) => d.status === 'PUBLISHED').map(toPublicLegalDoc));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. GET /api/legal/documents/:slug – Detail aktuální nebo konkrétní verze
router.get('/api/legal/documents/:slug', async (req, res) => {
  try {
    const doc = await ComplianceService.getPublishedDoc(req.params.slug);
    if (!doc) {
      return res.status(404).json({ error: 'Právní dokument nebyl nalezen.' });
    }
    res.json(toPublicLegalDoc(doc));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. POST /api/legal/accept – Zaznamenání server-side souhlasu uživatele s konkrétní verzí
router.post('/api/legal/accept', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { docKey, docVersion, status, userId } = req.body;
    const targetUserId = resolveConsentTargetUserId(req.user, userId);
    if (!targetUserId) {
      return res.status(400).json({ error: 'Uživatel musí být přihlášen pro uložení souhlasu.' });
    }
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const consent = await ComplianceService.recordConsent(targetUserId, docKey, docVersion, status || 'ACCEPTED', req.user?.email, ip);

    // Log in Legal Audit Trail
    await ComplianceService.logLegalAudit(targetUserId, 'DOCUMENT_ACCEPTED', 'Consent', consent.id, {
      docKey,
      docVersion,
      ip,
      userAgent: req.headers['user-agent']
    });

    res.json(consent);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 4. POST /api/legal/cookie-consent – Uložení preferencí cookies
router.post('/api/legal/cookie-consent', async (req: AuthenticatedRequest, res) => {
  try {
    const { sessionHash, essential, functional, analytics, marketing } = req.body;
    // userId z těla se ignoruje — cookie souhlas patří přihlášenému, nebo nikomu.
    const targetUserId = req.user?.id || null;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

    const consent = await ComplianceService.recordCookieConsent(targetUserId, sessionHash || null, {
      essential,
      functional,
      analytics,
      marketing
    }, ip);

    // Log in Legal Audit Trail
    await ComplianceService.logLegalAudit(targetUserId, 'COOKIE_CONSENT_RECORDED', 'CookieConsent', consent.id, {
      sessionHash,
      preferences: { essential, functional, analytics, marketing },
      ip
    });

    res.json(consent);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 5. POST /api/legal/admin/documents – Vytvoření nové verze/dokumentu (Vyžaduje Admin přístup)
router.post('/api/legal/admin/documents', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key, title, type, description, initialVersion, initialContent } = req.body;
    if (!key || !title) {
      return res.status(400).json({ error: 'Klíč a Název dokumentu jsou povinné údaje.' });
    }
    const doc = await ComplianceService.createDoc({
      key,
      title,
      type,
      description,
      initialVersion,
      initialContent
    }, req.user);

    // Log in Legal Audit Trail
    await ComplianceService.logLegalAudit(req.user?.id || null, 'DOCUMENT_CREATED', 'LegalDocument', doc.id, {
      key,
      title,
      type,
      version: initialVersion || '1.0.0'
    });

    res.json(doc);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 6. POST /api/legal/admin/documents/:slug/version – Přidání nové verze k dokumentu
router.post('/api/legal/admin/documents/:slug/version', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { version, content, status, effectiveDate } = req.body;
    if (!version || !content) {
      return res.status(400).json({ error: 'Číslo verze a obsah dokumentu jsou povinné údaje.' });
    }
    const newVer = await ComplianceService.createVersion(req.params.slug, {
      version,
      content,
      status,
      effectiveDate,
      author: req.user?.name
    }, req.user);

    // Log in Legal Audit Trail
    await ComplianceService.logLegalAudit(req.user?.id || null, 'DOCUMENT_VERSION_CREATED', 'LegalDocumentVersion', newVer.id, {
      slug: req.params.slug,
      version,
      status
    });

    res.json(newVer);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 7. GET /api/legal/admin/audit-logs – Přehled auditní stopy souhlasů
router.get('/api/legal/admin/audit-logs', requireAuth as any, requireRole('ADMIN') as any, requirePermission('system.logs') as any, async (_req, res) => {
  try {
    const logs = await ComplianceService.getLegalAuditLogs();
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// GDPR Compliance Center API Endpoints (Release 0.5.1)
router.post('/api/gdpr/consent-log', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { documentType, documentVersion, userId } = req.body;
    const authenticatedUserId = req.user?.id;
    if (!authenticatedUserId) return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });

    // Invariant: cannot log consent for another user
    if (userId && userId !== authenticatedUserId) {
      return res.status(403).json({ error: 'Přístup odepřen. Nelze zaznamenávat souhlas za cizího uživatele.' });
    }

    const targetUserId = authenticatedUserId;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || '';
    const prisma = getPrismaClient();
    if (prisma && (prisma as any).userConsentLog) {
      const log = await (prisma as any).userConsentLog.create({
        data: {
          userId: targetUserId,
          documentType: documentType || 'PRIVACY_POLICY',
          documentVersion: documentVersion || '0.5.1',
          ipAddress: ip,
          userAgent,
        },
      });
      return res.json({ success: true, log });
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/gdpr/sensitive-access', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { action, resource, userId } = req.body;
    const authenticatedUserId = req.user?.id;
    if (!authenticatedUserId) return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });

    // Invariant: cannot forge sensitive access log for another user
    if (userId && userId !== authenticatedUserId) {
      return res.status(403).json({ error: 'Přístup odepřen. Nelze zaznamenávat auditní záznam za cizího uživatele.' });
    }

    const targetUserId = authenticatedUserId;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const prisma = getPrismaClient();
    if (prisma && (prisma as any).sensitiveAccessLog) {
      const log = await (prisma as any).sensitiveAccessLog.create({
        data: {
          userId: targetUserId,
          action: action || 'VIEW_SENSITIVE_CASE',
          resource,
          ipAddress: ip,
        },
      });
      return res.json({ success: true, log });
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/gdpr/deletion-request', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, notes } = req.body;
    const authenticatedUserId = req.user?.id;
    if (!authenticatedUserId) return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });

    // Invariant: client-supplied userId must not target another user (IDOR prevention)
    if (userId && userId !== authenticatedUserId) {
      return res.status(403).json({ error: 'Přístup odepřen. Nelze žádat o výmaz cizího uživatelského účtu.' });
    }

    const targetUserId = authenticatedUserId;
    const prisma = getPrismaClient();
    if (prisma && (prisma as any).gdprDeletionRequest) {
      const request = await (prisma as any).gdprDeletionRequest.create({
        data: {
          userId: targetUserId,
          status: 'PENDING',
          notes: notes || 'Žádost uživatele o výmaz osobních údajů (Právo být zapomenut - Čl. 17 GDPR)',
        },
      });
      return res.json({ success: true, request });
    }
    res.json({ success: true, message: 'Žádost o výmaz byla zaznamenána.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/api/gdpr/deletion-requests', requireAuth as any, requireRole('ADMIN') as any, async (_req, res) => {
  try {
    const prisma = getPrismaClient();
    if (prisma && (prisma as any).gdprDeletionRequest) {
      const requests = await (prisma as any).gdprDeletionRequest.findMany({
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { requestedAt: 'desc' },
      });
      return res.json(requests);
    }
    res.json([]);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/api/gdpr/deletion-requests/:id', requireAuth as any, requireRole('ADMIN') as any, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const prisma = getPrismaClient();
    if (prisma && (prisma as any).gdprDeletionRequest) {
      const updated = await (prisma as any).gdprDeletionRequest.update({
        where: { id },
        data: {
          status: status || 'PROCESSING',
          completedAt: status === 'COMPLETED' ? new Date() : undefined,
          notes,
        },
      });
      return res.json(updated);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/api/gdpr/export-data', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const currentUserId = req.user?.id;
    const targetUserId = req.query.userId as string;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });
    }

    const isSelf = targetUserId === currentUserId || !targetUserId;
    const isAdmin = roleAtLeast(req.user?.role, 'ADMIN');

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ error: 'Přístup odepřen. Nemáte oprávnění stahovat data jiného uživatele.' });
    }

    const userId = targetUserId || currentUserId;
    const prisma = getPrismaClient();
    let userData: any = { userId, exportedAt: new Date().toISOString(), version: '0.5.1' };
    if (prisma) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { profile: true, cases: true, notes: true, children: true, events: true, documents: true },
      });
      if (user) userData.user = user;
      if ((prisma as any).userConsentLog) {
        userData.consentLogs = await (prisma as any).userConsentLog.findMany({ where: { userId } });
      }
      if ((prisma as any).sensitiveAccessLog) {
        userData.sensitiveAccessLogs = await (prisma as any).sensitiveAccessLog.findMany({ where: { userId } });
      }
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=gdpr-export-release-0.5.1-${userId}-${Date.now()}.json`);
    res.json(userData);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. AUDIT LOGS
router.get('/api/audit', requireAuth as any, requireRole('ADMIN') as any, async (req, res) => {
  try {
    const moduleFilter = req.query.module as string | undefined;
    const userFilter = req.query.user as string | undefined;
    const result = await AuditService.getLogsWithSource(moduleFilter, userFilter);
    res.json(result);
  } catch (err: any) {
    res.status(503).json({ error: err.message || 'Audit log nedostupný (UNKNOWN).' });
  }
});

router.post('/api/audit', auditRateLimiter, async (req: AuthenticatedRequest, res) => {
  try {
    const { action, module, details } = req.body;

    // Validate inputs to prevent spam and DB bloat
    if (!action || typeof action !== 'string' || action.length > 50) {
      return res.status(400).json({ error: 'Neplatná nebo příliš dlouhá akce (max 50 znaků).' });
    }
    if (!module || typeof module !== 'string' || module.length > 50) {
      return res.status(400).json({ error: 'Neplatný nebo příliš dlouhý modul (max 50 znaků).' });
    }
    if (!details || typeof details !== 'string' || details.length > 1000) {
      return res.status(400).json({ error: 'Neplatné nebo příliš dlouhé detaily (max 1000 znaků).' });
    }

    // Always use req.user (from parseAuthToken) if available, ignoring any client-provided user ID
    // to prevent spoofing. If not logged in, user is undefined (which is allowed for public errors like login failed).
    const log = await AuditService.recordLog(action, module, details, req.user, req.ip);
    res.json(log);
  } catch (err: any) {
    res.status(500).json({ error: 'Chyba při zápisu do audit logu.' });
  }
});

// 8. SYSTEM SETTINGS
// Systémová nastavení nejsou veřejná (můžou obsahovat e-maily
// schválených uživatelů i citlivé hodnoty) — jen ADMIN+.
const SENSITIVE_SETTING_KEY = /secret|token|password|passwd|api[_-]?key|private[_-]?key|credential|approved_users/i;

router.get('/api/settings', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  const settings = await SettingsService.getSettings();
  const isSuper = roleAtLeast((req.user as any)?.role, 'SUPER_ADMIN');
  res.json(isSuper ? settings : settings.map((s: any) =>
    SENSITIVE_SETTING_KEY.test(String(s.key)) ? { ...s, value: '[skryto]' } : s));
});

router.put('/api/settings/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    if ((key.startsWith('experimental.') || SENSITIVE_SETTING_KEY.test(key)) && !roleAtLeast((req.user as any)?.role, 'SUPER_ADMIN')) {
      return res.status(403).json({ error: 'Toto nastavení smí měnit jen SUPER_ADMIN.' });
    }
    const { value } = req.body;
    const setting = await SettingsService.updateSetting(key, value, req.user);
    res.json(setting);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// SEO routy: src/routes/seoRoutes.ts

export default router;
