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
import { PasskeyService } from '../../services/passkeyService.ts';
import { TotpService } from '../../services/totpService.ts';
import { getDns, addDns, deleteDns } from '../../controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from '../../db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from '../../middleware/authMiddleware';
import { sendHeartbeat, controlConfigured } from '../../services/synthesisControlClient';
import { cookieOptions, authRateLimiter, auditRateLimiter } from '../sharedServerHelpers';

const router = express.Router();

router.post('/api/auth/passkey/register/options', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    console.log('[Passkey Register] Požadavek přijat pro uživatele:', req.user?.id);
    console.log('[Passkey Register] Generuji options pro host:', req.headers.host);

    const user = req.user as any;
    // Majitel si passkey pro trezor registruje jen po dvoufázovém ověření.
    if (user.role === 'SUPER_ADMIN_OWNER' && req.tokenMfaVerified !== true) {
      return res.status(403).json({ error: 'Registrace passkey majitele vyžaduje nejdřív dvoufázové ověření (2FA).' });
    }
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
    // Majitel si passkey pro trezor registruje jen po dvoufázovém ověření.
    if (user.role === 'SUPER_ADMIN_OWNER' && req.tokenMfaVerified !== true) {
      return res.status(403).json({ error: 'Registrace passkey majitele vyžaduje nejdřív dvoufázové ověření (2FA).' });
    }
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
            deviceType: verification.registrationInfo.credentialDeviceType || null,
            backedUp: verification.registrationInfo.credentialBackedUp ?? null,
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
            deviceType: verification.registrationInfo.credentialDeviceType || null,
            backedUp: verification.registrationInfo.credentialBackedUp ?? null,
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
            lastUsedAt: new Date(),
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

      // Přihlášení otiskem/obličejem/PINem (passkey s povinným ověřením
      // uživatele) samo splňuje dvoufázové ověření: zařízení i biometrika
      // jsou dva faktory, takže se TOTP kód znovu nevyžaduje. Heslo a
      // Google/Microsoft dál 2FA vyžadují. Kdyby ověření uživatele
      // neproběhlo, TOTP krok zůstává (obrana do hloubky).
      if (user.totpEnabled && !verification.authenticationInfo.userVerified) {
        const mfaToken = await AuthService.issueMfaToken(user.id);
        return res.json({ mfaRequired: true, mfaToken });
      }

      const token = await AuthService.issueSessionToken(user, verification.authenticationInfo.userVerified === true);
      res.cookie('token', token, cookieOptions(user.role));
      dbStore.logAudit('PASSKEY_LOGIN_SUCCESS', 'AUTH', `Uživatel se úspěšně přihlásil přes Passkey s ověřením uživatele (otisk/obličej/PIN), 2FA splněno: ${passkey.name || 'Passkey'}`, user);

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
      deviceType: pk.deviceType || null,
      backedUp: pk.backedUp ?? null,
      lastUsedAt: pk.lastUsedAt || null,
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
export default router;
