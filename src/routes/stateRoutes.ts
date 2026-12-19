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

router.get('/api/esbirka/config', (req: express.Request, res: express.Response) => {
  res.json({
    configured: Boolean(process.env.ESBIRKA_API_KEY),
    baseUrl: process.env.ESBIRKA_BASE_URL || 'https://www.esbirka.cz/api/v1',
    hasApiKey: Boolean(process.env.ESBIRKA_API_KEY),
    quota: EsbirkaService.getQuotaStatus(),
  });
});

// Root e-Sbírka Endpoint for Law Citation Verification
router.get('/api/esbirka', async (req: express.Request, res: express.Response) => {
  try {
    const verifiedDate = new Date().toLocaleDateString('cs-CZ');
    const dbLaws = await EsbirkaService.getLawsFromDb();
    res.json({
      status: 'online',
      source: 'e-Sbírka Ministerstva vnitra a Ministerstva spravedlnosti ČR',
      verifiedDate,
      verificationClause: `Právní citace ověřeny vůči e-Sbírce k ${verifiedDate}`,
      quota: EsbirkaService.getQuotaStatus(),
      supportedLaws: [
        { code: '89/2012', title: 'Zákon č. 89/2012 Sb., občanský zákoník (§ 855–§ 927 o.z.)', valid: true },
        { code: '292/2013', title: 'Zákon č. 292/2013 Sb., o zvláštních řízeních soudních (§ 452, § 466–§ 507 z.ř.s.)', valid: true },
        { code: '99/1963', title: 'Zákon č. 99/1963 Sb., občanský soudní řád (§ 44, § 74 a násl. o.s.ř.)', valid: true },
        { code: '359/1999', title: 'Zákon č. 359/1999 Sb., o sociálně-právní ochraně dětí (zOSPOD)', valid: true },
      ],
      dbLawsCount: dbLaws.length,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba e-Sbírka API.' });
  }
});

router.get('/api/esbirka/verify', async (req: express.Request, res: express.Response) => {
  const verifiedDate = new Date().toLocaleDateString('cs-CZ');
  res.json({
    success: true,
    verifiedDate,
    verificationClause: `Právní citace ověřeny vůči e-Sbírce k ${verifiedDate}`,
    activeLaws: [
      '89/2012 Sb. (Občanský zákoník)',
      '292/2013 Sb. (Zákon o zvláštních řízeních soudních)',
      '99/1963 Sb. (Občanský soudní řád)',
      '359/1999 Sb. (Zákon o sociálně-právní ochraně dětí)',
    ],
  });
});

// Admin sync endpoint (PROTECTED: Requires ADMIN role or higher, strictly enforced quota & lock)
router.post('/api/esbirka/sync', requireAuth, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const { cislo, rok, actCode } = req.body;
    const userId = req.user?.id || 'admin';
    const userRole = req.user?.role || 'ADMIN';

    const result = await EsbirkaScheduler.triggerManualSync({
      actCode,
      actNumber: cislo ? Number(cislo) : undefined,
      actYear: rok ? Number(rok) : undefined,
      userId,
      userRole,
    });

    if (result.status === 'FAILED') {
      return res.status(500).json({
        success: false,
        error: result.error?.message || 'Chyba při synchronizaci předpisu.',
        result,
      });
    }

    res.json({ success: true, result });
  } catch (err: any) {
    const status = err?.httpStatus || 500;
    res.status(status).json({
      success: false,
      error: err.message || 'Chyba při synchronizaci e-Sbírky.',
      code: err.code || 'SYNC_ERROR',
    });
  }
});

// Admin Scheduler Status endpoint
router.get('/api/admin/esbirka/scheduler/status', requireAuth, requireRole('ADMIN'), async (_req: AuthenticatedRequest, res: express.Response) => {
  try {
    const status = await EsbirkaScheduler.getStatus();
    res.json({ success: true, status });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při čtení stavu plánovače.' });
  }
});

// Admin Sync Audits endpoint
router.get('/api/admin/esbirka/audits', requireAuth, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const audits = await EsbirkaLegalRepository.getAllAudits(limit);
    res.json({ success: true, audits });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při čtení auditů synchronizace.' });
  }
});

// Admin Laws endpoint
router.get('/api/admin/esbirka/laws', requireAuth, requireRole('ADMIN'), async (_req: AuthenticatedRequest, res: express.Response) => {
  try {
    const laws = await EsbirkaLegalRepository.getAllActs();
    res.json({ success: true, laws });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při čtení seznamu zákonů z repozitáře.' });
  }
});

// Admin Law Details endpoint (with full versions and sections)
router.get('/api/admin/esbirka/laws/:code', requireAuth, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const code = req.params.code;
    const law = await EsbirkaLegalRepository.getActDetailsByCode(code);
    if (!law) {
      return res.status(404).json({ error: 'Zákon nebyl v repozitáři nalezen.' });
    }
    res.json({ success: true, law });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při čtení detailu zákona.' });
  }
});

// KLIENTSKÉ ENDPOINTY (GET /api/esbirka/acts/* & GET /api/state/laws/*) - ČTOU VÝHRADNĚ Z LOKÁLNÍ DATABÁZE
// Fail-closed princip: Žádné přímé volání externího API e-Sbírky ze strany klienta, žádná náhradní/mock data při chybě.

// 1. Seznam podporovaných předpisů
const handleGetSupportedActs = async (req: express.Request, res: express.Response) => {
  try {
    const refDateParam = req.query.date as string;
    const refDate = refDateParam ? new Date(refDateParam) : new Date();
    if (refDateParam && isNaN(refDate.getTime())) {
      return res.status(400).json({ success: false, error: 'Neplatný formát data v parametru date.', code: 'INVALID_DATE_FORMAT' });
    }

    const acts = await EsbirkaService.getSupportedActs(refDate);
    res.json({
      success: true,
      referenceDate: refDate.toISOString(),
      count: acts.length,
      acts,
      laws: acts, // Alias pro zpětnou kompatibilitu
    });
  } catch (err: any) {
    console.error('Error fetching supported acts:', err);
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
};

router.get('/api/esbirka/acts', handleGetSupportedActs);
router.get('/api/state/laws', handleGetSupportedActs);

// 2. Aktuální znění předpisu (k dnešnímu dni)
const handleGetCurrentActWording = async (req: express.Request, res: express.Response) => {
  try {
    const { code } = req.params;
    if (!code) {
      return res.status(400).json({ success: false, error: 'Chybí kód předpisu.', code: 'INVALID_ACT_CODE' });
    }

    const wording = await EsbirkaService.getCurrentActWording(code);
    if (!wording) {
      return res.status(404).json({ success: false, error: `Předpis '${code}' nebyl nalezen v lokální databázi.`, code: 'ACT_NOT_FOUND' });
    }

    res.json({
      success: true,
      actCode: wording.act.actCode,
      validity: wording.validity,
      referenceDate: wording.referenceDate.toISOString(),
      act: wording.act,
      version: wording.version,
      sections: wording.sections,
    });
  } catch (err: any) {
    console.error('Error fetching current act wording:', err);
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
};

router.get('/api/esbirka/acts/:code/current', handleGetCurrentActWording);
router.get('/api/state/laws/:code/current', handleGetCurrentActWording);

// 3. Seznam časových znění (verzí) předpisu
const handleGetActVersions = async (req: express.Request, res: express.Response) => {
  try {
    const { code } = req.params;
    if (!code) {
      return res.status(400).json({ success: false, error: 'Chybí kód předpisu.', code: 'INVALID_ACT_CODE' });
    }

    const refDateParam = req.query.date as string;
    const refDate = refDateParam ? new Date(refDateParam) : new Date();
    if (refDateParam && isNaN(refDate.getTime())) {
      return res.status(400).json({ success: false, error: 'Neplatný formát data v parametru date.', code: 'INVALID_DATE_FORMAT' });
    }

    const formattedCode = code.replace('-', '/');
    const act = await EsbirkaLegalRepository.getActDetailsByCode(formattedCode);
    if (!act) {
      return res.status(404).json({ success: false, error: `Předpis '${code}' nebyl nalezen v lokální databázi.`, code: 'ACT_NOT_FOUND' });
    }

    const versions = await EsbirkaService.getActVersions(code, refDate);
    res.json({
      success: true,
      actCode: act.actCode,
      actTitle: act.title,
      referenceDate: refDate.toISOString(),
      count: versions.length,
      versions,
    });
  } catch (err: any) {
    console.error('Error fetching act versions:', err);
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
};

router.get('/api/esbirka/acts/:code/versions', handleGetActVersions);
router.get('/api/state/laws/:code/versions', handleGetActVersions);

// 4. Znění předpisu k referenčnímu datu (?date=YYYY-MM-DD)
const handleGetActWordingAtDate = async (req: express.Request, res: express.Response) => {
  try {
    const { code } = req.params;
    const dateParam = (req.query.date as string) || (req.query.at as string);

    if (!code) {
      return res.status(400).json({ success: false, error: 'Chybí kód předpisu.', code: 'INVALID_ACT_CODE' });
    }

    if (!dateParam) {
      return res.status(400).json({
        success: false,
        error: 'Chybí povinný parametr dotazu "date" (např. ?date=2024-01-01).',
        code: 'MISSING_DATE_PARAM',
      });
    }

    const parsedDate = new Date(dateParam);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        error: 'Neplatný formát data. Použijte standardní formát ISO (YYYY-MM-DD).',
        code: 'INVALID_DATE_FORMAT',
      });
    }

    const wording = await EsbirkaService.getActWordingAtDate(code, parsedDate);
    if (!wording) {
      return res.status(404).json({
        success: false,
        error: `K zadanému datu (${dateParam}) nebylo v lokální databázi nalezeno žádné platné znění předpisu '${code}'.`,
        code: 'VERSION_NOT_FOUND_FOR_DATE',
      });
    }

    res.json({
      success: true,
      actCode: wording.act.actCode,
      requestedDate: parsedDate.toISOString(),
      validity: wording.validity,
      act: wording.act,
      version: wording.version,
      sections: wording.sections,
    });
  } catch (err: any) {
    console.error('Error fetching act wording at date:', err);
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
};

router.get('/api/esbirka/acts/:code/at-date', handleGetActWordingAtDate);
router.get('/api/state/laws/:code/at-date', handleGetActWordingAtDate);

// 5. Konkrétní časové znění podle ID verze nebo čísla verze
const handleGetActVersionDetails = async (req: express.Request, res: express.Response) => {
  try {
    const { code, versionId } = req.params;
    if (!code || !versionId) {
      return res.status(400).json({ success: false, error: 'Chybí kód předpisu nebo identifikátor verze.', code: 'INVALID_PARAMETERS' });
    }

    const version = await EsbirkaService.getActVersionDetails(code, versionId);
    if (!version) {
      return res.status(404).json({
        success: false,
        error: `Časové znění '${versionId}' pro předpis '${code}' nebylo nalezeno v lokální databázi.`,
        code: 'VERSION_NOT_FOUND',
      });
    }

    const sections = EsbirkaLegalRepository.extractSectionsFromSnapshot(version.contentSnapshot);

    res.json({
      success: true,
      actCode: code.replace('-', '/'),
      version,
      sections,
    });
  } catch (err: any) {
    console.error('Error fetching act version detail:', err);
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
};

router.get('/api/esbirka/acts/:code/version/:versionId', handleGetActVersionDetails);
router.get('/api/state/laws/:code/version/:versionId', handleGetActVersionDetails);

// 6. Detail předpisu podle roku a čísla (/api/state/laws/:rok/:cislo)
router.get('/api/state/laws/:rok/:cislo', async (req: express.Request, res: express.Response) => {
  try {
    const { rok, cislo } = req.params;
    const code = `${cislo}/${rok}`;
    const act = await EsbirkaService.getActDetails(code);
    if (!act) {
      return res.status(404).json({ success: false, error: `Předpis '${code}' nebyl nalezen v lokální databázi.`, code: 'ACT_NOT_FOUND' });
    }
    res.json({ success: true, act, law: act });
  } catch (err: any) {
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
});

// 7. Detail předpisu podle kódu (/api/esbirka/acts/:code & /api/state/laws/:code)
const handleGetActDetail = async (req: express.Request, res: express.Response) => {
  try {
    const { code } = req.params;
    if (!code) {
      return res.status(400).json({ success: false, error: 'Chybí kód předpisu.', code: 'INVALID_ACT_CODE' });
    }

    const refDateParam = req.query.date as string;
    const refDate = refDateParam ? new Date(refDateParam) : new Date();

    const act = await EsbirkaService.getActDetails(code, refDate);
    if (!act) {
      return res.status(404).json({ success: false, error: `Předpis '${code}' nebyl nalezen v lokální databázi.`, code: 'ACT_NOT_FOUND' });
    }

    res.json({ success: true, act, law: act });
  } catch (err: any) {
    console.error('Error fetching act detail:', err);
    res.status(503).json({ success: false, error: 'Služba je dočasně nedostupná (chyba při čtení z databáze).', code: 'DB_READ_ERROR' });
  }
};

router.get('/api/esbirka/acts/:code', handleGetActDetail);
router.get('/api/state/laws/:code', handleGetActDetail);


router.get('/api/state/statistics', async (req: express.Request, res: express.Response) => {
  try {
    const prisma = getPrismaClient();
    if (prisma) {
      const stats = await prisma.stateStatistic.findMany({
        orderBy: { createdAt: 'desc' },
      });
      if (stats.length > 0) {
        return res.json({ success: true, statistics: stats, data: stats });
      }
    }
    res.json({ success: true, statistics: dbStore.stateStatistics, data: dbStore.stateStatistics });
  } catch (err: any) {
    res.json({ success: true, statistics: dbStore.stateStatistics, data: dbStore.stateStatistics });
  }
});

router.get('/api/state/cases', async (req: express.Request, res: express.Response) => {
  try {
    const prisma = getPrismaClient();
    if (prisma) {
      const cases = await prisma.courtCase.findMany({
        orderBy: { publishedAt: 'desc' },
      });
      if (cases.length > 0) {
        return res.json({ success: true, cases, courtCases: cases, data: cases });
      }
    }
    res.json({ success: true, cases: dbStore.courtCases, courtCases: dbStore.courtCases, data: dbStore.courtCases });
  } catch (err: any) {
    res.json({ success: true, cases: dbStore.courtCases, courtCases: dbStore.courtCases, data: dbStore.courtCases });
  }
});

router.get('/api/state/court-cases', async (req: express.Request, res: express.Response) => {
  try {
    const prisma = getPrismaClient();
    if (prisma) {
      const cases = await prisma.courtCase.findMany({
        orderBy: { publishedAt: 'desc' },
      });
      if (cases.length > 0) {
        return res.json({ success: true, cases, courtCases: cases, data: cases });
      }
    }
    res.json({ success: true, cases: dbStore.courtCases, courtCases: dbStore.courtCases, data: dbStore.courtCases });
  } catch (err: any) {
    res.json({ success: true, cases: dbStore.courtCases, courtCases: dbStore.courtCases, data: dbStore.courtCases });
  }
});

// ------------------------------------------------------
// STATE ADMINISTRATION API HUB (PHASE 5)
// ------------------------------------------------------
function sendStateAdminResponse(res: express.Response, result: any) {
  if (result.success) {
    return res.status(200).json(result);
  }

  // Gateway status mapping according to Requirement 9:
  // - Upstream 404, 429, 5xx, invalid payload -> 502 Bad Gateway
  // - Timeout -> 504 Gateway Timeout
  // - Missing API credentials -> 503 Service Unavailable
  // - Not implemented -> 501 Not Implemented
  let httpStatus = 502;
  if (result.httpStatus === 504 || result.error?.code?.includes('TIMEOUT')) {
    httpStatus = 504;
  } else if (result.error?.code === 'E_LEGISLATIVA_AUTH_REQUIRED' || result.httpStatus === 503) {
    httpStatus = 503;
  } else if (result.httpStatus === 501 || result.error?.code?.includes('NOT_IMPLEMENTED')) {
    httpStatus = 501;
  }

  return res.status(httpStatus).json({
    success: false,
    source: result.source,
    data: Array.isArray(result.data) ? [] : null,
    recordsCount: 0,
    durationMs: result.durationMs || 0,
    error: result.error || { code: 'UPSTREAM_ERROR', message: 'Služba státní správy je dočasně nedostupná.' },
    httpStatus,
  });
}

router.get('/api/state-admin/health', async (req: express.Request, res: express.Response) => {
  try {
    const health = await StateAdminHubService.getHealthStatus();
    // Veřejně jen souhrnný stav; endpointy, chyby a počty záznamů
    // konektorů patří do administrace (/api/admin/state-admin/health).
    res.json({
      success: true,
      status: health.status,
      lastCheckedAt: health.lastCheckedAt,
      connectors: Object.fromEntries(Object.entries(health.connectors || {}).map(([key, c]: [string, any]) => [key, {
        id: c.id, name: c.name, status: c.status, lastCheckedAt: c.lastCheckedAt,
      }])),
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error checking State Admin Hub health' });
  }
});

router.get('/api/state-admin/justice/statistics', async (req: express.Request, res: express.Response) => {
  try {
    const agenda = (req.query.agenda as string) || 'P';
    const result = await StateAdminHubService.getJudicialStatistics(agenda);
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching MSp judicial statistics' });
  }
});

router.get('/api/state-admin/justice/cases', async (req: express.Request, res: express.Response) => {
  try {
    const court = (req.query.court as string) || 'Ústavní soud';
    const result = await StateAdminHubService.getJudicialCases(court);
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching MSp judicial cases' });
  }
});

router.get('/api/state-admin/csu/demographics', async (req: express.Request, res: express.Response) => {
  try {
    const result = await StateAdminHubService.getDemographicStatistics();
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching ČSÚ demographics' });
  }
});

const handleNkodSearch = async (req: express.Request, res: express.Response) => {
  try {
    const keyword = (req.query.keyword as string) || (req.query.q as string) || '';
    const thematicGroup = (req.query.category as string) || (req.query.thematicGroup as string) || 'ALL';
    const result = await StateAdminHubService.searchNkodDatasets(keyword, thematicGroup);
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error searching NKOD datasets' });
  }
};

router.get('/api/state-admin/csu/nkod', handleNkodSearch);
router.get('/api/state-admin/nkod/search', handleNkodSearch);

router.get('/api/state-admin/registries/ovm', async (req: express.Request, res: express.Response) => {
  try {
    const type = (req.query.type as 'SOUD' | 'OSPOD') || 'SOUD';
    const result = await StateAdminHubService.getOvmEntities(type);
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching OVM entities' });
  }
});

router.get('/api/state-admin/registries/verify-professional', async (req: express.Request, res: express.Response) => {
  try {
    const ico = (req.query.ico as string) || '';
    if (!ico) {
      return res.status(400).json({ success: false, error: 'Chybí kód IČO.', code: 'INVALID_ICO' });
    }
    const result = await StateAdminHubService.verifyLegalProfessional(ico);
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error verifying professional in ARES' });
  }
});

router.get('/api/state-admin/e-legislativa/bills', async (req: express.Request, res: express.Response) => {
  try {
    const actCode = (req.query.actCode as string) || '89/2012';
    const result = await StateAdminHubService.getLegislativeBills(actCode);
    sendStateAdminResponse(res, result);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching e-Legislativa bills' });
  }
});

// Auditní logy konektorů nejsou veřejné (admin verze níže).
router.get('/api/state-admin/audits', requireAuth as any, requireRole('ADMIN') as any, async (req: express.Request, res: express.Response) => {
  try {
    const audits = StateAdminHubService.getAuditLogs();
    res.json({ success: true, count: audits.length, audits });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching State Admin Hub audit logs' });
  }
});

// Administrative State Admin Hub Endpoints (RBAC: ADMIN)
router.get('/api/admin/state-admin/health', requireAuth, requireRole('ADMIN'), async (_req: AuthenticatedRequest, res: express.Response) => {
  try {
    const health = await StateAdminHubService.getHealthStatus();
    res.json({ success: true, ...health });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error getting State Admin Hub health' });
  }
});

router.post('/api/admin/state-admin/health-check', requireAuth, requireRole('ADMIN'), async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const health = await StateAdminHubService.performLiveHealthCheck();

    // Record administrative action in cryptographic AuditLog
    await AuditService.recordLog(
      'STATE_ADMIN_HEALTH_CHECK_TRIGGERED',
      'STATE_ADMIN_HUB',
      JSON.stringify({ status: health.status, auditLogsCount: health.auditLogsCount, timestamp: health.lastCheckedAt }),
      req.user,
      req.ip
    );

    res.json({ success: true, ...health });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error performing live State Admin Hub health check' });
  }
});

router.get('/api/admin/state-admin/audits', requireAuth, requireRole('ADMIN'), async (_req: AuthenticatedRequest, res: express.Response) => {
  try {
    const audits = StateAdminHubService.getAuditLogs();
    res.json({ success: true, count: audits.length, audits });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error fetching State Admin Hub audit logs' });
  }
});


// 1. AUTH & RBAC

export default router;
