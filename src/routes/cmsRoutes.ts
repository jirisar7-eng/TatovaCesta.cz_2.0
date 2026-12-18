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
import { filterPublished, isVisiblePublished } from '../utils/publishedVisibility';

const router = express.Router();

router.get('/api/cms/pages', async (req: any, res) => {
  const pages = await CmsService.getPages();
  res.json(filterPublished(pages as any[], req.user));
});

// Agentní API: src/routes/agentApiRoutes.ts (montováno na /api)

// Export obsahu pro zálohu a přenos: stránky a články jako JSON (jen ADMIN).
router.get('/api/admin/content-export', requireAuth as any, requireRole('ADMIN') as any, async (_req: AuthenticatedRequest, res) => {
  try {
    const [pages, articles] = await Promise.all([CmsService.getPages(), CmsService.getArticles()]);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=tata-obsah-export-${new Date().toISOString().slice(0, 10)}.json`);
    res.json({ exportedAt: new Date().toISOString(), pages, articles });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/api/cms/pages/slug/:slug', async (req, res) => {
  try {
    const page = await CmsService.getPageBySlug(req.params.slug);
    if (!isVisiblePublished(page as any, (req as any).user)) {
      return res.status(404).json({ error: 'Stránka nenalezena' });
    }
    res.json(page);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/pages', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const page = await CmsService.createPage(req.body, req.user);
    res.json(page);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/pages/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const page = await CmsService.updatePage(req.params.id, req.body, req.user);
    res.json(page);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/pages/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deletePage(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Page Sections Routes
router.post('/api/cms/pages/:id/sections', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const section = await CmsService.createSection(req.params.id, req.body, req.user);
    res.json(section);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/sections/:sectionId', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const section = await CmsService.updateSection(req.params.sectionId, req.body, req.user);
    res.json(section);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/sections/:sectionId', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteSection(req.params.sectionId, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/pages/:id/sections/reorder', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const sections = await CmsService.reorderSections(req.params.id, req.body.orders, req.user);
    res.json(sections);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Articles Routes
router.get('/api/cms/articles', async (req: any, res) => {
  const articles = await CmsService.getArticles();
  res.json(filterPublished(articles as any[], req.user));
});

router.get('/api/cms/articles/slug/:slug', async (req, res) => {
  try {
    const article = await CmsService.getArticleBySlug(req.params.slug);
    if (!isVisiblePublished(article as any, (req as any).user)) return res.status(404).json({ error: 'Článek nenalezen' });
    res.json(article);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/api/cms/articles', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const article = await CmsService.createArticle(req.body, req.user);
    res.json(article);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/articles/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const article = await CmsService.updateArticle(req.params.id, req.body, req.user);
    res.json(article);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/articles/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteArticle(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Categories Routes
router.get('/api/cms/categories', async (_req, res) => {
  const categories = await CmsService.getCategories();
  res.json(categories);
});

router.post('/api/cms/categories', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const category = await CmsService.createCategory(req.body, req.user);
    res.json(category);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/categories/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const category = await CmsService.updateCategory(req.params.id, req.body, req.user);
    res.json(category);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/categories/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteCategory(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// FAQ Routes
router.get('/api/cms/faqs', async (req: any, res) => {
  const faqs = await CmsService.getFaqs();
  res.json(filterPublished(faqs as any[], req.user));
});

router.post('/api/cms/faqs', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const faq = await CmsService.createFaq(req.body, req.user);
    res.json(faq);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/faqs/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const faq = await CmsService.updateFaq(req.params.id, req.body, req.user);
    res.json(faq);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/faqs/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteFaq(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Navigation Routes
router.get('/api/cms/nav', async (_req, res) => {
  const nav = await CmsService.getNavItems();
  res.json(nav);
});

router.post('/api/cms/nav', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await CmsService.createNavItem(req.body, req.user);
    res.json(item);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.put('/api/cms/nav', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const nav = await CmsService.updateNavItems(req.body, req.user);
    res.json(nav);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/nav/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteNavItem(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Media Routes
router.get('/api/cms/media', async (_req, res) => {
  const media = await CmsService.getMediaItems();
  res.json(media);
});

router.post('/api/cms/media', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const media = await CmsService.addMediaItem(req.body, req.user);
    res.json(media);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/api/cms/media/:id', requireAuth as any, requireRole('ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    await CmsService.deleteMediaItem(req.params.id, req.user);
    res.json({ success: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Studies Routes (Knihovna vědeckých studií CMS)

export default router;
