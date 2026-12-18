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

router.get('/api/user/profile/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k tomuto profilu.' });
    }
    const profile = await UserDataService.getUserProfile(userId);
    if (!profile) return res.status(404).json({ error: 'Profil uživatele nenalezen.' });
    res.json(profile);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/user/profile/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k tomuto profilu.' });
    }
    const updated = await UserDataService.updateUserProfile(userId, req.body, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

// Password Change
router.post('/api/user/password', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, oldPassword, newPassword } = req.body;
    const targetId = userId || req.user?.id;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== targetId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k této operaci.' });
    }
    const result = await UserDataService.changePassword(targetId, oldPassword, newPassword, req.user);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// User Cases
router.get('/api/portal/cases/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k těmto případům.' });
    }
    const cases = await UserDataService.getCases(userId, req.user as any);
    res.json(cases);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/api/portal/cases', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.body.userId || req.user?.id;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění vytvořit případ pro jiného uživatele.' });
    }
    const created = await UserDataService.createCase(req.user as any, { ...req.body, userId });
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// User Children
router.get('/api/portal/children/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k těmto dětem.' });
    }
    const children = await UserDataService.getChildren(userId, req.user as any);
    res.json(children);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/api/portal/children', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.body.userId || req.user?.id;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění vytvořit dítě pro jiného uživatele.' });
    }
    const created = await UserDataService.createChild(req.user as any, { ...req.body, userId });
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/portal/children/:id', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const prismaClient = getPrismaClient();
    if (prismaClient) {
      const child = await (prismaClient as any).userChild.findUnique({ where: { id } });
      if (!child) return res.status(404).json({ error: 'Dítě nenalezeno.' });
      if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && child.userId !== req.user?.id) {
        return res.status(403).json({ error: 'Přístup odepřen. Tento záznam vám nepatří.' });
      }
    }
    const updated = await UserDataService.updateChild(req.user as any, id, req.body);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/portal/children/:id', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const prismaClient = getPrismaClient();
    if (prismaClient) {
      const child = await (prismaClient as any).userChild.findUnique({ where: { id } });
      if (!child) return res.status(404).json({ error: 'Dítě nenalezeno.' });
      if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && child.userId !== req.user?.id) {
        return res.status(403).json({ error: 'Přístup odepřen. Tento záznam vám nepatří.' });
      }
    }
    const success = await UserDataService.deleteChild(req.user as any, id);
    res.json({ success });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Document Pre-filling Engine
router.post('/api/portal/documents/autofill-preview', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { templateText } = req.body;
    const preview = await UserDataService.previewFilledDocument(req.user as any, templateText || '');
    res.json({ previewText: preview });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// User Notes
router.get('/api/portal/notes/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k těmto poznámkám.' });
    }
    const notes = await UserDataService.getNotes(userId, req.user as any);
    res.json(notes);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/api/portal/notes', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.body.userId || req.user?.id;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění vytvořit poznámku pro jiného uživatele.' });
    }
    const created = await UserDataService.createNote(req.user as any, { ...req.body, userId });
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/portal/notes/:id', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const prismaClient = getPrismaClient();
    if (prismaClient) {
      const note = await (prismaClient as any).userNote.findUnique({ where: { id } });
      if (!note) return res.status(404).json({ error: 'Poznámka nenalezena.' });
      if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && note.userId !== req.user?.id) {
        return res.status(403).json({ error: 'Přístup odepřen. Tento záznam vám nepatří.' });
      }
    }
    const deleted = await UserDataService.deleteNote(id, req.user as any);
    res.json({ success: deleted });
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

// User Documents
router.get('/api/portal/documents/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k těmto dokumentům.' });
    }
    const docs = await UserDataService.getDocuments(userId, req.user as any);
    res.json(docs);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/api/portal/documents', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.body.userId || req.user?.id;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění vytvořit dokument pro jiného uživatele.' });
    }
    const created = await UserDataService.createDocument(req.user as any, { ...req.body, userId });
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// User Calendar Events
router.get('/api/portal/events/:userId', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId } = req.params;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění k těmto událostem.' });
    }
    const events = await UserDataService.getEvents(userId, req.user as any);
    res.json(events);
  } catch (err: any) {
    res.status(403).json({ error: err.message });
  }
});

router.post('/api/portal/events', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = req.body.userId || req.user?.id;
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'SUPER_ADMIN' && req.user?.id !== userId) {
      return res.status(403).json({ error: 'Nemáte oprávnění vytvořit událost pro jiného uživatele.' });
    }
    const created = await UserDataService.createEvent(req.user as any, { ...req.body, userId });
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 2. CONTENT & TEXTS

export default router;
