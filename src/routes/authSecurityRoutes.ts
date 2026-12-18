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

router.post('/api/auth/passkey/register/options', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    console.log('[Passkey Register] Požadavek přijat pro uživatele:', req.user?.id);
    console.log('[Passkey Register] Generuji options pro host:', req.headers.host);

    const user = req.user as any;
    const existingPasskeys = isPrismaAvailable()
      ? await prisma.passkey.findMany({ where: { userId: user.id } })
      : (dbStore.passkeys ? dbStore.passkeys.filter((p: any) => p.userId === user.id) : []);

    const credentialIds = existingPasskeys.map((p: any) => p.credentialId);
    const options = await PasskeyService.generateRegOptions(
      user.id,
      user.email,
      user.name,
      req.headers.host || 'localhost:3000',
      credentialIds
    );

    res.cookie('passkey_reg_challenge', options.challenge, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      signed: true,
      maxAge: 5 * 60 * 1000,
    });

    res.json(options);
  } catch (error: any) {
    console.error('[Passkey Register ERROR]:', error);
    res.status(500).json({ error: error.message || 'Nelze vygenerovat nastavení pro Passkey registraci.' });
  }
});

// Also support alias route if requested
router.post('/api/auth/passkey/register-options', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    console.log('[Passkey Register] Požadavek přijat pro uživatele:', req.user?.id);
    console.log('[Passkey Register] Generuji options pro host:', req.headers.host);

    const user = req.user as any;
    const existingPasskeys = isPrismaAvailable()
      ? await prisma.passkey.findMany({ where: { userId: user.id } })
      : (dbStore.passkeys ? dbStore.passkeys.filter((p: any) => p.userId === user.id) : []);

    const credentialIds = existingPasskeys.map((p: any) => p.credentialId);
    const options = await PasskeyService.generateRegOptions(
      user.id,
      user.email,
      user.name,
      req.headers.host || 'localhost:3000',
      credentialIds
    );

    res.cookie('passkey_reg_challenge', options.challenge, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      signed: true,
      maxAge: 5 * 60 * 1000,
    });

    res.json(options);
  } catch (error: any) {
    console.error('[Passkey Register ERROR]:', error);
    res.status(500).json({ error: error.message || 'Nelze vygenerovat nastavení pro Passkey registraci.' });
  }
});

router.post('/api/auth/passkey/register/verify', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    console.log('[Passkey Register Verify] Požadavek přijat pro uživatele:', req.user?.id);
    const user = req.user as any;
    const expectedChallenge = req.signedCookies.passkey_reg_challenge;
    res.clearCookie('passkey_reg_challenge');

    if (!expectedChallenge) {
      return res.status(400).json({ error: 'Chyba zabezpečení: Platnost výzvy vypršela nebo chybí.' });
    }

    const verification = await PasskeyService.verifyRegResponse(
      req.body,
      expectedChallenge,
      req.headers.host || 'localhost:3000',
      req.protocol
    );

    if (verification.verified && verification.registrationInfo) {
      const { credential } = verification.registrationInfo;
      const { id, publicKey, counter, transports } = credential;

      const publicKeyBuffer = Buffer.from(publicKey);
      const transportsStr = transports ? (Array.isArray(transports) ? JSON.stringify(transports) : String(transports)) : null;

      if (isPrismaAvailable()) {
        await prisma.passkey.create({
          data: {
            userId: user.id,
            credentialId: id,
            publicKey: publicKeyBuffer,
            counter: BigInt(counter || 0),
            name: req.body.name || 'Můj Passkey',
            transports: transportsStr,
          }
        });
      } else {
        if (!dbStore.passkeys) dbStore.passkeys = [];
        dbStore.passkeys.push({
          id: 'pk-' + Date.now(),
          userId: user.id,
          credentialId: id,
          publicKey: publicKeyBuffer,
          counter: BigInt(counter || 0),
          name: req.body.name || 'Můj Passkey',
          transports: transportsStr,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      dbStore.logAudit('PASSKEY_REGISTER_SUCCESS', 'AUTH', `Nový klíč zaregistrován úspěšně: ${req.body.name || 'Můj Passkey'}`, user);
      return res.json({ success: true });
    }

    res.status(400).json({ error: 'Ověření klíče selhalo.' });
  } catch (error: any) {
    console.error('[Passkey Register ERROR]:', error);
    res.status(500).json({ error: error.message || 'Ověření klíče selhalo.' });
  }
});

// Also support alias route for register-verify if called
router.post('/api/auth/passkey/register-verify', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    console.log('[Passkey Register Verify] Požadavek přijat pro uživatele:', req.user?.id);
    const user = req.user as any;
    const expectedChallenge = req.signedCookies.passkey_reg_challenge;
    res.clearCookie('passkey_reg_challenge');

    if (!expectedChallenge) {
      return res.status(400).json({ error: 'Chyba zabezpečení: Platnost výzvy vypršela nebo chybí.' });
    }

    const verification = await PasskeyService.verifyRegResponse(
      req.body,
      expectedChallenge,
      req.headers.host || 'localhost:3000',
      req.protocol
    );

    if (verification.verified && verification.registrationInfo) {
      const { credential } = verification.registrationInfo;
      const { id, publicKey, counter, transports } = credential;

      const publicKeyBuffer = Buffer.from(publicKey);
      const transportsStr = transports ? (Array.isArray(transports) ? JSON.stringify(transports) : String(transports)) : null;

      if (isPrismaAvailable()) {
        await prisma.passkey.create({
          data: {
            userId: user.id,
            credentialId: id,
            publicKey: publicKeyBuffer,
            counter: BigInt(counter || 0),
            name: req.body.name || 'Můj Passkey',
            transports: transportsStr,
          }
        });
      } else {
        if (!dbStore.passkeys) dbStore.passkeys = [];
        dbStore.passkeys.push({
          id: 'pk-' + Date.now(),
          userId: user.id,
          credentialId: id,
          publicKey: publicKeyBuffer,
          counter: BigInt(counter || 0),
          name: req.body.name || 'Můj Passkey',
          transports: transportsStr,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }

      dbStore.logAudit('PASSKEY_REGISTER_SUCCESS', 'AUTH', `Nový klíč zaregistrován úspěšně: ${req.body.name || 'Můj Passkey'}`, user);
      return res.json({ success: true });
    }

    res.status(400).json({ error: 'Ověření klíče selhalo.' });
  } catch (error: any) {
    console.error('[Passkey Register ERROR]:', error);
    res.status(500).json({ error: error.message || 'Ověření klíče selhalo.' });
  }
});

router.post('/api/auth/passkey/login/options', async (req: AuthenticatedRequest, res) => {
  try {
    const options = await PasskeyService.generateAuthOptions(req.headers.host || 'localhost:3000');

    res.cookie('passkey_auth_challenge', options.challenge, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      signed: true,
      maxAge: 5 * 60 * 1000,
    });

    res.json(options);
  } catch (err: any) {
    console.error('Passkey auth options error:', err);
    res.status(500).json({ error: err.message || 'Nelze vygenerovat přihlašovací možnosti pro Passkey.' });
  }
});

router.post('/api/auth/passkey/login/verify', async (req: AuthenticatedRequest, res) => {
  try {
    const expectedChallenge = req.signedCookies.passkey_auth_challenge;
    res.clearCookie('passkey_auth_challenge');

    if (!expectedChallenge) {
      return res.status(400).json({ error: 'Chyba zabezpečení: Platnost výzvy vypršela nebo chybí.' });
    }

    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ error: 'ID klíče chybí v požadavku.' });
    }

    // Look up the credential
    let passkey: any = null;
    if (isPrismaAvailable()) {
      passkey = await prisma.passkey.findUnique({
        where: { credentialId: id },
        include: { user: true }
      });
    } else {
      passkey = (dbStore.passkeys || []).find((p: any) => p.credentialId === id);
      if (passkey) {
        passkey.user = dbStore.users.find((u: any) => u.id === passkey.userId);
      }
    }

    if (!passkey) {
      return res.status(400).json({ error: 'Zadaný bezpečnostní klíč nebyl v systému nalezen.' });
    }

    const verification = await PasskeyService.verifyAuthResponse(
      req.body,
      expectedChallenge,
      passkey.publicKey,
      passkey.counter,
      req.headers.host || 'localhost:3000',
      req.protocol
    );

    if (verification.verified && verification.authenticationInfo) {
      // Update counter
      const newCounter = verification.authenticationInfo.newCounter;
      if (isPrismaAvailable()) {
        await prisma.passkey.update({
          where: { credentialId: id },
          data: {
            counter: BigInt(newCounter),
          }
        });
      } else {
        passkey.counter = BigInt(newCounter);
      }

      // Fetch User
      const user = passkey.user || (isPrismaAvailable()
        ? await prisma.user.findUnique({ where: { id: passkey.userId } })
        : dbStore.users.find((u: any) => u.id === passkey.userId));

      if (!user) {
        return res.status(404).json({ error: 'Uživatel s tímto bezpečnostním klíčem nebyl nalezen.' });
      }

      if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
        return res.status(403).json({ error: 'Váš účet je zablokován.' });
      }

      // MFA Check
      if (user.totpEnabled) {
        const mfaToken = AuthService.generateMfaToken(user.id);
        return res.json({ mfaRequired: true, mfaToken });
      }

      const token = AuthService.generateToken(user, false);
      res.cookie('token', token, cookieOptions(user.role));
      dbStore.logAudit('PASSKEY_LOGIN_SUCCESS', 'AUTH', `Uživatel se úspěšně přihlásil přes Passkey: ${passkey.name || 'Passkey'}`, user);

      return res.json({ success: true, token, user: AuthService.sanitizeUser(user) });
    }

    res.status(400).json({ error: 'Ověření bezpečnostního klíče se nezdařilo.' });
  } catch (err: any) {
    console.error('Passkey auth verify error:', err);
    res.status(500).json({ error: err.message || 'Chyba při ověřování Passkey.' });
  }
});

// Endpoint to list passkeys for profile management
router.get('/api/auth/passkey/list', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    let list: any[] = [];
    if (isPrismaAvailable()) {
      list = await prisma.passkey.findMany({
        where: { userId: (req.user as any).id },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      list = (dbStore.passkeys || []).filter((p: any) => p.userId === (req.user as any).id);
    }

    const safeList = list.map((pk) => ({
      id: pk.id,
      credentialId: pk.credentialId,
      name: pk.name,
      createdAt: pk.createdAt,
      updatedAt: pk.updatedAt,
      transports: pk.transports,
    }));
    res.json({ success: true, passkeys: safeList });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Nelze načíst seznam bezpečnostních klíčů.' });
  }
});

// Endpoint to delete passkey
router.delete('/api/auth/passkey/:id', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    if (isPrismaAvailable()) {
      const existing = await prisma.passkey.findUnique({ where: { id } });
      if (existing && existing.userId === (req.user as any).id) {
        await prisma.passkey.delete({ where: { id } });
        dbStore.logAudit('PASSKEY_DELETE_SUCCESS', 'AUTH', `Bezpečnostní klíč byl úspěšně odstraněn.`, req.user);
        return res.json({ success: true });
      }
    } else {
      const idx = (dbStore.passkeys || []).findIndex((p: any) => p.id === id && p.userId === (req.user as any).id);
      if (idx !== -1) {
        dbStore.passkeys.splice(idx, 1);
        dbStore.logAudit('PASSKEY_DELETE_SUCCESS', 'AUTH', `Bezpečnostní klíč byl úspěšně odstraněn.`, req.user);
        return res.json({ success: true });
      }
    }

    res.status(404).json({ error: 'Bezpečnostní klíč nebyl nalezen nebo k němu nemáte oprávnění.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při odstraňování bezpečnostního klíče.' });
  }
});

// Endpoint to list linked social accounts
router.get('/api/auth/accounts', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const list = dbStore.accounts.filter(a => a.userId === (req.user as any).id);
    const safeList = list.map((acc: any) => ({
      provider: acc.provider,
      email: acc.email,
    }));
    res.json({ success: true, accounts: safeList });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Nelze načíst seznam propojených účtů.' });
  }
});

// Endpoint to unlink a social account
router.delete('/api/auth/accounts/:provider', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { provider } = req.params;
    const idx = dbStore.accounts.findIndex(a => a.userId === (req.user as any).id && a.provider === provider);
    if (idx !== -1) {
      dbStore.accounts.splice(idx, 1);
      dbStore.logAudit('OAUTH_ACCOUNT_UNLINKED', 'AUTH', `Účet ${provider} byl úspěšně odpojen.`, req.user);
      return res.json({ success: true });
    }
    return res.status(404).json({ error: 'Propojený účet nebyl nalezen.' });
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

router.post('/api/auth/2fa/enable', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { code } = req.body;
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Uživatel není přihlášen.' });
    }

    const freshUser = await getPrismaClient().user.findUnique({
      where: { id: user.id }
    });

    let secret = freshUser?.totpTempSecret;

    if (!secret) {
      const dbUser = dbStore.users.find(u => u.id === user.id);
      secret = dbUser?.totpTempSecret;
    }

    if (!secret) {
      return res.status(400).json({ error: '2FA nebyla inicializována. Vygenerujte nejprve klíč.' });
    }

    const isValid = TotpService.verifyToken(secret, code);
    if (!isValid) {
      return res.status(400).json({ error: 'Neplatný kód. Zkuste to prosím znovu.' });
    }

    if (getPrismaClient()) {
      try {
        await getPrismaClient().user.update({
          where: { id: user.id },
          data: {
            totpEnabled: true,
            totpSecret: secret,
            totpTempSecret: null,
          },
        });
      } catch (prismaErr) {
        console.warn('[2FA Enable] Prisma update failed:', prismaErr);
      }
    }

    const dbUserEnable = dbStore.users.find(u => u.id === user.id);
    if (dbUserEnable) {
      dbUserEnable.totpEnabled = true;
      dbUserEnable.totpSecret = secret;
      dbUserEnable.totpTempSecret = undefined;
    }

    if (getPrismaClient()) {
      try {
        await getPrismaClient().auditLog.create({
          data: {
            userId: user.id,
            userEmail: user.email,
            action: '2FA_ENABLED',
            module: 'AUTH',
            details: `Uživatel ${user.email} si aktivoval dvoufázové ověření.`,
          },
        });
      } catch (logErr) {}
    }
    dbStore.logAudit('2FA_ENABLED', 'AUTH', `Uživatel ${user.email} si aktivoval dvoufázové ověření.`, user);

    const token = AuthService.generateToken(user, true); // mfaVerified = true since we just verified the setup code
    res.cookie('token', token, cookieOptions(user.role));

    res.json({ success: true, message: 'Dvoufázové ověření bylo úspěšně aktivováno.', token });
  } catch (err: any) {
    console.error('Chyba při aktivaci 2FA:', err);
    res.status(500).json({ error: 'Chyba při aktivaci 2FA.' });
  }
});

router.post(['/api/auth/2fa/verify', '/api/auth/mfa/verify'], authRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { mfaToken, code } = req.body;

    if (!mfaToken) {
      return res.status(401).json({ error: 'Chybí token pro dvoufázové ověření. Přihlaste se znovu.' });
    }

    const verifiedMfa = AuthService.verifyMfaToken(mfaToken);
    if (!verifiedMfa || !verifiedMfa.userId) {
      return res.status(401).json({ error: 'Relace ověření vypršela nebo je neplatná. Přihlaste se znovu.' });
    }

    const targetUserId = verifiedMfa.userId;

    console.log('[MFA Verify] Ověřuji TOTP kód pro userId:', targetUserId);

    if (!code) {
      return res.status(400).json({ error: 'Chybí ověřovací kód.' });
    }

    let user: any = null;
    if (getPrismaClient()) {
      user = await getPrismaClient().user.findUnique({ where: { id: targetUserId } });
    }
    if (!user) {
      user = dbStore.users.find((u) => u.id === targetUserId);
    }

    if (!user) {
      return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
    }

    let secret = user.totpSecret;
    let backupCodes: string[] = user.totpBackupCodes || [];

    if (!secret) {
      return res.status(400).json({ error: 'Pro tohoto uživatele není 2FA aktivní.' });
    }

    let verified = TotpService.verifyToken(secret, code);
    console.log('[MFA Verify] Výsledek ověření (před kontrolou záložních kódů):', verified);
    let isBackupUsed = false;

    if (!verified && backupCodes.length > 0) {
      const inputHash = TotpService.hashBackupCode(code.trim().toUpperCase());
      for (const bc of backupCodes) {
        if (bc === inputHash) {
          verified = true;
          isBackupUsed = true;
          backupCodes = backupCodes.filter((c) => c !== bc);
          break;
        }
      }

      if (isBackupUsed) {
        if (getPrismaClient()) {
          try {
            await getPrismaClient().user.update({
              where: { id: user.id },
              data: { totpBackupCodes: backupCodes },
            });
          } catch (prismaErr) {
            console.warn('[2FA Verify] Prisma backup codes update failed:', prismaErr);
          }
        }
        const dbUser = dbStore.users.find((u) => u.id === user.id);
        if (dbUser) {
          dbUser.totpBackupCodes = backupCodes;
        }
      }
    }

    console.log('[MFA Verify] Výsledek ověření:', verified);

    if (!verified) {
      return res.status(401).json({ error: 'Neplatný ověřovací kód.' });
    }

    // Clear pending MFA session/cookie
    if (req.session) {
      delete req.session.pendingMfaUserId;
    }
    res.clearCookie('pending_mfa_user', getClearCookieOptions(true));

    if (getPrismaClient()) {
      try {
        await getPrismaClient().auditLog.create({
          data: {
            userId: user.id,
            userEmail: user.email,
            action: '2FA_VERIFIED',
            module: 'AUTH',
            details: `Uživatel ${user.email} se úspěšně přihlásil s 2FA${isBackupUsed ? ' (použit záložní kód)' : ''}.`,
          },
        });
      } catch (logErr) {}
    }
    dbStore.logAudit('2FA_VERIFIED', 'AUTH', `Uživatel ${user.email} se úspěšně přihlásil s 2FA${isBackupUsed ? ' (použit záložní kód)' : ''}.`, user);

    if (req.session && req.session.regenerate) {
      req.session.regenerate();
    }

    const token = AuthService.generateToken(user, true); // mfaVerified = true
    const sanitizedUser = AuthService.sanitizeUser(user);

    res.cookie('token', token, cookieOptions(user.role));
    res.json({ success: true, message: 'Přihlášení úspěšné', redirectUrl: user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' ? '/administrace' : '/portal', token, user: sanitizedUser });
  } catch (err: any) {
    console.error('Chyba při ověřování 2FA:', err);
    res.status(500).json({ error: 'Chyba při ověřování 2FA.' });
  }
});

router.post('/api/auth/2fa/disable', authRateLimiter as any, requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { password, code } = req.body;
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Uživatel není přihlášen.' });
    }

    if (!password || !code) {
      return res.status(400).json({ error: 'Pro vypnutí 2FA musíte zadat vaše heslo a 2FA kód.' });
    }

    let freshUser: any = null;
    if (getPrismaClient()) {
      freshUser = await getPrismaClient().user.findUnique({ where: { id: user.id } });
    }
    if (!freshUser) {
      freshUser = dbStore.users.find((u) => u.id === user.id);
    }

    if (!freshUser) {
      return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
    }

    // Verify Password
    if (freshUser.passwordHash) {
      let isPasswordValid = false;
      try {
        isPasswordValid = await verify(freshUser.passwordHash, password);
      } catch (argonErr) {
        try {
          isPasswordValid = await bcrypt.compare(password, freshUser.passwordHash);
        } catch (bcryptErr) {
          const pbkdf2Hash = crypto.pbkdf2Sync(password, 'tatovacesta_salt_2026', 1000, 64, 'sha512').toString('hex');
          isPasswordValid = (freshUser.passwordHash === pbkdf2Hash);
        }
      }
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Neplatné heslo.' });
      }
    }

    // Verify 2FA Code
    const secret = freshUser.totpSecret;
    if (!secret) {
      return res.status(400).json({ error: '2FA není aktivní.' });
    }

    let isCodeValid = TotpService.verifyToken(secret, code);
    if (!isCodeValid && freshUser.totpBackupCodes) {
      const backupCodes: string[] = freshUser.totpBackupCodes;
      const inputHash = TotpService.hashBackupCode(code.trim().toUpperCase());
      for (const bc of backupCodes) {
        if (bc === inputHash) {
          isCodeValid = true;
          break;
        }
      }
    }

    if (!isCodeValid) {
      return res.status(400).json({ error: 'Neplatný ověřovací kód.' });
    }

    // Disable 2FA
    if (getPrismaClient()) {
      try {
        await getPrismaClient().user.update({
          where: { id: user.id },
          data: {
            totpEnabled: false,
            totpSecret: null,
            totpTempSecret: null,
            totpBackupCodes: [],
          },
        });
      } catch (prismaErr) {
        console.warn('[2FA Disable] Prisma update failed:', prismaErr);
      }
    }

    const dbUser = dbStore.users.find((u) => u.id === user.id);
    if (dbUser) {
      dbUser.totpEnabled = false;
      dbUser.totpSecret = undefined;
      dbUser.totpBackupCodes = [];
    }

    if (getPrismaClient()) {
      try {
        await getPrismaClient().auditLog.create({
          data: {
            userId: user.id,
            userEmail: user.email,
            action: '2FA_DISABLED',
            module: 'AUTH',
            details: `Uživatel ${user.email} si po ověření heslem a kódem vypnul dvoufázové ověření.`,
          },
        });
      } catch (logErr) {}
    }

    res.json({ success: true, message: 'Dvoufázové ověření bylo úspěšně vypnuto.' });
  } catch (err: any) {
    console.error('Chyba při vypínání 2FA:', err);
    res.status(500).json({ error: 'Chyba při vypínání 2FA.' });
  }
});

import { getUsers } from './src/controllers/userController';

export default router;
