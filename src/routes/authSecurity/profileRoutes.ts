import { getClearCookieOptions } from '../../utils/cookieUtils';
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
import { sendWelcomeEmail, sendPasswordResetEmail, sendAccountDeletedEmail, sendQuickCreateEmail } from '../../services/emailService.ts';
import { getMailcowMailboxes, createMailcowMailbox, deleteMailcowMailbox, updateMailcowPassword, checkMailcowHealth, getMailcowDomains } from '../../services/mailcowService.ts';
import { AuthService } from '../../services/authService.ts';
import { TextService } from '../../services/textService.ts';
import { ThemeService } from '../../services/themeService.ts';
import { ModuleService } from '../../services/moduleService.ts';
import { CmsService } from '../../services/cmsService.ts';
import { StudyService } from '../../services/studyService.ts';
import { MinioStorageService } from '../../services/minioStorageService.ts';
import { ClamAvService } from '../../services/clamAvService.ts';
import { ComplianceService } from '../../services/complianceService.ts';
import { AuditService } from '../../services/auditService.ts';
import { BrandingService } from '../../services/brandingService.ts';
import { sanitizeSvg } from '../../utils/svgSanitizer.ts';
import { SettingsService } from '../../services/settingsService.ts';
import { seedDatabaseIfEmpty, ensureSuperAdminAccount } from '../../services/seedService.ts';
import { ensureAcademyContentSeed } from '../../services/academySeed.ts';
import { aiModelRegistry } from '../../services/ai/aiModelRegistry.ts';
import { ensureAllModulePagesExist, convertAllPagesToPuck } from '../../services/PageService.ts';
import { seedSystemTemplates } from '../../services/templateService';
import { UserDataService } from '../../services/userDataService.ts';
import { GithubPublisherService } from '../../services/githubPublisherService.ts';
import { EsbirkaService } from '../../services/EsbirkaService.ts';
import { EsbirkaScheduler } from '../../services/esbirka/EsbirkaScheduler.ts';
import { EsbirkaLegalRepository } from '../../services/esbirka/EsbirkaLegalRepository.ts';
import { subjektService } from '../../services/subjektService.ts';
import { dbStore } from '../../services/dbStore.ts';
import { StateAdminHubService } from '../../services/stateAdmin/StateAdminHubService.ts';
import { OAuthService } from '../../services/oauthService.ts';
import { linkedAccountsFromSources, oauthEmailField, oauthIdField } from '../../services/oauthLinkedAccounts.ts';
import { PasskeyService } from '../../services/passkeyService.ts';
import { TotpService } from '../../services/totpService.ts';
import { getDns, addDns, deleteDns } from '../../controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from '../../db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from '../../middleware/authMiddleware';
import { sendHeartbeat, controlConfigured } from '../../services/synthesisControlClient';
import { cookieOptions, authRateLimiter, auditRateLimiter } from '../sharedServerHelpers';

const router = express.Router();

router.get('/api/auth/accounts', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const userId = (req.user as any).id;
    let dbUser: any = null;
    if (isPrismaAvailable()) dbUser = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, googleId: true, googleEmail: true, microsoftId: true, microsoftEmail: true } as any });
    const accounts = linkedAccountsFromSources(dbUser || req.user, dbStore.accounts.filter(a => a.userId === userId));
    res.json({ success: true, accounts });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Nelze načíst seznam propojených účtů.' });
  }
});

router.delete('/api/auth/accounts/:provider', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const provider = req.params.provider;
    if (provider !== 'google' && provider !== 'microsoft') return res.status(400).json({ error: 'Nepodporovaný poskytovatel.' });
    const userId = (req.user as any).id;
    let removed = false;
    if (isPrismaAvailable()) {
      const current: any = await prisma.user.findUnique({ where: { id: userId }, select: { [oauthIdField(provider)]: true } as any });
      if (current?.[oauthIdField(provider)]) {
        await prisma.user.update({ where: { id: userId }, data: { [oauthIdField(provider)]: null, [oauthEmailField(provider)]: null } as any });
        removed = true;
      }
    }
    const idx = dbStore.accounts.findIndex(a => a.userId === userId && a.provider === provider);
    if (idx !== -1) { dbStore.accounts.splice(idx, 1); removed = true; }
    if (!removed) return res.status(404).json({ error: 'Propojený účet nebyl nalezen.' });
    dbStore.logAudit('OAUTH_ACCOUNT_UNLINKED', 'AUTH', `Účet ${provider} byl úspěšně odpojen.`, req.user);
    return res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Nelze odpojit propojený účet.' });
  }
});

router.put('/api/users/me/preferences', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const prefs = await UserDataService.updateUserPreferences(req.user.id, req.body, req.user);
    res.json({ preferences: prefs });
  } catch (err) {
    console.error('Error saving preferences', err);
    res.status(500).json({ error: 'Chyba při ukládání nastavení vzhledu' });
  }
});

router.get('/api/users/me', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (req.user?.id) {
    try {
      const fullProfile = await UserDataService.getUserProfile(req.user.id);
      if (fullProfile) {
        return res.json({ user: { ...fullProfile.user, profile: fullProfile.profile }, profile: fullProfile.profile });
      }
    } catch (err) {
      console.warn('Error fetching full profile in /api/users/me:', err);
    }
  }
  res.json({ user: req.user, profile: (req.user as any)?.profile || null });
});

router.get('/api/profile', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (req.user?.id) {
    try {
      const fullProfile = await UserDataService.getUserProfile(req.user.id);
      if (fullProfile) {
        return res.json({ user: { ...fullProfile.user, profile: fullProfile.profile }, profile: fullProfile.profile });
      }
    } catch (err) {
      console.warn('Error fetching full profile in /api/profile:', err);
    }
  }
  res.json({ user: req.user, profile: (req.user as any)?.profile || null });
});

router.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
  if (req.session && req.session.destroy) {
    req.session.destroy();
  }
  res.clearCookie('token', getClearCookieOptions(false));
  res.clearCookie('token', getClearCookieOptions(true));
  res.clearCookie('pending_mfa_user', getClearCookieOptions(false));
  res.clearCookie('pending_mfa_user', getClearCookieOptions(true));
  res.clearCookie('passkey_auth_challenge', getClearCookieOptions(false));
  res.clearCookie('passkey_auth_challenge', getClearCookieOptions(true));
  res.clearCookie('passkey_reg_challenge', getClearCookieOptions(false));
  res.clearCookie('passkey_reg_challenge', getClearCookieOptions(true));
  res.clearCookie('google_oauth_state', getClearCookieOptions(false));
  res.clearCookie('google_oauth_state', getClearCookieOptions(true));
  res.clearCookie('microsoft_oauth_state', getClearCookieOptions(false));
  res.clearCookie('microsoft_oauth_state', getClearCookieOptions(true));
  res.clearCookie('oauth_return_url', getClearCookieOptions(false));
  res.clearCookie('oauth_return_url', getClearCookieOptions(true));

  res.json({ success: true, message: 'Uživatel byl úspěšně odhlášen.' });
});

// 2FA TOTP API Endpoints
router.post('/api/auth/2fa/generate', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Uživatel není přihlášen.' });
    }
    const secretData = TotpService.generateSecret(user.email);
    const qrCodeUrl = await TotpService.generateQrCodeDataUrl(secretData.otpauthUrl || '');

    // Hash backup codes before storing for security (P0-7)
    const hashedBackupCodes = secretData.backupCodes.map(c => TotpService.hashBackupCode(c));

    // Save secret and backup codes to DB
    if (getPrismaClient()) {
      try {
        await getPrismaClient().user.update({
          where: { id: user.id },
          data: {
            totpTempSecret: secretData.base32,
            totpBackupCodes: hashedBackupCodes,
          },
        });
      } catch (prismaErr) {
        console.warn('[2FA Generate] Prisma update failed:', prismaErr);
      }
    }

    // Sync to dbStore
    const dbUserSync = dbStore.users.find(u => u.id === user.id);
    if (dbUserSync) {
      dbUserSync.totpTempSecret = secretData.base32;
      dbUserSync.totpBackupCodes = hashedBackupCodes;
    }

    res.json({
      qrCode: qrCodeUrl,
      secret: secretData.base32,
      backupCodes: secretData.backupCodes, // Plain backup codes returned ONLY ONCE during generation
    });
  } catch (err: any) {
    console.error('Chyba při generování 2FA:', err);
    res.status(500).json({ error: 'Chyba při generování 2FA.' });
  }
});

export default router;
