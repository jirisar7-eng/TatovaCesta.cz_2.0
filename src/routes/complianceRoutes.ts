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
import { PasskeyService } from '../services/passkeyService.ts';
import { TotpService } from '../services/totpService.ts';
import { getDns, addDns, deleteDns } from '../controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from '../db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from '../middleware/authMiddleware';
import { sendHeartbeat, controlConfigured } from '../services/synthesisControlClient';
import { cookieOptions, authRateLimiter, auditRateLimiter, publicWriteRateLimiter } from './sharedServerHelpers';
import { resolveConsentTargetUserId } from '../utils/consentTarget';

const router = express.Router();

router.get('/api/compliance/docs', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const docs = await ComplianceService.getDocs();
    res.json(docs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/compliance/docs/public', async (req, res) => {
  try {
    const registeredKeys = [
      'terms',
      'gdpr',
      'cookies',
      'legal',
      'volunteer_code',
      'ai_statement',
      'dohoda-o-spolupraci'
    ];
    const docs = await Promise.all(
      registeredKeys.map((key) => ComplianceService.getPublishedDoc(key))
    );
    const publishedDocs = docs
      .filter((d): d is NonNullable<typeof d> => d !== null && d.status === 'PUBLISHED')
      .map((d) => ({
        id: d.id,
        key: d.key,
        title: d.title,
        type: d.type,
        version: d.version,
        effectiveDate: d.effectiveDate,
        status: d.status,
      }));
    res.json(publishedDocs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/compliance/docs/public/:slugOrKey', async (req, res) => {
  try {
    const doc = await ComplianceService.getPublishedDoc(req.params.slugOrKey);
    if (!doc) {
      return res.status(404).json({ error: 'Právní dokument nenalezen.' });
    }
    res.json(doc);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/compliance/docs/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const doc = await ComplianceService.getDocByKey(req.params.key);
    if (!doc) {
      return res.status(404).json({ error: 'Dokument nenalezen.' });
    }
    res.json(doc);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Legal Pack 2.0 Admin Preview Endpoints (STRICT ADMIN ONLY)
router.get('/api/compliance/drafts', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const drafts = await ComplianceService.getAllDraftsPreview();
    res.json(drafts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/compliance/drafts/preview/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const draft = await ComplianceService.getDraftPreview(req.params.key);
    if (!draft) {
      return res.status(404).json({ error: 'Koncept Legal Pack 2.0 nenalezen.' });
    }
    res.json(draft);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/compliance/docs', requireAuth as any, requireRole('ADMIN') as any, requirePermission('legal.edit') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const created = await ComplianceService.createDoc(req.body, req.user);
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/compliance/docs/:key', requireAuth as any, requireRole('ADMIN') as any, requirePermission('legal.edit') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const { title, content, version, type, description } = req.body;

    if (content && version) {
      const doc = await ComplianceService.updateDoc(key, title || '', content, version, req.user);
      return res.json(doc);
    }

    const updated = await ComplianceService.updateDocMetadata(key, { title, type, description }, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/compliance/docs/:key/versions', requireAuth as any, requireRole('ADMIN') as any, requirePermission('legal.edit') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const newVer = await ComplianceService.createVersion(key, req.body, req.user);
    res.json(newVer);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/api/compliance/versions/:versionId/preflight', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const preflight = await ComplianceService.preflightPublication(req.params.versionId);
    res.json(preflight);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/compliance/docs/:key/prepare-draft', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const draftId = await ComplianceService.prepareDraftForPublication(req.params.key);
    res.json({ id: draftId });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/compliance/versions/:versionId/publish', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const published = await ComplianceService.publishVersion(req.params.versionId, req.user);
    res.json(published);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/compliance/versions/:versionId/deactivate', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const deactivated = await ComplianceService.deactivateVersion(req.params.versionId, req.user);
    res.json(deactivated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/compliance/volunteer-agreement/sign', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { contractId, timestamp, volunteerName, birthDate, address, email, userId, signatureText, auditHash } = req.body;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';

    // Record consent in compliance service
    // Podpis vyžaduje přihlášení (requireAuth); podepsat lze jen za sebe.
    const targetUserId = resolveConsentTargetUserId(req.user, userId);
    if (!targetUserId) {
      return res.status(401).json({ error: 'Pro podepsání dohody se musíte přihlásit.' });
    }
    const consent = await ComplianceService.recordConsent(
      targetUserId,
      'dohoda-o-spolupraci',
      '1.0',
      'ACCEPTED',
      email || req.user?.email,
      ip
    );

    console.log(`[Volunteer Agreement Signed] ID: ${contractId}`); // bez osobních údajů do logu

    res.json({
      success: true,
      message: 'Dohoda byla úspěšně podepsána a uložena.',
      contractId,
      timestamp,
      auditHash,
      consent,
    });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Chyba při podepisování dohody.' });
  }
});

router.post('/api/compliance/volunteer-codex/sign', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { documentVersion, userId, signatureText, auditHash } = req.body;
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const targetUserId = resolveConsentTargetUserId(req.user, userId);
    if (!targetUserId) {
      return res.status(401).json({ error: 'Pro podepsání kodexu se musíte přihlásit.' });
    }

    const prisma = getPrismaClient();
    if (prisma && (prisma as any).volunteerCodexAgreement) {
      await (prisma as any).volunteerCodexAgreement.upsert({
        where: {
          userId_documentVersion: {
            userId: targetUserId,
            documentVersion: documentVersion || '1.0',
          },
        },
        update: {
          agreedAt: new Date(),
          ipAddress: ip,
        },
        create: {
          userId: targetUserId,
          documentVersion: documentVersion || '1.0',
          agreedAt: new Date(),
          ipAddress: ip,
        },
      });
    }

    await ComplianceService.recordConsent(
      targetUserId,
      'volunteer_code',
      documentVersion || '1.0',
      'ACCEPTED',
      req.user?.email,
      ip
    );

    console.log(`[Volunteer Codex Signed] Version: ${documentVersion || '1.0'}`); // bez podpisu do logu

    res.json({
      success: true,
      message: 'Dobrovolnický kodex byl úspěšně podepsán a uložen.',
      documentVersion: documentVersion || '1.0',
      agreedAt: new Date().toISOString(),
      auditHash,
    });
  } catch (err: any) {
    console.error('Error signing volunteer codex:', err);
    res.status(400).json({ error: err.message || 'Chyba při podepisování kodexu.' });
  }
});

router.get('/api/compliance/volunteer-codex/status/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user?.id;

    if (!currentUserId) {
      return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });
    }

    const isSelf = userId === currentUserId;
    const isAdmin = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';

    if (!isSelf && !isAdmin) {
      return res.status(403).json({ error: 'Přístup odepřen. Nemáte oprávnění k zobrazení stavu kodexu jiného uživatele.' });
    }

    const prisma = getPrismaClient();
    let signed = false;
    if (prisma && (prisma as any).volunteerCodexAgreement) {
      const agreement = await (prisma as any).volunteerCodexAgreement.findFirst({
        where: { userId, documentVersion: '1.0' },
      });
      if (agreement) signed = true;
    }
    res.json({ signed });
  } catch (err) {
    res.json({ signed: false });
  }
});

// ------------------------------------------------------
// PUCK EDITOR POLL & FORM API ENDPOINTS
// ------------------------------------------------------
const inMemoryPollVotes: Array<{ id: string; pollId: string; optionIndex: number; ipAddress?: string; userId?: string; createdAt: Date }> = [];
const inMemoryFormSubmissions: Array<{ id: string; formId: string; formName: string; dataJson: string; createdAt: Date }> = [];

// Poll Vote endpoint
const handlePollVote = async (req: any, res: any) => {
  try {
    const { pollId, optionIndex } = req.body || {};
    if (typeof pollId !== 'string' || !pollId || pollId.length > 128 ||
        !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex > 99) {
      return res.status(400).json({ error: 'Chybí pollId nebo optionIndex' });
    }
    // req.ip respektuje trust proxy; surová X-Forwarded-For hlavička
    // jde podvrhnout a obcházet tím limity i statistiky.
    const ipAddress = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const userId = req.user?.id || null;

    const prisma = getPrismaClient();
    if (prisma && (prisma as any).pollVote) {
      await (prisma as any).pollVote.create({
        data: {
          pollId,
          optionIndex,
          ipAddress,
          userId,
        },
      });
    } else {
      inMemoryPollVotes.push({
        id: `vote-${Date.now()}-${crypto.randomUUID()}`,
        pollId,
        optionIndex,
        ipAddress,
        userId: userId || undefined,
        createdAt: new Date(),
      });
    }

    // Calculate updated poll results
    let votes: Array<{ optionIndex: number }> = [];
    if (prisma && (prisma as any).pollVote) {
      votes = await (prisma as any).pollVote.findMany({
        where: { pollId },
        select: { optionIndex: true },
      });
    } else {
      votes = inMemoryPollVotes.filter((v) => v.pollId === pollId);
    }

    const totalVotes = votes.length;
    const optionCounts: Record<number, number> = {};
    votes.forEach((v) => {
      optionCounts[v.optionIndex] = (optionCounts[v.optionIndex] || 0) + 1;
    });

    res.json({
      success: true,
      pollId,
      totalVotes,
      optionCounts,
    });
  } catch (err: any) {
    console.error('Error recording poll vote:', err);
    res.status(500).json({ error: err.message || 'Chyba při hlasování v anketě.' });
  }
};

router.post('/api/polls/vote', publicWriteRateLimiter as any, handlePollVote);
router.post('/api/puck/poll/vote', publicWriteRateLimiter as any, handlePollVote);

// Get Poll Results endpoint
const handleGetPollStats = async (req: any, res: any) => {
  try {
    const { pollId } = req.params;
    const prisma = getPrismaClient();
    let votes: Array<{ optionIndex: number }> = [];

    if (prisma && (prisma as any).pollVote) {
      votes = await (prisma as any).pollVote.findMany({
        where: { pollId },
        select: { optionIndex: true },
      });
    } else {
      votes = inMemoryPollVotes.filter((v) => v.pollId === pollId);
    }

    const totalVotes = votes.length;
    const optionCounts: Record<number, number> = {};
    votes.forEach((v) => {
      optionCounts[v.optionIndex] = (optionCounts[v.optionIndex] || 0) + 1;
    });

    res.json({
      pollId,
      totalVotes,
      optionCounts,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při načítání anketních dat.' });
  }
};

router.get('/api/polls/:pollId', handleGetPollStats);
router.get('/api/puck/poll/:pollId', handleGetPollStats);

// Form Submission endpoint
const handleFormSubmit = async (req: any, res: any) => {
  try {
    const { formId, formName, dataJson } = req.body || {};
    if (typeof formId !== 'string' || !formId || formId.length > 128) {
      return res.status(400).json({ error: 'Chybí formId' });
    }

    const jsonString = typeof dataJson === 'string' ? dataJson : JSON.stringify(dataJson || {});
    if (jsonString.length > 64 * 1024) {
      return res.status(413).json({ error: 'Formulář je příliš velký.' });
    }
    const nameStr = (typeof formName === 'string' && formName.trim()) ? formName.trim().slice(0, 200) : 'Formulář na stránce';

    const prisma = getPrismaClient();
    let createdRecordId = '';

    if (prisma && (prisma as any).formSubmission) {
      const created = await (prisma as any).formSubmission.create({
        data: {
          formId,
          formName: nameStr,
          dataJson: jsonString,
        },
      });
      createdRecordId = created.id;
    } else {
      const newId = `submission-${Date.now()}-${crypto.randomUUID()}`;
      inMemoryFormSubmissions.push({
        id: newId,
        formId,
        formName: nameStr,
        dataJson: jsonString,
        createdAt: new Date(),
      });
      createdRecordId = newId;
    }

    res.json({
      success: true,
      id: createdRecordId,
      message: 'Formulář byl úspěšně odoslán.',
    });
  } catch (err: any) {
    console.error('Error recording form submission:', err);
    res.status(500).json({ error: err.message || 'Chyba při odesílání formuláře.' });
  }
};

router.post('/api/forms/submit', publicWriteRateLimiter as any, handleFormSubmit);
router.post('/api/puck/form/submit', publicWriteRateLimiter as any, handleFormSubmit);

router.get('/api/forms/submissions', requireAuth as any, requireRole('ADMIN') as any, async (req: any, res: any) => {
  try {
    const prisma = getPrismaClient();
    if (prisma && (prisma as any).formSubmission) {
      const submissions = await (prisma as any).formSubmission.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return res.json(submissions);
    }
    res.json(inMemoryFormSubmissions);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


router.post('/api/compliance/consent', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, docKey, docVersion, status } = req.body;
    const targetUserId = resolveConsentTargetUserId(req.user, userId);
    if (!targetUserId) {
      return res.status(400).json({ error: 'ID uživatele je povinné.' });
    }
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '127.0.0.1';
    const consent = await ComplianceService.recordConsent(targetUserId, docKey, docVersion, status || 'ACCEPTED', req.user?.email, ip);
    res.json(consent);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/api/compliance/consent', requireAuth as any, requireRole('ADMIN') as any, async (req, res) => {
  try {
    const userId = req.query.userId as string | undefined;
    const docKey = req.query.docKey as string | undefined;
    const consents = await ComplianceService.getConsents(userId, docKey);
    res.json(consents);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/compliance/consent/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const currentUserId = req.user?.id;
  const targetUserId = req.params.userId;

  if (!currentUserId) {
    return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });
  }

  const isSelf = targetUserId === currentUserId;
  const isAdmin = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';

  if (!isSelf && !isAdmin) {
    return res.status(403).json({ error: 'Přístup odepřen. Nemáte oprávnění k zobrazení souhlasů jiného uživatele.' });
  }

  const consents = await ComplianceService.getUserConsents(targetUserId);
  res.json(consents);
});

// --- NEW COMPLIANCE SYSTEM API ENDPOINTS (Táta má právo / Synthesis OS) ---

// 1. GET /api/legal/documents – Seznam aktuálních platných dokumentů

export default router;
