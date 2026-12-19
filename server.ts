import { getClearCookieOptions } from './src/utils/cookieUtils';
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
import { sendWelcomeEmail, sendPasswordResetEmail, sendAccountDeletedEmail, sendQuickCreateEmail } from './src/services/emailService.ts';
import { getMailcowMailboxes, createMailcowMailbox, deleteMailcowMailbox, updateMailcowPassword, checkMailcowHealth, getMailcowDomains } from './src/services/mailcowService.ts';
import { AuthService } from './src/services/authService.ts';
import { TextService } from './src/services/textService.ts';
import { ThemeService } from './src/services/themeService.ts';
import { ModuleService } from './src/services/moduleService.ts';
import { moduleEngine } from './src/core/moduleEngine';
import { systemTestModuleContract } from './src/modules/systemTestModule';

// Register test module contract in Module Engine
moduleEngine.registerModuleContract(systemTestModuleContract);
import { CmsService } from './src/services/cmsService.ts';
import { StudyService } from './src/services/studyService.ts';
import { MinioStorageService } from './src/services/minioStorageService.ts';
import { ClamAvService } from './src/services/clamAvService.ts';
import { ComplianceService } from './src/services/complianceService.ts';
import { AuditService } from './src/services/auditService.ts';
import { BrandingService } from './src/services/brandingService.ts';
import { sanitizeSvg } from './src/utils/svgSanitizer.ts';
import { SettingsService } from './src/services/settingsService.ts';
import { seedDatabaseIfEmpty, ensureSuperAdminAccount } from './src/services/seedService.ts';
import { ensureAcademyContentSeed } from './src/services/academySeed.ts';
import { ensureShortHomepage } from './src/services/homepageSync.ts';
import { ensurePublishedSeedArticles } from './src/services/articlesSync.ts';
import { ensurePublishedSeedStudies } from './src/services/studiesSync.ts';
import { ensureRegistrRozsireniSubjekty } from './src/services/subjektySync.ts';
import { aiModelRegistry } from './src/services/ai/aiModelRegistry.ts';
import { ensureAllModulePagesExist, convertAllPagesToPuck } from './src/services/PageService.ts';
import { seedSystemTemplates } from './src/services/templateService';
import { UserDataService } from './src/services/userDataService.ts';
import { GithubPublisherService } from './src/services/githubPublisherService.ts';
import { EsbirkaService } from './src/services/EsbirkaService.ts';
import { EsbirkaScheduler } from './src/services/esbirka/EsbirkaScheduler.ts';
import { EsbirkaLegalRepository } from './src/services/esbirka/EsbirkaLegalRepository.ts';
import { subjektService } from './src/services/subjektService.ts';
import { dbStore } from './src/services/dbStore.ts';
import { StateAdminHubService } from './src/services/stateAdmin/StateAdminHubService.ts';
import { OAuthService } from './src/services/oauthService.ts';
import { PasskeyService } from './src/services/passkeyService.ts';
import { TotpService } from './src/services/totpService.ts';
import { getDns, addDns, deleteDns } from './src/controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from './src/db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from './src/middleware/authMiddleware';
import pageRoutes from './src/routes/pageRoutes';
import newsRoutes from "./src/routes/newsRoutes";
import helpRoutes from "./src/routes/helpRoutes";
import supportTicketRoutes from "./src/routes/supportTicketRoutes";
import systemRoutes from './src/routes/system';
import partnerRoutes, { adminPartnerRoutes } from './src/routes/partnerRoutes';
import templateRoutes from './src/routes/templateRoutes';
import forumRoutes from './src/routes/forumRoutes';
import agentApiRoutes from './src/routes/agentApiRoutes';
import agentAdminRoutes from './src/routes/agentAdminRoutes';
import sofieChatQueueRoutes from './src/routes/sofieChatQueueRoutes';
import { startReminderScheduler } from './src/services/pushEvents';
import { startEmailOutboxWorker } from './src/services/outboxService';
import secretVaultRoutes from './src/routes/secretVaultRoutes';
import externalLegalRoutes from './src/routes/externalLegalRoutes';
import { loadVaultSecretsIntoEnv } from './src/services/vaultConfigService';
import seoRoutes from './src/routes/seoRoutes';
import ecosystemRoutes from './src/routes/ecosystemRoutes';
import controlIntegrationRoutes from './src/routes/controlIntegrationRoutes';
import { getAppVersion, PROJECT_SLUG } from './src/config/appVersion';
import { applyStatusCors } from './src/config/statusCors';
import customModuleRoutes from './src/routes/customModuleRoutes';
import subjektRoutes from './src/routes/subjektRoutes';
import caseRoutes from './src/routes/caseRoutes';
import coparentRoutes from './src/routes/coparentRoutes';
import adminRoutes from './src/routes/adminRoutes';
import qaRoutes from './src/routes/qaRoutes';
import agentRoutes from './src/routes/agentRoutes';
import aiContextRoutes from './src/routes/aiContextRoutes';
import { sendHeartbeat, controlConfigured } from './src/services/synthesisControlClient';
import auditCenterRoutes, { publicAuditShareRouter } from './src/routes/auditCenterRoutes';
import orionRoutes from './src/routes/orionRoutes';
import synthesisRoutes from './src/routes/synthesisRoutes';
import { analyticsRouter } from './src/routes/analyticsRoutes';
import teamRoutes from './src/routes/teamRoutes';
import projectControlRoutes from './src/routes/projectControlRoutes';
import adminAiRoutes from './src/routes/adminAiRoutes';
import orionGlobalRoutes from './src/routes/orionGlobalRoutes';
import { cookieOptions, authRateLimiter, auditRateLimiter } from './src/routes/sharedServerHelpers';
import incidentRoutes from './src/routes/incidentRoutes';
import pracovniciRoutes from './src/routes/pracovniciRoutes';
import stateRoutes from './src/routes/stateRoutes';
import authRoutes from './src/routes/authRoutes';
import authSecurityRoutes from './src/routes/authSecurityRoutes';
import adminUsersRoutes from './src/routes/adminUsersRoutes';
import adminSystemRoutes from './src/routes/adminSystemRoutes';
import portalRoutes from './src/routes/portalRoutes';
import contentConfigRoutes from './src/routes/contentConfigRoutes';
import cmsRoutes from './src/routes/cmsRoutes';
import academyRoutes from './src/routes/academyRoutes';
import complianceRoutes from './src/routes/complianceRoutes';
import legalGdprRoutes from './src/routes/legalGdprRoutes';

dotenv.config();

if (process.env.GITHUB_TOKEN) {
  console.log('[System] GITHUB_TOKEN je přítomen v proměnných prostředí.');
} else {
  console.warn('[System] UPOZORNĚNÍ: GITHUB_TOKEN NENÍ nastaven v proměnných prostředí.');
}

// JWT_SECRET řeší AuthService při importu (dotenv + fail-closed v produkci,
// náhodný efemérní secret jen mimo produkci). Známý fallback secret se
// nikdy nepoužívá — kdokoliv by s ním mohl padělat tokeny.

// Helper for __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
// Port z prostředí (Docker/E2E), výchozí 3000 jako dosud.
const PORT = Number(process.env.PORT) || 3000;

// Zamezí pádu náhledu v AI Studiu, když není dostupná databáze postgres_db_dev
process.on('unhandledRejection', (reason: any) => {
  if (reason?.code === 'P1001' || reason?.message?.includes("Can't reach database server")) {
    console.warn('Databáze je nedostupná (preview režim).');
    return;
  }
  console.error('[Unhandled Rejection]:', reason);
});

app.use(cookieParser(process.env.JWT_SECRET));
app.use(express.json({ limit: '50mb' }));

// Basic Security Headers (Fallback to external Caddy config)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self), payment=(), usb=(), interest-cohort=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  // allow-popups: OAuth přihlášení přes popup potřebuje window.opener.
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  // HSTS is only safe to enforce over HTTPS or behind a proxy that sets X-Forwarded-Proto
  if (req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

app.use(parseAuthToken as any);

// HEALTH CHECK ROUTE
app.get('/api/health', async (req, res) => {
  applyStatusCors(req as any, res as any);
  const prismaClient = getPrismaClient();
  let dbStatus = 'disconnected';

  if (prismaClient) {
    try {
      await prismaClient.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch (err: any) {
      dbStatus = 'error';
    }
  }

  // Safe file read of release-metadata.json
  let fileMetadata: any = {};
  try {
    const metadataPath = path.join(process.cwd(), 'release-metadata.json');
    if (fs.existsSync(metadataPath)) {
      fileMetadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
    }
  } catch (err) {
    console.error('Failed to read release-metadata.json:', err);
  }

  // Veřejný health check: jen stav a verze. Detaily prostředí, databáze
  // a image patří do administrace, ne anonymnímu návštěvníkovi.
  res.json({
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
    project: PROJECT_SLUG,
    timestamp: new Date().toISOString(),
    database: dbStatus === 'connected' ? 'connected' : 'unavailable',
    release: {
      version: getAppVersion(process.env, fileMetadata.version),
    },
  });
});

// Initialize DB connectivity check without automatic startup schema/seed mutations (P0 Containment)
async function initializeApp() {
  const isProd = process.env.NODE_ENV === 'production';
  const dbConnected = await waitForDatabase(isProd ? 10 : 2);

  if (dbConnected) {
    console.log('[System] Databáze je dostupná. Automatické DB mutace při spuštění jsou zakázány (P0 Containment).');
  } else {
    console.warn('[System] Databáze není dostupná po všech pokusech. Aplikace běží v omezeném režimu.');
  }
}

initializeApp();

// Initialize e-Sbírka Cron Scheduler (3x daily: 03:00, 11:00, 19:00)
EsbirkaService.initCronScheduler();

// --- API ROUTES ---

app.use('/api/pages', pageRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/help', helpRoutes);
app.use('/api/portal/tickets', supportTicketRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/system', systemRoutes);
// Direct alias routes for webhook deployment
app.use(['/api/webhook/deploy', '/api/webhooks/github', '/api/webhook'], systemRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/admin/partners', adminPartnerRoutes);
app.use('/api/forum', forumRoutes);
app.use('/api', agentApiRoutes);
app.use('/api', agentAdminRoutes);
app.use('/api', sofieChatQueueRoutes);
app.use('/api', secretVaultRoutes);
app.use('/api', externalLegalRoutes);
app.use('/', seoRoutes);
app.use('/api/ecosystem', ecosystemRoutes);
app.use(controlIntegrationRoutes);
app.use('/api/custom-modules', customModuleRoutes);
app.use('/api/subjekty', subjektRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/coparent', coparentRoutes);
app.use('/api/analytics', analyticsRouter);
app.use('/api/team', teamRoutes);
app.use('/api/admin/project-control', projectControlRoutes);
app.use('/api/admin/ai', adminAiRoutes);

// --- INCIDENTS & HANDOVER LOGS ENDPOINTS ---
app.use(incidentRoutes);
app.use(['/api/admin/audits', '/api/admin/audit-center'], auditCenterRoutes);
app.use('/api/admin/orion', orionRoutes);
app.use('/api/orion', orionGlobalRoutes);
app.use('/api/admin/synthesis', synthesisRoutes);
app.use('/api/audit/share', publicAuditShareRouter);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/qa', qaRoutes);
app.use('/api/admin/agent', agentRoutes);
app.use(aiContextRoutes);

// Pracovnici community proposal & moderation endpoints
app.use(pracovniciRoutes);
app.post('/api/admin/pages/sync-modules', requireAuth as any, requireRole('ADMIN') as any, async (_req, res) => {
  try {
    const result = await ensureAllModulePagesExist();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Chyba při synchronizaci stránek modulů.' });
  }
});
import aiRoutes from './src/routes/aiRoutes';
app.use('/api/ai', aiRoutes);

// --- E-SBÍRKA / LAW SYNCHRONIZATION & CLIENT DB ENDPOINTS ---

// Config and quota status
app.use(stateRoutes);
app.use(authRoutes);
app.use(authSecurityRoutes);
app.use(adminUsersRoutes);
app.use(adminSystemRoutes);
app.use(portalRoutes);
app.use(contentConfigRoutes);
app.use(cmsRoutes);
app.use(academyRoutes);
app.use(complianceRoutes);
app.use(legalGdprRoutes);

async function startServer() {
  // --- TEST REPORT STATIC SERVING (Playwright & Midscene) ---
  const playwrightReportDir = path.resolve(process.cwd(), 'playwright-report');
  const midsceneRunDir = path.resolve(process.cwd(), 'midscene_run');

  // Test reporty můžou obsahovat screenshoty a data z administrace —
  // nikdy veřejně, jen přihlášený ADMIN+.
  app.use('/test-report', requireAuth as any, requireRole('ADMIN') as any);
  app.use('/test-report/midscene_run', express.static(midsceneRunDir));
  app.use('/test-report/midscene', express.static(midsceneRunDir));
  app.use('/test-report', express.static(playwrightReportDir));
  app.use('/test-report', express.static(midsceneRunDir));

  // Serve test report HTML or fallback message
  app.get(['/test-report', '/test-report/*'], (_req, res) => {
    const pwIndex = path.join(playwrightReportDir, 'index.html');
    if (fs.existsSync(pwIndex)) {
      return res.sendFile(pwIndex);
    }
    if (fs.existsSync(midsceneRunDir)) {
      try {
        const midsceneHtmls = fs.readdirSync(midsceneRunDir).filter((f) => f.endsWith('.html'));
        if (midsceneHtmls.length > 0) {
          return res.sendFile(path.join(midsceneRunDir, midsceneHtmls[0]));
        }
      } catch (e) {}
    }

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(`
      <!DOCTYPE html>
      <html lang="cs">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Vizuální E2E AI Test Report | Táta má právo</title>
        <style>body{font-family:system-ui,sans-serif;background:#020617;color:#f1f5f9;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:1rem} a{color:#93c5fd}</style>
      </head>
      <body class="bg-slate-950 text-slate-100 flex items-center justify-center min-h-screen p-4">
        <div class="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-6">
          <div class="w-16 h-16 bg-blue-600/20 text-blue-400 rounded-2xl flex items-center justify-center mx-auto border border-blue-500/30">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
          </div>
          <div>
            <h1 class="text-2xl font-black tracking-tight text-white mb-2">E2E AI Test Report</h1>
            <p class="text-xs text-slate-400 leading-relaxed">
              Zatím nebyl vygenerován žádný testovací report (Playwright / Midscene). Spusťte testy přímo z administrátorského rozhraní kliknutím na tlačítko <strong>„Spustit E2E AI Testy“</strong>.
            </p>
          </div>
          <div class="pt-2">
            <a href="/admin" class="inline-flex items-center justify-center gap-2 w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-colors shadow-lg shadow-blue-600/20">
              Přejít do Administrace
            </a>
          </div>
        </div>
      </body>
      </html>
    `);
  });

  // --- VITE INTEGRATION / STATIC SERVING ---

  // ==========================================
  // BRANDING (PUBLIC)
  // ==========================================
  app.get('/api/public/branding', async (req, res) => {
    try {
      const branding = await BrandingService.getActiveBranding();
      res.json(branding || {});
    } catch (err) {
      res.status(500).json({ error: 'Failed to fetch branding' });
    }
  });

  // ==========================================
  // BRANDING (ADMIN)
  // ==========================================
  app.get('/api/admin/branding', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
    try {
      const branding = await BrandingService.getActiveBranding();
      res.json(branding || {});
    } catch (err) {
      res.status(500).json({ error: 'Chyba při načítání brandingu' });
    }
  });

  app.get('/api/admin/branding/history', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
    try {
      const history = await BrandingService.getHistory();
      res.json(history);
    } catch (err) {
      res.status(500).json({ error: 'Chyba při načítání historie brandingu' });
    }
  });

  app.post('/api/admin/branding/validate', requireAuth as any, requireRole('ADMIN') as any, (req: AuthenticatedRequest, res) => {
    try {
      const { svg } = req.body;
      const result = sanitizeSvg(svg);
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ valid: false, error: err.message });
    }
  });

  app.put('/api/admin/branding', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
    try {
      const updated = await BrandingService.saveNewVersion(req.body, (req.user as any).email || (req.user as any).id);
      await AuditService.recordLog('UPDATE', 'BRANDING', `Vytvořena nová verze brandingu (${updated.version})`, req.user);
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/admin/branding/restore/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
    try {
      const restored = await BrandingService.restoreVersion(req.params.id, (req.user as any).email || (req.user as any).id);
      await AuditService.recordLog('RESTORE', 'BRANDING', `Obnovena verze brandingu (${restored.version})`, req.user);
      res.json(restored);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/admin/branding/reset', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
    try {
      const restored = await BrandingService.restoreDefault((req.user as any).email || (req.user as any).id);
      await AuditService.recordLog('RESET', 'BRANDING', `Obnoven výchozí branding`, req.user);
      res.json(restored);
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  // Fallback pro neexistující /api/* — až ZA všemi API routami vč. brandingu,
  // jinak by je Express nikdy nedosáhl (audit 18. 12. 2026).
  // Fallback pro neexistující /api/* endpointy - VŽDY vrací JSON
  app.use('/api', (req, res) => {
    res.status(404).json({ success: false, error: `API endpoint nenalezen: ${req.method} ${req.originalUrl}` });
  });

  // Obecný error handler pro /api/* endpointy (zachytí všechny next(err) nebo throw v synchronním kódu bez catch)
  app.use('/api', (err: any, req: any, res: any, next: any) => {
    console.error('[API Error]', err);
    res.status(500).json({ success: false, error: 'Interní chyba serveru na API vrstvě.' });
  });

  let viteMiddleware: any = null;
  const viteReadyPromise = (async () => {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        configFile: './vite.config.ts',
        server: {
          middlewareMode: true,
          allowedHosts: ['tatovacesta.cz', 'dev3.tatovacesta.cz', '.run.app', 'localhost'],
        },
        appType: 'spa',
      });
      viteMiddleware = vite.middlewares;
      console.log('[System] Vite development middleware připraven.');
      return vite;
    }
    return null;
  })().catch((err) => {
    console.error('[System] Chyba při inicializaci Vite middleware:', err);
    return null;
  });

  // Frontend routing & Vite middleware handler
  app.use(async (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/test-report')) {
      return next();
    }
    if (process.env.NODE_ENV !== 'production') {
      if (!viteMiddleware) {
        await viteReadyPromise;
      }
      if (viteMiddleware) {
        return viteMiddleware(req, res, next);
      }
    }
    next();
  });
  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(process.cwd(), "dist");
    // Serverový bundle a sourcemapy leží ve stejném dist/ jako veřejné
    // soubory, ale ven nesmí: přímý odkaz /server.js(.map) ani žádná
    // *.map se neservíruje, i kdyby soubor na disku existoval.
    app.use((req, res, next) => {
      if (/^\/server\.js(?:\.map)?$/.test(req.path) || req.path.endsWith(".map")) {
        return res.status(404).json({ error: "Not found" });
      }
      next();
    });
    // Hashované assety jsou neměnné; index, service worker a verze se
    // nikdy nesmí držet v cache, jinak po nasazení odkazují na smazané
    // chunky („Failed to fetch dynamically imported module").
    app.use("/assets", express.static(path.join(distPath, "assets"), {
      immutable: true,
      maxAge: "1y",
    }));
    app.use("/fonts", express.static(path.join(distPath, "fonts")));
    // Veřejné statické soubory z public/ (logo, ikony, manifest, sw.js):
    // bez toho catch-all vracel index.html i pro /images/logo.webp
    // a logo v hlavičce bylo rozbité.
    app.use(express.static(distPath, {
      index: false,
      setHeaders: (res, filePath) => {
        if (/\/(?:index\.html|sw\.js|version\.json|manifest\.json)$/.test(filePath)) {
          res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
        }
      },
    }));
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }


  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Táta má právo] Core & API Server running on port ${PORT}`);
    // Outbox worker startuje az s naslouchajicim serverem, staticky
    // importovany a idempotentni; chyba startu se loguje, nepolyka.
    try {
      startEmailOutboxWorker();
      console.log('[Outbox] worker spuštěn.');
    } catch (err: any) {
      console.error('[Outbox] worker se nepodařilo spustit:', err?.message || err);
    }
  });

  // Tajemství z trezoru majitele do konfigurace backendu (fallback .env);
  // obnova každých 5 minut kvůli rotaci klíčů bez restartu.
  loadVaultSecretsIntoEnv().catch(() => {});
  setInterval(() => loadVaultSecretsIntoEnv().catch(() => {}), 5 * 60 * 1000).unref?.();

  // Připomínky termínů a lhůt push notifikací (24 h předem, jednou)
  startReminderScheduler();

  // Synthesis Control heartbeat (příprava, výchozí vypnuté; bez env se nic nevolá)
  if (controlConfigured()) {
    const beat = () => sendHeartbeat(getAppVersion()).catch(() => false);
    beat();
    setInterval(beat, 5 * 60 * 1000).unref?.();
  }

  // Background DB health check - performed non-blockingly so app.listen opens port 3000 immediately
  setTimeout(async () => {
    try {
      if (process.env.DATABASE_URL) {
        const isDbReachable = await checkDatabaseReachable();
        if (isDbReachable) {
          console.log('[System] PostgreSQL databáze je dostupná.');
          try {
            await ComplianceService.ensureLegalPack20Drafts();
            console.log('[System] Legal Pack 2.0 pracovní drafty synchronizovány (DRAFT režim).');
            await ensureShortHomepage();
            await ensurePublishedSeedArticles();
            await ensurePublishedSeedStudies();
            await ensureRegistrRozsireniSubjekty();
            await ensureAcademyContentSeed();
            await aiModelRegistry.init();
          } catch (syncErr) {
            console.warn('[System] Upozornění při synchronizaci Legal Pack 2.0 draftů:', syncErr);
          }
        } else {
          console.info('[System] PostgreSQL databáze na DATABASE_URL není dostupná.');
          await ComplianceService.ensureLegalPack20Drafts();
        }
      } else {
        console.log('[System] DATABASE_URL chybí, přeskakuji Prisma inicializaci.');
        markPrismaUnavailable('DATABASE_URL is missing');
        await ComplianceService.ensureLegalPack20Drafts();
      }
    } catch (error) {
      console.warn('[System] Upozornění při kontrole databáze:', error);
      markPrismaUnavailable(error);
      try {
        await ComplianceService.ensureLegalPack20Drafts();
      } catch (e) {
        // ignore
      }
    }
  }, 100);
}

startServer().catch((err) => {
  console.error('[System] Chyba při spouštění serveru:', err);
});
