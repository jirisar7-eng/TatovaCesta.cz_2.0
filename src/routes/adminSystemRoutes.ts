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
import { getOutboxStats, retryEmailOutbox } from '../services/outboxService';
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
import { diagnoseGithubPublisher } from '../services/githubPublisherConfig.ts';
import { EsbirkaService } from '../services/EsbirkaService.ts';
import { EsbirkaScheduler } from '../services/esbirka/EsbirkaScheduler.ts';
import { EsbirkaLegalRepository } from '../services/esbirka/EsbirkaLegalRepository.ts';
import { subjektService } from '../services/subjektService.ts';
import { dbStore } from '../services/dbStore.ts';
import { StateAdminHubService } from '../services/stateAdmin/StateAdminHubService.ts';
import { roleAtLeast } from '../config/rbac';
import { OAuthService } from '../services/oauthService.ts';
import { PasskeyService } from '../services/passkeyService.ts';
import { TotpService } from '../services/totpService.ts';
import { getDns, addDns, deleteDns } from '../controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from '../db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from '../middleware/authMiddleware';
import { sendHeartbeat, controlConfigured } from '../services/synthesisControlClient';
import { cookieOptions, authRateLimiter, auditRateLimiter, publicWriteRateLimiter } from './sharedServerHelpers';

const router = express.Router();


// Outbox monitoring a rucni retry (audit nocni smeny). Statistiky bez
// prijemcu a obsahu; DEAD po scrubu payloadu retry odmita.
router.get('/api/admin/outbox/stats', requireAuth as any, requireRole('ADMIN') as any, async (_req: AuthenticatedRequest, res) => {
  const stats = await getOutboxStats();
  if (!stats) return res.status(503).json({ error: 'Databáze je nedostupná.' });
  return res.json({ ok: true, ...stats });
});
router.post('/api/admin/outbox/:id/retry', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  const result = await retryEmailOutbox(String(req.params.id || ''));
  if (!result.ok) return res.status(result.reason === 'not-found' ? 404 : 409).json({ ok: false, reason: result.reason });
  return res.json({ ok: true });
});

router.get('/api/mailcow/health', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const health = await checkMailcowHealth();
    return res.status(health.healthy ? 200 : 503).json({
      success: health.healthy,
      health,
    });
  } catch (err: any) {
    return res.status(503).json({
      success: false,
      error: 'MAILCOW_UNAVAILABLE',
      message: err.message || 'Chyba při diagnostice Mailcow.',
    });
  }
});

router.get('/api/mailcow/domains', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const domains = await getMailcowDomains();
    return res.json({
      success: true,
      domains,
    });
  } catch (err: any) {
    return res.status(503).json({
      success: false,
      error: 'MAILCOW_UNAVAILABLE',
      message: err.message || 'Chyba při načítání domén z Mailcow.',
    });
  }
});

router.get('/api/mailcow/mailboxes', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const mailboxes = await getMailcowMailboxes();
    return res.json({
      success: true,
      count: mailboxes.length,
      mailboxes,
    });
  } catch (err: any) {
    const errorMsg = err.message || 'Chyba při komunikaci s Mailcow API.';
    let statusCode = 503;
    let errorCode = 'MAILCOW_UNAVAILABLE';

    if (errorMsg.includes('odmítlo autorizaci') || errorMsg.includes('API klíč')) {
      statusCode = 401;
      errorCode = 'MAILCOW_UNAUTHORIZED';
    } else if (errorMsg.includes('endpoint nebyl nalezen')) {
      statusCode = 404;
      errorCode = 'MAILCOW_NOT_FOUND';
    } else if (errorMsg.includes('včas') || errorMsg.includes('limit')) {
      statusCode = 504;
      errorCode = 'MAILCOW_TIMEOUT';
    } else if (errorMsg.includes('není nakonfigurováno')) {
      statusCode = 503;
      errorCode = 'MAILCOW_MISCONFIGURED';
    }

    return res.status(statusCode).json({
      success: false,
      error: errorCode,
      message: errorMsg,
      mailboxes: [],
    });
  }
});

router.post('/api/mailcow/mailboxes', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { local_part, domain, name, password, quota, email } = req.body;

    let targetEmail = email;
    if (!targetEmail) {
      if (!local_part) {
        return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Chybí název schránky (local_part).' });
      }
      targetEmail = `${local_part.toLowerCase().trim()}@${(domain || 'tatovacesta.cz').toLowerCase().trim()}`;
    }

    if (!password) {
      return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Heslo pro schránku je povinné.' });
    }

    const result = await createMailcowMailbox(targetEmail, name || '', password, quota || 3072);

    // Audit log
    await AuditService.recordLog(
      'MAILCOW_MAILBOX_CREATED',
      'Mailcow',
      `Vytvořena schránka: ${targetEmail} (kapacita: ${quota || 3072} MB)`,
      req.user,
      req.ip || '127.0.0.1'
    );

    return res.status(201).json({
      success: true,
      message: `Schránka ${targetEmail} byla úspěšně vytvořena.`,
      result,
    });
  } catch (err: any) {
    const errorMsg = err.message || 'Chyba při vytváření schránky v Mailcow.';
    let statusCode = 400;
    if (errorMsg.includes('odmítlo autorizaci')) statusCode = 401;
    else if (errorMsg.includes('není nakonfigurováno') || errorMsg.includes('serveru')) statusCode = 503;

    return res.status(statusCode).json({
      success: false,
      error: 'MAILCOW_CREATE_FAILED',
      message: errorMsg,
    });
  }
});

router.delete('/api/mailcow/mailboxes/:email', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { email } = req.params;
    if (!email) {
      return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'Chybí identifikátor schránky (e-mail).' });
    }

    const result = await deleteMailcowMailbox(email);

    // Audit log
    await AuditService.recordLog(
      'MAILCOW_MAILBOX_DELETED',
      'Mailcow',
      `Smazána schránka: ${email}`,
      req.user,
      req.ip || '127.0.0.1'
    );

    return res.json({
      success: true,
      message: `Schránka ${email} byla smazána.`,
      result,
    });
  } catch (err: any) {
    const errorMsg = err.message || 'Chyba při mazání schránky v Mailcow.';
    let statusCode = 400;
    if (errorMsg.includes('odmítlo autorizaci')) statusCode = 401;
    else if (errorMsg.includes('není nakonfigurováno')) statusCode = 503;

    return res.status(statusCode).json({
      success: false,
      error: 'MAILCOW_DELETE_FAILED',
      message: errorMsg,
    });
  }
});

router.put('/api/mailcow/mailboxes/:email/password', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { email } = req.params;
    const { password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'VALIDATION_ERROR', message: 'E-mail a nové heslo jsou povinné.' });
    }

    const result = await updateMailcowPassword(email, password);

    // Audit log
    await AuditService.recordLog(
      'MAILCOW_PASSWORD_CHANGED',
      'Mailcow',
      `Změněno heslo pro schránku: ${email}`,
      req.user,
      req.ip || '127.0.0.1'
    );

    return res.json({
      success: true,
      message: `Heslo pro schránku ${email} bylo úspěšně změněno.`,
      result,
    });
  } catch (err: any) {
    const errorMsg = err.message || 'Chyba při změně hesla v Mailcow.';
    let statusCode = 400;
    if (errorMsg.includes('odmítlo autorizaci')) statusCode = 401;
    else if (errorMsg.includes('není nakonfigurováno')) statusCode = 503;

    return res.status(statusCode).json({
      success: false,
      error: 'MAILCOW_PASSWORD_FAILED',
      message: errorMsg,
    });
  }
});

// --- VOLUNTEER API ENDPOINTS ---
router.post('/api/volunteers', publicWriteRateLimiter as any, async (req, res) => {
  try {
    const { name, email, phone, birthDate, address, motivation, linkedin, position, acceptedVolunteering, acceptedGDPR, acceptedCodex } = req.body || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanMotivation = typeof motivation === 'string' ? motivation.trim() : '';
    const cleanPosition = typeof position === 'string' ? position.trim() : '';
    const opt = (v: any, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
    const cleanPhone = opt(phone, 32);
    const cleanBirthDate = opt(birthDate, 32);
    const cleanAddress = opt(address, 300);
    const cleanLinkedin = opt(linkedin, 300);

    if (!cleanName || cleanName.length > 200 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 254 ||
        !cleanMotivation || cleanMotivation.length > 5000 ||
        !cleanPosition || cleanPosition.length > 200 ||
        acceptedVolunteering !== true || acceptedGDPR !== true || acceptedCodex !== true) {
      return res.status(400).json({ error: 'Chybí povinné údaje nebo překračují povolenou délku.' });
    }

    const client = getPrismaClient();
    if (!client) {
      return res.status(503).json({ error: 'Přihlášku se teď nepodařilo uložit. Zkuste to prosím později, nebo nám napište e-mail.' });
    }
    await (client as any).volunteerApplication.create({
        data: {
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            birthDate: cleanBirthDate,
            address: cleanAddress,
            motivation: cleanMotivation,
            linkedin: cleanLinkedin,
            position: cleanPosition
        }
    });

    console.log('[Volunteer] Nová přihláška na pozici:', cleanPosition);

    res.status(201).json({ success: true });
  } catch (err: any) {
    console.error('Chyba při ukládání dobrovolníka:', err?.message || 'neznámá');
    res.status(500).json({ error: 'Chyba při ukládání přihlášky.' });
  }
});

// --- DNS MANAGEMENT ENDPOINTS (SUPER_ADMIN ONLY) ---
router.get('/api/admin/dns', requireAuth as any, requireRole('SUPER_ADMIN'), getDns);
router.post('/api/admin/dns', requireAuth as any, requireRole('SUPER_ADMIN'), addDns);
router.delete('/api/admin/dns/:recordId', requireAuth as any, requireRole('SUPER_ADMIN'), deleteDns);

// --- GITHUB PUBLISHER ENDPOINTS (SUPER_ADMIN ONLY, ADMIN supported in Dev/Preview) ---
const requireGithubPublishAccess = (req: AuthenticatedRequest, res: any, next: any) => {
  // Publikování na GitHub je výhradně SUPER_ADMIN s oprávněním system.github.publish
  return requireRole('SUPER_ADMIN')(req, res, (err?: any) => {
    if (err) return next(err);
    return requirePermission('system.github.publish')(req, res, next);
  });
};

// Bez nastaveného přístupu ke GitHubu se žádná publikační akce nespustí (fail-closed).
const requireGithubConfigured = (_req: AuthenticatedRequest, res: any, next: any) => {
  const config = GithubPublisherService.getConfig();
  if (!config.tokenConfigured || !config.valid) {
    return res.status(503).json({ success: false, error: 'Publikování na GitHub není na serveru nastavené.' });
  }
  return next();
};

router.get('/api/admin/github/status', requireAuth as any, requireGithubPublishAccess as any, async (req: AuthenticatedRequest, res) => {
  try {
    const config = GithubPublisherService.getConfig();
    const token = GithubPublisherService.getToken();
    // Pracovní strom se čte jen read-only; nic se nezakládá ani nemaže.
    const localStatus = await GithubPublisherService.getStatus();

    let username = '';
    let userStatus: number | null = null;
    let repositoryStatus: number | null = null;
    let networkError: 'timeout' | 'network' | null = null;

    if (token && config.valid) {
      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'tatovacesta-admin',
      };
      try {
        const userRes = await fetch('https://api.github.com/user', {
          headers,
          signal: AbortSignal.timeout(8000),
        });
        userStatus = userRes.status;
        if (userRes.ok) {
          const data: any = await userRes.json().catch(() => ({}));
          username = typeof data.login === 'string' ? data.login : '';
          const repoRes = await fetch(`https://api.github.com/repos/${config.repository}`, {
            headers,
            signal: AbortSignal.timeout(8000),
          });
          repositoryStatus = repoRes.status;
        }
      } catch (err: any) {
        networkError = err?.name === 'TimeoutError' || err?.name === 'AbortError' ? 'timeout' : 'network';
      }
    }

    const diagnostic = diagnoseGithubPublisher({
      config,
      userStatus,
      repositoryStatus,
      networkError,
      workTreeAvailable: localStatus.workTreeAvailable,
    });

    // Cílové repo a větev se vrací vždy, i bez tokenu — jinak UI
    // nepravdivě ukazovalo „Neznámý“, ačkoli cíl je známý z nastavení.
    return res.json({
      status: diagnostic.category === 'ok' ? 'OK' : diagnostic.category.toUpperCase(),
      authenticated: diagnostic.authenticated,
      username,
      repository: config.repository,
      branch: config.branch,
      repositorySource: config.repositorySource,
      branchSource: config.branchSource,
      tokenConfigured: config.tokenConfigured,
      hasToken: config.tokenConfigured,
      repositoryAccessible: diagnostic.repositoryAccessible,
      workTreeAvailable: localStatus.workTreeAvailable,
      workTreeProblem: localStatus.workTreeProblem || null,
      diagnostic,
      clean: localStatus.clean,
      fileCount: localStatus.fileCount,
      files: localStatus.files,
      secretRiskDetected: localStatus.secretRiskDetected,
      forbiddenFiles: localStatus.forbiddenFiles,
      currentBranch: localStatus.currentBranch,
      lastCommit: localStatus.lastCommit,
    });
  } catch (err: any) {
    console.error('[GitHub Publisher] Načtení stavu selhalo:', err?.message);
    res.status(500).json({ error: 'Stav publikování se nepodařilo načíst. Zkuste to prosím později.' });
  }
});

router.post('/api/admin/github/push', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { commitMessage } = req.body;
    const result = await GithubPublisherService.publishToGithub(req.user as any, commitMessage, req.ip);
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Publikování selhalo:', err?.message);
    res.status(500).json({ success: false, error: 'Publikování na GitHub se nezdařilo. Zkuste to prosím později.' });
  }
});

// Force-push je trvale vypnutý: přepisování historie na GitHubu z administrace
// je příliš rizikové. Publikování probíhá běžným pushem do větve a PR.
router.post('/api/admin/github/force-push', requireAuth as any, requireGithubPublishAccess as any, async (_req: AuthenticatedRequest, res) => {
  res.status(403).json({ success: false, error: 'Force-push je z bezpečnostních důvodů vypnutý. Použijte běžné publikování do větve.' });
});

router.get('/api/admin/git/suggest-push-name', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (_req: AuthenticatedRequest, res) => {
  try {
    const result = await GithubPublisherService.suggestPushName();
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Generování názvu selhalo:', err?.message);
    res.status(500).json({ error: 'Název se nepodařilo vygenerovat. Zkuste to prosím později.' });
  }
});

router.get('/api/admin/github/suggest-push-name', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (_req: AuthenticatedRequest, res) => {
  try {
    const result = await GithubPublisherService.suggestPushName();
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Generování názvu selhalo:', err?.message);
    res.status(500).json({ error: 'Název se nepodařilo vygenerovat. Zkuste to prosím později.' });
  }
});

// --- COPILOT CONTROL PLANE GITHUB ENDPOINTS ---

router.post('/api/admin/github/copilot/branch', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { branchName } = req.body;
    const result = await GithubPublisherService.createCopilotBranch(req.user as any, branchName, req.ip);
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Akce selhala:', err?.message);
    res.status(500).json({ success: false, error: 'Akci se nepodařilo provést. Zkuste to prosím později.' });
  }
});

router.post('/api/admin/github/copilot/push', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { branchName, commitMessage } = req.body;
    const result = await GithubPublisherService.publishCopilotBranch(req.user as any, branchName, commitMessage, req.ip);
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Akce selhala:', err?.message);
    res.status(500).json({ success: false, error: 'Akci se nepodařilo provést. Zkuste to prosím později.' });
  }
});

router.post('/api/admin/github/copilot/pr', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { branchName, title, body } = req.body;
    const result = await GithubPublisherService.createPullRequest(req.user as any, branchName, title, body, req.ip);
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Akce selhala:', err?.message);
    res.status(500).json({ success: false, error: 'Akci se nepodařilo provést. Zkuste to prosím později.' });
  }
});

router.get('/api/admin/github/copilot/ci-status', requireAuth as any, requireGithubPublishAccess as any, requireGithubConfigured as any, async (req: AuthenticatedRequest, res) => {
  try {
    const branchName = req.query.branchName as string;
    const result = await GithubPublisherService.getCiStatus(req.user as any, branchName, req.ip);
    res.json(result);
  } catch (err: any) {
    console.error('[GitHub Publisher] Akce selhala:', err?.message);
    res.status(500).json({ success: false, error: 'Akci se nepodařilo provést. Zkuste to prosím později.' });
  }
});


// --- CONTROL PLANE FOUNDATION ENDPOINTS ---

import { ControlPlaneService } from '../services/controlPlaneService';

router.post('/api/admin/control-plane/analyze', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { intent, payload } = req.body;
    const result = ControlPlaneService.analyzeIntent(intent, payload);
    res.json({ success: true, analysis: result });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/api/admin/control-plane/action', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { intent, payload } = req.body;
    const action = await ControlPlaneService.createAction(req.user as any, intent, payload, req.ip);
    res.json({ success: true, action });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/api/admin/control-plane/action/:id/snapshot', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { originalData } = req.body;
    await ControlPlaneService.createSnapshot(req.user as any, id, originalData, req.ip);
    const action = ControlPlaneService.getAction(id);
    res.json({ success: true, action });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/api/admin/control-plane/action/:id/approve', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    await ControlPlaneService.approveAction(req.user as any, id, req.ip);
    const action = ControlPlaneService.getAction(id);
    res.json({ success: true, action });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/api/admin/control-plane/action/:id/complete', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const { changeReference } = req.body;
    await ControlPlaneService.completeAction(req.user as any, id, changeReference, req.ip);
    const action = ControlPlaneService.getAction(id);
    res.json({ success: true, action });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/api/admin/control-plane/action/:id/rollback', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const originalData = await ControlPlaneService.rollbackAction(req.user as any, id, req.ip);
    const action = ControlPlaneService.getAction(id);
    res.json({ success: true, action, rollbackData: originalData });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/api/admin/control-plane/actions', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    // Basic RBAC for viewing all actions
    if (!roleAtLeast((req.user as any).role, 'ADMIN')) {
       return res.status(403).json({ success: false, error: 'Nedostatečná oprávnění' });
    }
    const actions = await ControlPlaneService.getAllActions();
    res.json({ success: true, actions });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/api/admin/control-plane/action/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const action = await ControlPlaneService.getAction(id);
    if (!action) return res.status(404).json({ success: false, error: 'Akce nebyla nalezena' });

    // RBAC for viewing specific action
    if (!roleAtLeast((req.user as any).role, 'ADMIN') && action.actorId !== (req.user as any).id) {
       return res.status(403).json({ success: false, error: 'Nedostatečná oprávnění' });
    }

    res.json({ success: true, action });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});


// --- PRIVATE USER PORTAL API ENDPOINTS ---

// User Profile

export default router;
