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

const router = express.Router();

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

import { getUsers } from '../controllers/userController';

export default router;
