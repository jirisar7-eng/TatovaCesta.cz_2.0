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

router.get('/api/pracovnici/pending', requireAuth as any, requireRole('MODERATOR') as any, async (_req, res) => {
  try {
    const list = await subjektService.getPendingPracovnici();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Chyba při načítání pending pracovníků' });
  }
});

router.get('/api/pracovnici', requireAuth as any, requireRole('MODERATOR') as any, async (_req, res) => {
  try {
    const list = await subjektService.getAllPracovnici();
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: 'Chyba při načítání pracovníků' });
  }
});

router.post('/api/pracovnici', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { subjektId, jmeno, pozice, telefon, email, kancelar, status, createdById } = req.body;
    if (!subjektId || !jmeno) {
      return res.status(400).json({ error: 'Chybí subjektId nebo jméno' });
    }

    // Role check: only MODERATOR, ADMIN or SUPER_ADMIN can create approved workers directly.
    // Regular authenticated users must suggest with status PENDING.
    const hasModeratorRole = req.user && (
      req.user.role === 'MODERATOR' ||
      req.user.role === 'ADMIN' ||
      req.user.role === 'SUPER_ADMIN'
    );
    const finalStatus = hasModeratorRole ? (status || 'APPROVED') : 'PENDING';
    const finalCreatedById = req.user?.id || createdById;

    const created = await subjektService.addPracovnik({
      subjektId,
      jmeno,
      pozice,
      telefon,
      email,
      kancelar,
      status: finalStatus,
      createdById: finalCreatedById,
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Chyba při přidávání pracovníka' });
  }
});

router.patch('/api/pracovnici/:id/status', requireAuth as any, requireRole('MODERATOR') as any, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ error: 'Neplatný status' });
    }
    const updated = await subjektService.updatePracovnikStatus(req.params.id, status);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Chyba při změně statusu pracovníka' });
  }
});

router.delete('/api/pracovnici/:id', requireAuth as any, requireRole('MODERATOR') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;

    // Zjistit existenci a údaje pracovníka pro audit
    const prac = await prisma.pracovnik.findUnique({
      where: { id },
      include: { subjekt: true }
    });

    if (!prac) {
      return res.status(404).json({ error: 'Pracovník nebyl nalezen' });
    }

    await subjektService.deletePracovnik(id);

    // Audit log
    dbStore.logAudit(
      'WORKER_DELETED',
      'ADMIN',
      `Odstraněn pracovník ${prac.jmeno} (Subjekt: ${prac.subjekt?.name || 'Neznámý'})`,
      req.user
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Chyba při mazání pracovníka' });
  }
});

export default router;
