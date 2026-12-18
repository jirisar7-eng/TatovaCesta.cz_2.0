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
import { cookieOptions, authRateLimiter, auditRateLimiter } from './sharedServerHelpers';

const router = express.Router();

router.get('/api/incidents', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const p = prisma;
    if (!isPrismaAvailable() || !p) {
      return res.status(503).json({ error: 'Databáze není dostupná.' });
    }
    const userId = (req.user as any).id;
    const category = req.query.category as string | undefined;

    const incidentDelegate = (p as any).incidentRecord || (p as any).IncidentRecord;
    if (incidentDelegate) {
      const whereClause: any = { userId };
      if (category) whereClause.category = category;
      const incidents = await incidentDelegate.findMany({
        where: whereClause,
        orderBy: { date: 'desc' }
      });
      return res.json({ success: true, data: incidents });
    }

    res.json({ success: true, data: [] });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při načítání incidentů.' });
  }
});

router.post('/api/incidents', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const p = prisma;
    if (!isPrismaAvailable() || !p) {
      return res.status(503).json({ error: 'Databáze není dostupná.' });
    }
    const userId = (req.user as any).id;
    const { title, description, date, category } = req.body;

    const incidentDelegate = (p as any).incidentRecord || (p as any).IncidentRecord;
    if (incidentDelegate) {
      const created = await incidentDelegate.create({
        data: {
          userId,
          title: title || 'Předání dítěte',
          description: description || '',
          date: date ? new Date(date) : new Date(),
          category: category || 'handover',
        }
      });
      return res.status(201).json({ success: true, data: created });
    }

    res.status(201).json({ success: true, data: { id: `inc_${Date.now()}`, userId, title, description, category, date: new Date() } });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při vytváření záznamu.' });
  }
});

router.delete('/api/incidents/:id', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const p = prisma;
    if (!isPrismaAvailable() || !p) {
      return res.status(503).json({ error: 'Databáze není dostupná.' });
    }
    const userId = (req.user as any).id;
    const { id } = req.params;

    const incidentDelegate = (p as any).incidentRecord || (p as any).IncidentRecord;
    if (incidentDelegate) {
      const existing = await incidentDelegate.findFirst({
        where: { id, userId }
      });
      if (!existing) {
        return res.status(404).json({ error: 'Záznam nebyl nalezen nebo k němu nemáte přístup.' });
      }
      await incidentDelegate.delete({ where: { id } });
      return res.json({ success: true });
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při mazání záznamu.' });
  }
});

// --- CASE FILES (OSOBNÍ SPIS) ENDPOINTS ---
router.get('/api/case-files', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const p = prisma;
    if (!isPrismaAvailable() || !p) {
      return res.status(503).json({ error: 'Databáze není dostupná.' });
    }
    const userId = (req.user as any).id;
    const category = req.query.category as string | undefined;

    const caseFileDelegate = (p as any).caseFile || (p as any).CaseFile;
    if (caseFileDelegate) {
      const whereClause: any = { userId };
      if (category) whereClause.category = category;
      const files = await caseFileDelegate.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' }
      });
      return res.json({ success: true, data: files });
    }

    res.json({ success: true, data: [] });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při načítání spisu.' });
  }
});

router.post('/api/case-files', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const p = prisma;
    if (!isPrismaAvailable() || !p) {
      return res.status(503).json({ error: 'Databáze není dostupná.' });
    }
    const userId = (req.user as any).id;
    const { title, category, content, fileUrl } = req.body;

    if (!title || (!content && !fileUrl)) {
      return res.status(400).json({ error: 'Chybí název nebo obsah spisu.' });
    }

    const caseFileDelegate = (p as any).caseFile || (p as any).CaseFile;
    if (caseFileDelegate) {
      const created = await caseFileDelegate.create({
        data: {
          userId,
          title,
          category: category || 'agreement',
          content: content || '',
          fileUrl: fileUrl || null
        }
      });
      return res.status(201).json({ success: true, data: created });
    }

    res.status(201).json({ success: true, data: { id: `cf_${Date.now()}`, userId, title, category, content, createdAt: new Date() } });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při uložení do spisu.' });
  }
});

router.delete('/api/case-files/:id', requireAuth as any, async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const p = prisma;
    if (!isPrismaAvailable() || !p) {
      return res.status(503).json({ error: 'Databáze není dostupná.' });
    }
    const userId = (req.user as any).id;
    const { id } = req.params;

    const caseFileDelegate = (p as any).caseFile || (p as any).CaseFile;
    if (caseFileDelegate) {
      const existing = await caseFileDelegate.findFirst({
        where: { id, userId }
      });
      if (!existing) {
        return res.status(404).json({ error: 'Záznam nebyl nalezen nebo k němu nemáte přístup.' });
      }
      await caseFileDelegate.delete({ where: { id } });
      return res.json({ success: true });
    }

    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při mazání ze spisu.' });
  }
});

export default router;
