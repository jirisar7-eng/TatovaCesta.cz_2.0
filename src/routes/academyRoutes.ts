import { getClearCookieOptions } from '../utils/cookieUtils';
import { resolveSafeUploadPath, isPdfBuffer } from '../utils/safeUploadPath';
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
import { publicStatusFilter, isVisibleStatus } from '../utils/publishedVisibility';

const router = express.Router();

router.get('/api/cms/studies', async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const studies = await StudyService.getStudies({
      status: publicStatusFilter((req as any).user, status as string),
      category: category as string,
      search: search as string,
    });
    res.json(studies);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/studies/slug/:slug', async (req, res) => {
  try {
    const study = await StudyService.getStudyBySlug(req.params.slug);
    if (!isVisibleStatus(study as any, (req as any).user)) {
      return res.status(404).json({ error: 'Vědecká studie nenalezena.' });
    }
    res.json(study);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/studies/:id', async (req, res) => {
  try {
    const study = await StudyService.getStudyById(req.params.id);
    if (!isVisibleStatus(study as any, (req as any).user)) {
      return res.status(404).json({ error: 'Vědecká studie nenalezena.' });
    }
    res.json(study);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/studies', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const study = await StudyService.createStudy(req.body, req.user);
    res.json(study);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/studies/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const study = await StudyService.updateStudy(req.params.id, req.body, req.user);
    res.json(study);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/studies/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await StudyService.deleteStudy(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- WIKI / ENCYKLOPEDIE CMS ROUTES ---
router.get('/api/cms/wiki', async (req, res) => {
  try {
    const { status, category, search, letter } = req.query;
    const terms = await CmsService.getWikiTerms({
      status: publicStatusFilter((req as any).user, status as string),
      category: category as string,
      search: search as string,
      letter: letter as string,
    });
    res.json(terms);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/wiki/slug/:slug', async (req, res) => {
  try {
    const term = await CmsService.getWikiTermBySlug(req.params.slug);
    if (!isVisibleStatus(term as any, (req as any).user)) {
      return res.status(404).json({ error: 'Wiki pojem nenalezen.' });
    }
    res.json(term);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/wiki/:id', async (req, res) => {
  try {
    const term = await CmsService.getWikiTermById(req.params.id);
    if (!isVisibleStatus(term as any, (req as any).user)) {
      return res.status(404).json({ error: 'Wiki pojem nenalezen.' });
    }
    res.json(term);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/wiki', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const term = await CmsService.createWikiTerm(req.body, req.user);
    res.json(term);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/wiki/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const term = await CmsService.updateWikiTerm(req.params.id, req.body, req.user);
    res.json(term);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/wiki/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteWikiTerm(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// --- LEGAL GUIDES / PRÁVNÍ PRŮVODCI CMS ROUTES ---
router.get('/api/cms/legal-guides', async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const guides = await CmsService.getLegalGuides({
      status: publicStatusFilter((req as any).user, status as string),
      category: category as string,
      search: search as string,
    });
    res.json(guides);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/legal-guides/slug/:slug', async (req, res) => {
  try {
    const guide = await CmsService.getLegalGuideBySlug(req.params.slug);
    if (!isVisibleStatus(guide as any, (req as any).user)) {
      return res.status(404).json({ error: 'Právní průvodce nenalezen.' });
    }
    res.json(guide);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/legal-guides/:id', async (req, res) => {
  try {
    const guide = await CmsService.getLegalGuideById(req.params.id);
    if (!isVisibleStatus(guide as any, (req as any).user)) {
      return res.status(404).json({ error: 'Právní průvodce nenalezen.' });
    }
    res.json(guide);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/legal-guides', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const guide = await CmsService.createLegalGuide(req.body, req.user);
    res.json(guide);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/legal-guides/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const guide = await CmsService.updateLegalGuide(req.params.id, req.body, req.user);
    res.json(guide);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/legal-guides/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteLegalGuide(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ------------------------------------------------------
// VIDEOTÉKA / ACADEMY VIDEOS (CMS API)
// ------------------------------------------------------

router.get('/api/cms/videos', async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const items = await CmsService.getVideos({
      status: publicStatusFilter((req as any).user, status as string),
      category: category as string,
      search: search as string,
    });
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/videos/slug/:slug', async (req, res) => {
  try {
    const item = await CmsService.getVideoBySlug(req.params.slug);
    if (!isVisibleStatus(item as any, (req as any).user)) {
      return res.status(404).json({ error: 'Video nenalezeno' });
    }
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/videos/:id', async (req, res) => {
  try {
    const item = await CmsService.getVideoById(req.params.id);
    if (!isVisibleStatus(item as any, (req as any).user)) {
      return res.status(404).json({ error: 'Video nenalezeno' });
    }
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/videos', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.createVideo(req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/videos/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.updateVideo(req.params.id, req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/videos/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteVideo(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ------------------------------------------------------
// KVÍZY A TESTY / QUIZZES (CMS API)
// ------------------------------------------------------

router.get('/api/cms/quizzes', async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const items = await CmsService.getQuizzes({
      status: publicStatusFilter((req as any).user, status as string),
      category: category as string,
      search: search as string,
    });
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/quizzes/slug/:slug', async (req, res) => {
  try {
    const item = await CmsService.getQuizBySlug(req.params.slug);
    if (!isVisibleStatus(item as any, (req as any).user)) {
      return res.status(404).json({ error: 'Kvíz nenalezen' });
    }
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/quizzes/:id', async (req, res) => {
  try {
    const item = await CmsService.getQuizById(req.params.id);
    if (!isVisibleStatus(item as any, (req as any).user)) {
      return res.status(404).json({ error: 'Kvíz nenalezen' });
    }
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/quizzes', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.createQuiz(req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/quizzes/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.updateQuiz(req.params.id, req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/quizzes/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteQuiz(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ------------------------------------------------------
// PROCESNÍ CHYBY / MEMENTO (CMS API)
// ------------------------------------------------------

router.get('/api/cms/memento', async (req, res) => {
  try {
    const { status, category, search } = req.query;
    const items = await CmsService.getMementoCases({
      status: publicStatusFilter((req as any).user, status as string),
      category: category as string,
      search: search as string,
    });
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/memento/slug/:slug', async (req, res) => {
  try {
    const item = await CmsService.getMementoCaseBySlug(req.params.slug);
    if (!isVisibleStatus(item as any, (req as any).user)) {
      return res.status(404).json({ error: 'Memento případ nenalezen' });
    }
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/memento/:id', async (req, res) => {
  try {
    const item = await CmsService.getMementoCaseById(req.params.id);
    if (!isVisibleStatus(item as any, (req as any).user)) {
      return res.status(404).json({ error: 'Memento případ nenalezen' });
    }
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/memento', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.createMementoCase(req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/memento/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.updateMementoCase(req.params.id, req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/memento/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteMementoCase(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});


// PDF Upload Route for Studies (Atomic MinIO Object Store + ClamAV Antivirus Scan)
router.post('/api/cms/studies/upload-pdf', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  let uploadedObjectKey: string | null = null;
  let uploadedBucket: string | null = null;

  try {
    const { fileName, fileData, mimeType, size } = req.body;
    if (!fileName || !fileData) {
      return res.status(400).json({ error: 'Chybí název souboru nebo binární data.' });
    }

    if (!fileName.toLowerCase().endsWith('.pdf')) {
      return res.status(400).json({ error: 'Povoleny jsou výhradně soubory ve formátu PDF.' });
    }

    if (mimeType && mimeType !== 'application/pdf') {
      return res.status(400).json({ error: 'Neplatný MIME typ. Vyžadován application/pdf.' });
    }

    const MAX_SIZE = 50 * 1024 * 1024;
    if (size && size > MAX_SIZE) {
      return res.status(400).json({ error: 'Velikost souboru přesahuje maximální povolený limit 50 MB.' });
    }

    const base64Content = typeof fileData === 'string' && fileData.includes('base64,') ? fileData.split('base64,')[1] : fileData;
    const buffer = Buffer.from(String(base64Content || ''), 'base64');
    // Skutečná velikost a obsah, ne jen deklarované pole size/mimeType.
    if (buffer.length === 0 || buffer.length > MAX_SIZE) {
      return res.status(400).json({ error: 'Velikost souboru přesahuje maximální povolený limit 50 MB.' });
    }
    if (!isPdfBuffer(buffer)) {
      return res.status(400).json({ error: 'Soubor není platné PDF.' });
    }

    // 1. ClamAV Antivirus Scan
    try {
      await ClamAvService.scanBuffer(buffer);
    } catch (scanErr: any) {
      console.error('[Upload Aborted] ClamAV antivirus scan rejected file:', scanErr.message);
      return res.status(400).json({
        error: `Antivirová kontrola (ClamAV) zamítla soubor: ${scanErr.message}`,
        scanStatus: 'REJECTED'
      });
    }

    // 2. Upload to MinIO / S3 Object Storage
    const uploadResult = await MinioStorageService.uploadPdf(buffer, fileName);
    uploadedObjectKey = uploadResult.objectKey;
    uploadedBucket = uploadResult.bucket;

    // 3. Register Media item in CMS
    const mediaItem = await CmsService.addMediaItem({
      name: fileName,
      url: uploadResult.pdfUrl,
      type: 'document',
      mimeType: 'application/pdf',
      size: uploadResult.size,
      scanStatus: 'CLEAN',
      storageProvider: 'MinIO',
    }, req.user);

    res.json({
      success: true,
      url: uploadResult.pdfUrl,
      s3Bucket: uploadResult.bucket,
      s3ObjectKey: uploadResult.objectKey,
      storageProvider: uploadResult.storageProvider,
      fileHash: uploadResult.fileHash,
      mediaId: mediaItem.id,
      size: uploadResult.size,
      mimeType: 'application/pdf',
      scanStatus: 'CLEAN',
      message: 'PDF dokument byl úspěšně zkontrolován (ClamAV: CLEAN), uložen do MinIO a zaregistrován.',
    });
  } catch (err: any) {
    if (uploadedBucket && uploadedObjectKey) {
      // Rollback MinIO object if DB or subsequent steps fail
      await MinioStorageService.deleteObject(uploadedBucket, uploadedObjectKey).catch(() => {});
    }
    res.status(500).json({ error: err.message || 'Chyba při nahrávání PDF.' });
  }
});

// Serve / stream PDF documents securely from MinIO Object Storage
router.get('/api/studies/pdf-file/*', async (req, res) => {
  try {
    const rawKey = req.params[0];
    if (!rawKey) {
      return res.status(400).json({ error: 'Chybí klíč souboru.' });
    }
    let objectKey: string;
    try { objectKey = decodeURIComponent(rawKey); } catch { return res.status(400).json({ error: 'Neplatný klíč souboru.' }); }
    if (!objectKey.toLowerCase().endsWith('.pdf') || objectKey.includes('..') || objectKey.includes('\\')) {
      return res.status(400).json({ error: 'Neplatný klíč souboru.' });
    }

    try {
      const { stream, contentType, contentLength } = await MinioStorageService.getObjectStream(undefined, objectKey);
      res.setHeader('Content-Type', contentType || 'application/pdf');
      res.setHeader('Content-Disposition', 'inline');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      if (stream && typeof (stream as any).pipe === 'function') {
        (stream as any).pipe(res);
      } else if (stream) {
        const { Readable } = await import('stream');
        Readable.from(stream as any).pipe(res);
      } else {
        res.status(404).json({ error: 'Soubor nebyl v MinIO nalezen.' });
      }
    } catch (minioErr: any) {
      // Fallback check for local files (e.g. pre-existing uploads/studies files)
      const localPath = resolveSafeUploadPath(objectKey);
      if (localPath && fs.existsSync(localPath)) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline');
        return fs.createReadStream(localPath).pipe(res);
      }
      res.status(404).json({ error: 'Dokument nebyl nalezen.' });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Chyba při stahování PDF.' });
  }
});


// 6. COMPLIANCE CENTER

export default router;
