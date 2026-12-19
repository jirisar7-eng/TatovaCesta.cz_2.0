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
import { getUsers } from '../controllers/userController';
import { cookieOptions, authRateLimiter, auditRateLimiter } from './sharedServerHelpers';
import { isValidRole } from '../services/agentApiValidation';

const router = express.Router();

router.get('/api/admin/users', requireAuth as any, requireRole('ADMIN') as any, getUsers);
router.get('/api/users', requireAuth as any, requireRole('ADMIN') as any, getUsers);

router.put('/api/admin/users/:id', requireAuth as any, requireRole('ADMIN') as any, requirePermission('users.manage') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { name, email, role } = req.body;
    const updated = await AuthService.updateUser(id, { name, email, role }, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/admin/users/:id', requireAuth as any, requireRole('ADMIN') as any, requirePermission('users.manage') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const user = await AuthService.getUserById(id);
    await AuthService.deleteUser(id, req.user);
    if (user) {
      sendAccountDeletedEmail(user.email, user.name).catch(console.error);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/admin/users/:id/reset-password', requireAuth as any, requireRole('ADMIN') as any, requirePermission('users.manage') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const user = await AuthService.getUserById(id);
    if (!user) return res.status(404).json({ error: 'Uživatel nenalezen' });
    const newPassword = await AuthService.adminResetPassword(id, req.user as any);
    sendPasswordResetEmail(user.email, user.name, newPassword).catch(console.error);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/api/auth/users', requireAuth as any, requireRole('ADMIN') as any, async (_req, res) => {
  const users = await AuthService.getUsers();
  res.json(users);
});

router.post('/api/users/quick-create', requireAuth as any, requireRole('ADMIN') as any, requirePermission('users.manage') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, email, role } = req.body;
    if (!name || !email) {
      return res.status(400).json({ error: 'Jméno a e-mail jsou povinné.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    const assignedRole = role || 'USER';
    if (!isValidRole(assignedRole)) {
      return res.status(400).json({ error: 'Neplatná role.' });
    }
    // Stejné pravidlo jako u změny role: SUPER_ADMIN uděluje jen
    // SUPER_ADMIN nebo majitel nad ním.
    if (assignedRole === 'SUPER_ADMIN' && !roleAtLeast(req.user?.role, 'SUPER_ADMIN')) {
      return res.status(403).json({ error: 'Pouze SUPER_ADMIN může vytvořit účet SUPER_ADMIN.' });
    }
    const generatedPassword = crypto.randomBytes(5).toString('hex'); // 10 znaků
    const passwordHash = await bcrypt.hash(generatedPassword, 10);

    let createdUser: any = null;

    if (isPrismaAvailable()) {
      try {
        const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
        if (existingUser) {
          return res.status(400).json({ error: 'Uživatel s tímto e-mailem již existuje.' });
        }

        createdUser = await prisma.user.create({
          data: {
            email: cleanEmail,
            name: cleanName,
            role: assignedRole,
            passwordHash,
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
          },
        });

        // Also add to audit log
        await prisma.auditLog.create({
          data: {
            userId: req.user?.id || createdUser.id,
            userEmail: req.user?.email || createdUser.email,
            action: 'USER_QUICK_CREATE',
            module: 'RBAC',
            details: `Vytvořen nový uživatel ${cleanEmail} s rolí ${assignedRole}.`,
          },
        });
      } catch (dbErr) {
        console.warn('Prisma quick-create failed, falling back to in-memory store:', dbErr);
      }
    }

    if (!createdUser) {
      const existing = dbStore.users.find(u => u.email.toLowerCase() === cleanEmail);
      if (existing) {
        return res.status(400).json({ error: 'Uživatel s tímto e-mailem již existuje.' });
      }

      createdUser = {
        id: 'usr-' + Date.now(),
        email: cleanEmail,
        name: cleanName,
        role: assignedRole,
        status: 'ACTIVE',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(cleanName)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      (createdUser as any).passwordHash = passwordHash;
      dbStore.users.unshift(createdUser);
      dbStore.logAudit('USER_QUICK_CREATE', 'RBAC', `Vytvořen nový uživatel ${cleanEmail} s rolí ${assignedRole}.`, req.user);
    }

    const emailSent = await sendQuickCreateEmail(cleanEmail, cleanName, generatedPassword);

    let finalMessage = 'Uživatel vytvořen a přístupy vygenerovány.';
    if (!emailSent) {
      finalMessage = 'Uživatel byl vytvořen (odeslání uvítacího e-mailu selhalo, předejte přístupové heslo manuálně).';
    }

    const safeUser = {
      id: createdUser.id,
      email: createdUser.email,
      name: createdUser.name,
      role: createdUser.role,
      status: createdUser.status || 'ACTIVE',
      avatar: createdUser.avatar || '',
      createdAt: createdUser.createdAt instanceof Date ? createdUser.createdAt.toISOString() : createdUser.createdAt,
      updatedAt: createdUser.updatedAt instanceof Date ? createdUser.updatedAt.toISOString() : createdUser.updatedAt,
    };

    return res.status(201).json({
      message: finalMessage,
      user: safeUser,
      generatedPassword,
    });
  } catch (err: any) {
    console.error('Chyba při vytváření uživatele:', err);
    res.status(500).json({ error: 'Došlo k interní chybě serveru: ' + (err.message || '') });
  }
});

router.put('/api/users/:id/role', requireAuth as any, requireRole('ADMIN') as any, requirePermission('users.manage') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!isValidRole(role)) {
      return res.status(400).json({ error: 'Neplatná role.' });
    }
    const user = await AuthService.updateUserRole(id, role, req.user);
    if (req.session?.userId === id && req.session.regenerate) {
      req.session.regenerate();
    }
    res.json(user);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/users/:id/status', requireAuth as any, requireRole('ADMIN') as any, requirePermission('users.manage') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['ACTIVE', 'SUSPENDED', 'BANNED'].includes(status)) {
      return res.status(400).json({ error: 'Neplatný stav účtu.' });
    }
    const updated = await UserDataService.updateUserStatus(id, status, req.user as any);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.get('/api/roles', requireAuth as any, requireRole('ADMIN') as any, async (_req, res) => {
  const roles = await AuthService.getRoles();
  res.json(roles);
});

router.get('/api/permissions', requireAuth as any, requireRole('ADMIN') as any, async (_req, res) => {
  const permissions = await AuthService.getPermissions();
  res.json(permissions);
});

// --- MAILCOW API PROXY ---

export default router;
