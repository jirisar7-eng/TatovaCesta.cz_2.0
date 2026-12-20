import { Router } from 'express';
import { requireAgent, requireAgentToken, prismaOr503, agentError } from './agentApiRoutes';
import { auditAgentAction } from '../services/agentTokenService';
import { buildAgentCapabilities } from '../services/agentPortalCapabilities';
import { validStringField, validBooleanField, clampLimit } from '../services/agentApiValidation';
import { analyticsService } from '../services/analyticsService';
import { ComplianceService } from '../services/complianceService';
import { ProjectControlService } from '../services/projectControlService';
import { APP_VERSION } from '../config/appVersion';
import { controlConfigStatus } from '../services/synthesisControlClient';
import { assertPublishablePublicContent } from '../utils/publicContentGuard';
import { isMailcowConfigured } from '../services/mailcowService';

// Doplnění agentního API o oblasti administrace, které Sofie dřív přes
// token neviděla (audit 19. 12. 2026). Každá routa má vlastní scope
// v průniku s RBAC rolí, zápisy se auditují na konkrétního člověka a
// odpovědi nikdy nenesou tajemství, hesla ani obsah osobních spisů.
const router = Router();

router.get('/agent/capabilities', requireAgentToken, async (req: any, res) => {
  res.json(buildAgentCapabilities(req.agentAuth));
});

const count = async (fn: () => Promise<number>) => { try { return await fn(); } catch { return null; } };

router.get('/agent/overview', requireAgent('operations:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const [users, pages, articles, tickets, forumThreads, partners, pendingSubjects, formSubmissions, queuedChat, pushSubscriptions, modulesEnabled] = await Promise.all([
    count(() => prisma.user.count()), count(() => prisma.page.count()), count(() => prisma.article.count()),
    count(() => prisma.supportTicket.count()), count(() => prisma.forumThread.count()), count(() => prisma.partner.count()),
    count(() => prisma.subjekt.count({ where: { status: 'PENDING_VERIFICATION' } })),
    count(() => prisma.formSubmission.count()),
    count(() => prisma.sofieChatQuestion.count({ where: { status: 'QUEUED' } })),
    count(() => prisma.pushSubscription.count()),
    count(() => prisma.module.count({ where: { enabled: true } })),
  ]);
  res.json({ version: APP_VERSION, counts: { users, pages, articles, tickets, forumThreads, partners, pendingSubjects, formSubmissions, queuedChat, pushSubscriptions, modulesEnabled } });
});

router.get('/agent/analytics/detailed', requireAgent('analytics:read'), async (req: any, res) => {
  const range = ['today', '7d', '30d', 'all'].includes(req.query?.timeRange) ? req.query.timeRange : '30d';
  try { res.json(await analyticsService.getDetailedStats(range)); }
  catch { res.status(500).json({ error: 'Statistiky se nepodařilo načíst.' }); }
});

// CMS kolekce mimo stránky/články: allowlist modelů i polí, žádný
// mass-assignment. Vytvoření je výchozí koncept tam, kde to model umí.
const CMS_COLLECTIONS: Record<string, { delegate: string; fields: string[]; required: string[]; defaults?: Record<string, any> }> = {
  categories: { delegate: 'category', fields: ['slug', 'name', 'description', 'type'], required: ['slug', 'name'] },
  faqs: { delegate: 'fAQ', fields: ['question', 'answer', 'categoryName', 'order', 'published'], required: ['question', 'answer'], defaults: { published: false } },
  wiki: { delegate: 'wikiTerm', fields: ['slug', 'term', 'category', 'categoryLabel', 'citation', 'definition', 'order', 'status', 'seoTitle', 'seoDescription'], required: ['slug', 'term', 'definition'], defaults: { status: 'DRAFT' } },
  studies: { delegate: 'study', fields: ['slug', 'title', 'originalTitle', 'authors', 'publicationYear', 'publisher', 'doi', 'sourceUrl', 'abstract', 'summary', 'methodology', 'findings', 'limitations', 'relevance', 'keywords', 'category', 'status', 'featured'], required: ['slug', 'title', 'authors'], defaults: { status: 'DRAFT' } },
  'legal-guides': { delegate: 'legalGuide', fields: ['slug', 'title', 'subtitle', 'excerpt', 'category', 'categoryLabel', 'order', 'status', 'seoTitle', 'seoDescription'], required: ['slug', 'title', 'excerpt'], defaults: { status: 'DRAFT' } },
  videos: { delegate: 'academyVideo', fields: ['slug', 'title', 'category', 'categoryLabel', 'duration', 'speaker', 'speakerRole', 'thumbnailUrl', 'videoEmbedUrl', 'sourceType', 'description', 'order', 'status'], required: ['slug', 'title', 'speaker', 'speakerRole', 'thumbnailUrl', 'videoEmbedUrl', 'description'], defaults: { status: 'DRAFT' } },
  quizzes: { delegate: 'quiz', fields: ['slug', 'title', 'category', 'badge', 'description', 'difficulty', 'order', 'status'], required: ['slug', 'title', 'description'], defaults: { status: 'DRAFT' } },
  memento: { delegate: 'mementoCase', fields: ['slug', 'title', 'category', 'error', 'consequence', 'correctAction', 'exampleBad', 'exampleGood', 'order', 'status'], required: ['slug', 'title', 'error', 'consequence', 'correctAction', 'exampleBad', 'exampleGood'], defaults: { status: 'DRAFT' } },
  news: { delegate: 'newsItem', fields: ['title', 'summary', 'content', 'category', 'source', 'url', 'published'], required: ['title', 'summary', 'category'], defaults: { published: false, date: new Date() } },
  texts: { delegate: 'contentString', fields: ['key', 'category', 'valueCzech', 'valueEnglish', 'description', 'active'], required: ['key', 'valueCzech'] },
  navigation: { delegate: 'navigationItem', fields: ['labelKey', 'url', 'order', 'target', 'isExternal'], required: ['labelKey', 'url'] },
  media: { delegate: 'media', fields: ['name', 'alt', 'type'], required: ['name'] },
  templates: { delegate: 'pageTemplate', fields: ['name', 'category', 'description', 'puckDataJson', 'thumbnailUrl'], required: ['name', 'category', 'puckDataJson'] },
};
const assertCmsCollectionPublishable = (row: any) => {
  if (row?.published === false || row?.active === false) return;
  if (typeof row?.status === 'string' && row.status !== 'PUBLISHED') return;
  assertPublishablePublicContent(row);
};
const cmsCollection = (req: any, res: any) => {
  const cfg = CMS_COLLECTIONS[req.params.collection];
  if (!cfg) { res.status(404).json({ error: 'Neznámá CMS kolekce.' }); return null; }
  return cfg;
};
const cleanCmsFields = (cfg: any, body: any) => {
  const out: any = {};
  for (const field of cfg.fields) {
    if (body?.[field] === undefined) continue;
    const v = body[field];
    if (typeof v === 'string') { const c = validStringField(v, 200_000); if (c === undefined) return null; out[field] = c; }
    else if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) out[field] = v;
    else return null;
  }
  return out;
};
router.get('/agent/cms/:collection', requireAgent('content:read'), async (req: any, res) => {
  const cfg = cmsCollection(req, res); if (!cfg) return;
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma[cfg.delegate].findMany({ take: clampLimit(req.query?.limit, 100, 200), orderBy: { createdAt: 'desc' } })); }
  catch (err: any) { agentError(res, err); }
});
router.get('/agent/cms/:collection/:id', requireAgent('content:read'), async (req: any, res) => {
  const cfg = cmsCollection(req, res); if (!cfg) return;
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const row = await prisma[cfg.delegate].findUnique({ where: { id: req.params.id } });
    if (!row) return res.status(404).json({ error: 'Záznam nenalezen.' });
    res.json(row);
  } catch (err: any) { agentError(res, err); }
});
router.post('/agent/cms/:collection', requireAgent('content:write'), async (req: any, res) => {
  const cfg = cmsCollection(req, res); if (!cfg) return;
  const prisma = prismaOr503(res); if (!prisma) return;
  const data = cleanCmsFields(cfg, req.body);
  if (!data || cfg.required.some((f) => data[f] === undefined || data[f] === '')) return res.status(400).json({ error: 'Chybí povinná nebo neplatná pole.' });
  try {
    const createData = { ...(cfg.defaults || {}), ...data };
    try { assertCmsCollectionPublishable(createData); } catch (e: any) { return res.status(400).json({ error: e.message }); }
    const created = await prisma[cfg.delegate].create({ data: createData });
    await auditAgentAction(req.agentAuth, 'CMS_CREATE', `POST /api/agent/cms/${req.params.collection} ${created.id}`);
    res.status(201).json(created);
  } catch (err: any) { agentError(res, err); }
});
router.put('/agent/cms/:collection/:id', requireAgent('content:write'), async (req: any, res) => {
  const cfg = cmsCollection(req, res); if (!cfg) return;
  const prisma = prismaOr503(res); if (!prisma) return;
  const data = cleanCmsFields(cfg, req.body);
  if (!data || !Object.keys(data).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
  try {
    const existing = await prisma[cfg.delegate].findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ error: 'Záznam nenalezen.' });
    try { assertCmsCollectionPublishable({ ...existing, ...data }); } catch (e: any) { return res.status(400).json({ error: e.message }); }
    const updated = await prisma[cfg.delegate].update({ where: { id: req.params.id }, data });
    await auditAgentAction(req.agentAuth, 'CMS_WRITE', `PUT /api/agent/cms/${req.params.collection}/${req.params.id}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.delete('/agent/cms/:collection/:id', requireAgent('content:write'), async (req: any, res) => {
  const cfg = cmsCollection(req, res); if (!cfg) return;
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    await prisma[cfg.delegate].delete({ where: { id: req.params.id } });
    await auditAgentAction(req.agentAuth, 'CMS_DELETE', `DELETE /api/agent/cms/${req.params.collection}/${req.params.id}`);
    res.json({ success: true });
  } catch (err: any) { agentError(res, err); }
});

router.get('/agent/partners', requireAgent('operations:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.partner.findMany({ orderBy: [{ order: 'asc' }, { name: 'asc' }] })); }
  catch (err: any) { agentError(res, err); }
});
const cleanPartner = (body: any, partial = false) => {
  const out: any = {};
  for (const [field, max] of [['name', 200], ['description', 2000], ['logoUrl', 1000], ['websiteUrl', 1000]] as const) {
    if (body?.[field] === undefined) continue;
    const v = validStringField(body[field], max); if (v === undefined) return null; out[field] = v || null;
  }
  if (body?.type !== undefined) { if (!['SPONSOR', 'PARTNER'].includes(body.type)) return null; out.type = body.type; }
  if (body?.order !== undefined) { if (!Number.isFinite(body.order)) return null; out.order = Math.trunc(body.order); }
  if (body?.isActive !== undefined) { const v = validBooleanField(body.isActive); if (v === undefined) return null; out.isActive = v; }
  if (!partial && (!out.name || !out.description)) return null;
  return out;
};
router.post('/agent/partners', requireAgent('operations:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const data = cleanPartner(req.body); if (!data) return res.status(400).json({ error: 'Neplatná pole partnera.' });
  try {
    const created = await prisma.partner.create({ data });
    await auditAgentAction(req.agentAuth, 'PARTNER_CREATE', `POST /api/agent/partners ${created.id}`);
    res.status(201).json(created);
  } catch (err: any) { agentError(res, err); }
});
router.put('/agent/partners/:id', requireAgent('operations:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const data = cleanPartner(req.body, true); if (!data || !Object.keys(data).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
  try {
    const updated = await prisma.partner.update({ where: { id: req.params.id }, data });
    await auditAgentAction(req.agentAuth, 'PARTNER_WRITE', `PUT /api/agent/partners/${req.params.id}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.delete('/agent/partners/:id', requireAgent('operations:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    await prisma.partner.delete({ where: { id: req.params.id } });
    await auditAgentAction(req.agentAuth, 'PARTNER_DELETE', `DELETE /api/agent/partners/${req.params.id}`);
    res.json({ success: true });
  } catch (err: any) { agentError(res, err); }
});

router.get('/agent/modules', requireAgent('operations:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.module.findMany({ select: { id: true, key: true, name: true, version: true, enabled: true, public: true, description: true }, orderBy: { key: 'asc' } })); }
  catch (err: any) { agentError(res, err); }
});
router.put('/agent/modules/:key', requireAgent('operations:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const enabled = validBooleanField(req.body?.enabled);
  if (enabled === undefined) return res.status(400).json({ error: 'enabled musí být boolean.' });
  try {
    const updated = await prisma.module.update({ where: { key: req.params.key }, data: { enabled }, select: { key: true, enabled: true } });
    await auditAgentAction(req.agentAuth, 'MODULE_WRITE', `PUT /api/agent/modules/${req.params.key} enabled=${enabled}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/themes', requireAgent('operations:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.theme.findMany({ include: { variables: true }, orderBy: { key: 'asc' } })); }
  catch (err: any) { agentError(res, err); }
});

router.get('/agent/ai/overview', requireAgent('ai:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const [providers, models, enabledModels, legalModels] = await Promise.all([
      prisma.aiProvider.count(), prisma.aiModel.count(),
      prisma.aiModel.count({ where: { enabled: true } }),
      prisma.aiModel.count({ where: { enabled: true, legalDataAllowed: true } }),
    ]);
    res.json({ providers, models, enabledModels, legalDataAllowedModels: legalModels });
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/ai/providers', requireAgent('ai:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.aiProvider.findMany({ select: { id: true, key: true, name: true, status: true, enabled: true, adapterKey: true }, orderBy: { key: 'asc' } })); }
  catch (err: any) { agentError(res, err); }
});
router.get('/agent/ai/models', requireAgent('ai:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.aiModel.findMany({ select: { id: true, key: true, displayName: true, modelName: true, status: true, enabled: true, legalDataAllowed: true, routingPriority: true, provider: { select: { key: true, name: true } } }, orderBy: { routingPriority: 'asc' }, take: 200 })); }
  catch (err: any) { agentError(res, err); }
});
router.put('/agent/ai/models/:id', requireAgent('ai:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const data: any = {};
  for (const f of ['enabled', 'legalDataAllowed']) if (req.body?.[f] !== undefined) { const v = validBooleanField(req.body[f]); if (v === undefined) return res.status(400).json({ error: `${f} musí být boolean.` }); data[f] = v; }
  if (req.body?.routingPriority !== undefined) { if (!Number.isFinite(req.body.routingPriority)) return res.status(400).json({ error: 'Neplatná routingPriority.' }); data.routingPriority = Math.trunc(req.body.routingPriority); }
  if (!Object.keys(data).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
  try {
    const updated = await prisma.aiModel.update({ where: { id: req.params.id }, data, select: { id: true, key: true, enabled: true, legalDataAllowed: true, routingPriority: true } });
    await auditAgentAction(req.agentAuth, 'AI_MODEL_WRITE', `PUT /api/agent/ai/models/${req.params.id} pole: ${Object.keys(data).join(', ')}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.put('/agent/ai/providers/:id', requireAgent('ai:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const enabled = validBooleanField(req.body?.enabled);
  if (enabled === undefined) return res.status(400).json({ error: 'enabled musí být boolean.' });
  try {
    const updated = await prisma.aiProvider.update({ where: { id: req.params.id }, data: { enabled }, select: { id: true, key: true, enabled: true } });
    await auditAgentAction(req.agentAuth, 'AI_PROVIDER_WRITE', `PUT /api/agent/ai/providers/${req.params.id} enabled=${enabled}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});

router.get('/agent/compliance/docs', requireAgent('compliance:read'), async (_req: any, res) => {
  try { res.json(await ComplianceService.getDocs()); }
  catch { res.status(500).json({ error: 'Compliance dokumenty se nepodařilo načíst.' }); }
});
// Jen koncept: publikace právního dokumentu patří člověku po revizi.
router.post('/agent/compliance/docs/:key/draft', requireAgent('compliance:write'), async (req: any, res) => {
  const version = validStringField(req.body?.version, 40);
  const content = validStringField(req.body?.content, 500_000);
  if (!version || !content) return res.status(400).json({ error: 'version a content jsou povinné.' });
  try {
    const created = await ComplianceService.createVersion(req.params.key, { version, content, status: 'DRAFT' as any }, req.agentAuth.user);
    await auditAgentAction(req.agentAuth, 'COMPLIANCE_DRAFT', `POST /api/agent/compliance/docs/${req.params.key}/draft verze ${version}`);
    res.status(201).json({ id: (created as any).id, version, status: 'DRAFT' });
  } catch (err: any) { res.status(400).json({ error: err.message || 'Koncept se nepodařilo vytvořit.' }); }
});

router.get('/agent/subjects', requireAgent('moderation:read'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const status = ['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'].includes(req.query?.status) ? req.query.status : undefined;
  try { res.json(await prisma.subjekt.findMany({ where: status ? { status } : undefined, take: clampLimit(req.query?.limit, 100, 200), orderBy: { createdAt: 'desc' } })); }
  catch (err: any) { agentError(res, err); }
});
router.put('/agent/subjects/:id/status', requireAgent('moderation:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  if (!['PENDING_VERIFICATION', 'VERIFIED', 'REJECTED'].includes(req.body?.status)) return res.status(400).json({ error: 'Neplatný status subjektu.' });
  try {
    const updated = await prisma.subjekt.update({ where: { id: req.params.id }, data: { status: req.body.status, isVerified: req.body.status === 'VERIFIED', verifiedById: req.body.status === 'VERIFIED' ? req.agentAuth.user.id : null, verifiedAt: req.body.status === 'VERIFIED' ? new Date() : null } });
    await auditAgentAction(req.agentAuth, 'SUBJECT_STATUS', `PUT /api/agent/subjects/${req.params.id}/status ${req.body.status}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/moderation/pending', requireAgent('moderation:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const [subjects, pracovnici, reviews, forms] = await Promise.all([
      prisma.subjekt.count({ where: { status: 'PENDING_VERIFICATION' } }),
      prisma.pracovnik.findMany({ where: { status: 'PENDING' }, take: 100, orderBy: { createdAt: 'desc' } }),
      prisma.review.findMany({ where: { status: 'PENDING' }, take: 100, orderBy: { createdAt: 'desc' } }),
      // Formuláře jen metadata, obsah podání může nést osobní údaje.
      prisma.formSubmission.findMany({ select: { id: true, formId: true, formName: true, createdAt: true }, take: 100, orderBy: { createdAt: 'desc' } }),
    ]);
    res.json({ pendingSubjects: subjects, pracovnici, reviews, formSubmissions: forms });
  } catch (err: any) { agentError(res, err); }
});
const statusRoute = (path: string, delegate: string, allowed: string[], action: string) =>
  router.put(path, requireAgent('moderation:write'), async (req: any, res) => {
    const prisma = prismaOr503(res); if (!prisma) return;
    if (!allowed.includes(req.body?.status)) return res.status(400).json({ error: 'Neplatný status.' });
    try {
      const updated = await prisma[delegate].update({ where: { id: req.params.id }, data: { status: req.body.status } });
      await auditAgentAction(req.agentAuth, action, `PUT ${path.replace(':id', req.params.id)} ${req.body.status}`);
      res.json(updated);
    } catch (err: any) { agentError(res, err); }
  });
statusRoute('/agent/pracovnici/:id/status', 'pracovnik', ['PENDING', 'APPROVED', 'REJECTED'], 'PRACOVNIK_STATUS');
statusRoute('/agent/reviews/:id/status', 'review', ['PENDING', 'APPROVED', 'REJECTED'], 'REVIEW_STATUS');

router.get('/agent/team/volunteers', requireAgent('team:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    // Minimalizace: bez telefonu, adresy, data narození a motivace.
    res.json(await prisma.volunteerApplication.findMany({ select: { id: true, name: true, email: true, position: true, createdAt: true }, take: 100, orderBy: { createdAt: 'desc' } }));
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/project/tasks', requireAgent('team:read'), async (req: any, res) => {
  try { res.json(await ProjectControlService.getAllTasks({ status: req.query?.status, priority: req.query?.priority, category: req.query?.category, search: req.query?.search } as any)); }
  catch { res.status(500).json({ error: 'Úkoly se nepodařilo načíst.' }); }
});
router.post('/agent/project/tasks', requireAgent('team:write'), async (req: any, res) => {
  const title = validStringField(req.body?.title, 300);
  if (!title?.trim()) return res.status(400).json({ error: 'title je povinný.' });
  try {
    const task = await ProjectControlService.createTask({ title, description: validStringField(req.body?.description ?? '', 5000) || '', status: req.body?.status, priority: req.body?.priority, category: req.body?.category, assignedToName: validStringField(req.body?.assignedToName ?? '', 200) || undefined, notes: validStringField(req.body?.notes ?? '', 5000) || undefined }, req.agentAuth.user, req.ip);
    await auditAgentAction(req.agentAuth, 'PROJECT_TASK_CREATE', `POST /api/agent/project/tasks ${(task as any).id}`);
    res.status(201).json(task);
  } catch (err: any) { res.status(400).json({ error: err.message || 'Úkol se nepodařilo vytvořit.' }); }
});
router.put('/agent/project/tasks/:id', requireAgent('team:write'), async (req: any, res) => {
  try {
    const updated = await ProjectControlService.updateTask(req.params.id, { title: req.body?.title, description: req.body?.description, status: req.body?.status, priority: req.body?.priority, category: req.body?.category, assignedToName: req.body?.assignedToName, notes: req.body?.notes }, req.agentAuth.user, req.ip);
    if (!updated) return res.status(404).json({ error: 'Úkol nenalezen.' });
    await auditAgentAction(req.agentAuth, 'PROJECT_TASK_WRITE', `PUT /api/agent/project/tasks/${req.params.id}`);
    res.json(updated);
  } catch (err: any) { res.status(400).json({ error: err.message || 'Úkol se nepodařilo upravit.' }); }
});

// Jen stav konfigurace (přítomnost, nikdy hodnoty tajemství) a počty.
// Živé volání Mailcow/GitHub/DNS se tady nepředstírá.
router.get('/agent/infrastructure', requireAgent('infrastructure:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const configured = (name: string) => Boolean(process.env[name]?.trim());
  res.json({
    version: APP_VERSION,
    database: 'connected',
    mailcowConfigured: isMailcowConfigured(),
    githubConfigured: configured('GITHUB_TOKEN'),
    vapidConfigured: configured('VAPID_PUBLIC_KEY') && configured('VAPID_PRIVATE_KEY'),
    vaultConfigured: configured('SECRET_VAULT_KEY'),
    geminiConfigured: configured('GEMINI_API_KEY') || configured('GOOGLE_AI_API_KEY'),
    control: controlConfigStatus(),
    pushSubscriptions: await count(() => prisma.pushSubscription.count()),
    liveExternalChecks: 'NOT_VERIFIED',
  });
});

export default router;
