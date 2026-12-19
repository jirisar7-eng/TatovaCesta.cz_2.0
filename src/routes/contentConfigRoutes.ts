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
import { moduleEngine } from '../core/moduleEngine';
import { cookieOptions, authRateLimiter, auditRateLimiter } from './sharedServerHelpers';

const router = express.Router();

// Minimalizace veřejných odpovědí: administrace (s tokenem) vidí vše
// včetně neaktivních položek a interních údajů, veřejnost jen to, co
// potřebuje k zobrazení webu. Konfigurace modulů může obsahovat
// interní data (např. týmová znalostní báze v nepublic modulu),
// proto se ven nikdy neposílá a nepublic moduly veřejnost nevidí.
const ADMIN_LIKE_ROLES = ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN', 'CONTENT_MANAGER', 'LEGAL_EDITOR', 'MODERATOR'];
const isAdminLike = (req: any) => !!req?.user?.role && ADMIN_LIKE_ROLES.includes(req.user.role);
const toPublicText = (t: any) => ({
  id: t.id, key: t.key, category: t.category,
  valueCzech: t.valueCzech, valueEnglish: t.valueEnglish, active: t.active !== false,
});
const toPublicModule = (m: any) => ({
  id: m.id, key: m.key, name: m.name, version: m.version,
  enabled: m.enabled, public: m.public !== false,
  description: m.description, icon: m.icon,
});

router.get('/api/content', async (req, res) => {
  const texts = await TextService.getAllTexts();
  res.json(isAdminLike(req) ? texts : texts.filter((t: any) => t.active !== false).map(toPublicText));
});

router.get('/api/content/map', async (req, res) => {
  const locale = (req.query.locale as 'cs' | 'en') || 'cs';
  const map = await TextService.getTextMap(locale);
  res.json(map);
});

router.get('/api/content/:key', async (req, res) => {
  const text = await TextService.getTextByKey(req.params.key);
  if (!text || ((text as any).active === false && !isAdminLike(req))) {
    return res.status(404).json({ error: 'Textový klíč nenalezen' });
  }
  res.json(isAdminLike(req) ? text : toPublicText(text));
});

router.post('/api/content', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key, category, valueCzech, valueEnglish, description } = req.body;
    if (!key || !valueCzech) {
      return res.status(400).json({ error: 'Klíč a česká hodnota jsou povinné.' });
    }
    const created = await TextService.createText(key, category, valueCzech, valueEnglish, description, req.user);
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/content/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const updated = await TextService.updateText(key, req.body, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/content/:key/toggle', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const { active } = req.body;
    const updated = await TextService.toggleTextActive(key, Boolean(active), req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/content/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    await TextService.deleteText(key, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Alias routes for /api/texts
router.get('/api/texts', async (req, res) => {
  const texts = await TextService.getAllTexts();
  res.json(isAdminLike(req) ? texts : texts.filter((t: any) => t.active !== false).map(toPublicText));
});

router.put('/api/texts/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const { valueCzech } = req.body;
    const updated = await TextService.updateText(key, { valueCzech }, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/texts', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key, category, valueCzech, valueEnglish, description } = req.body;
    const created = await TextService.createText(key, category, valueCzech, valueEnglish, description, req.user);
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 3. THEME
router.get('/api/themes', async (req, res) => {
  const themes = await ThemeService.getThemes();
  // Veřejnost potřebuje jen aktivní téma; neaktivní jsou pracovní návrhy.
  res.json(isAdminLike(req) ? themes : themes.filter((t: any) => t.active));
});

router.get('/api/themes/active', async (req, res) => {
  const context = (req.query.context as string) || 'GLOBAL';
  const activeTheme = await ThemeService.getActiveTheme(context);
  res.json(activeTheme);
});

router.get('/api/themes/css-vars', async (req, res) => {
  const context = (req.query.context as string) || 'GLOBAL';
  const cssVars = await ThemeService.getCssVariablesMap(context);
  res.json(cssVars);
});

router.post('/api/themes', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const created = await ThemeService.createTheme(req.body, req.user);
    res.json(created);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/themes/:id/activate', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const activated = await ThemeService.activateTheme(req.params.id, req.user);
    res.json(activated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/themes/:id/variables', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const updated = await ThemeService.updateThemeVariables(req.params.id, req.body, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/themes/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await ThemeService.deleteTheme(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/themes/:key', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;
    const updated = await ThemeService.updateThemeColor(key, value, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/themes', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const settings = req.body;
    const updated = await ThemeService.updateAllThemes(settings, req.user);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// 4. MODULES
router.get('/api/modules', async (req, res) => {
  const modules = await ModuleService.getAllModules();
  res.json(isAdminLike(req) ? modules : modules.filter((m: any) => m.public !== false).map(toPublicModule));
});

router.get('/api/modules/:key', async (req, res) => {
  const moduleData = await ModuleService.getModuleByKey(req.params.key);
  if (!moduleData || ((moduleData as any).public === false && !isAdminLike(req))) {
    return res.status(404).json({ error: `Modul '${req.params.key}' nenalezen.` });
  }
  res.json(isAdminLike(req) ? moduleData : toPublicModule(moduleData));
});

router.post('/api/modules/:key/enable', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const updated = await ModuleService.enableModule(key, req.user);
    const contract = moduleEngine.getContract(key);
    if (contract?.onEnable) await contract.onEnable();
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/modules/:key/disable', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const updated = await ModuleService.disableModule(key, req.user);
    const contract = moduleEngine.getContract(key);
    if (contract?.onDisable) await contract.onDisable();
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/api/modules/:key/toggle', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const { enabled } = req.body;
    const updated = await ModuleService.toggleModule(key, Boolean(enabled), req.user);
    const contract = moduleEngine.getContract(key);
    if (enabled && contract?.onEnable) await contract.onEnable();
    if (!enabled && contract?.onDisable) await contract.onDisable();
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/modules/:key/config', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { key } = req.params;
    const { config } = req.body;
    const configStr = typeof config === 'string' ? config : JSON.stringify(config);
    const updated = await ModuleService.updateModuleConfig(key, configStr, req.user);

    const contract = moduleEngine.getContract(key);
    if (contract?.onConfigChange) {
      try {
        const parsed = typeof config === 'string' ? JSON.parse(config) : config;
        await contract.onConfigChange(parsed);
      } catch {
        // ignore parse error in hook
      }
    }

    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Demo System Test Module endpoints
router.get('/api/modules/system-test-module/ping', async (_req, res) => {
  const isEnabled = await moduleEngine.isEnabled('system-test-module');
  if (!isEnabled) {
    return res.status(403).json({ error: 'Modul System Test Module je vypnutý (DISABLED).' });
  }
  const config = await moduleEngine.getConfig('system-test-module');
  res.json({
    status: 'ok',
    module: 'system-test-module',
    message: config.testPingMessage || 'System Test Engine OK',
    timestamp: new Date().toISOString(),
  });
});

router.post('/api/modules/system-test-module/run-test', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  const isEnabled = await moduleEngine.isEnabled('system-test-module');
  if (!isEnabled) {
    return res.status(403).json({ error: 'Modul System Test Module je vypnutý (DISABLED).' });
  }
  const config = await moduleEngine.getConfig('system-test-module');
  const result = await moduleEngine.executeAction('system-test-module', 'runTest', req.body, req.user);
  res.json({
    ...result,
    moduleConfigAtExecution: config,
    executedBy: req.user?.email,
  });
});

// 5. CMS (Pages, PageSections, Articles, Categories, FAQ, Navigation, Media)

export default router;
