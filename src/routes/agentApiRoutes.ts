import { Router } from 'express';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { CmsService } from '../services/cmsService';
import { createAgentToken, revokeAgentToken, authenticateAgentToken, agentCan, auditAgentAction, auditAgentTokenManagement, AgentScope } from '../services/agentTokenService';
import { getPrismaClient } from '../db/prisma';
import { isValidRole, isValidTicketStatus, isValidSettingKey, validStringField, validBooleanField, clampDaysValid } from '../services/agentApiValidation';

// Agentní API pro Muse dle RBAC, vytažené ze server.ts (vlna H/4).
// Montuje se na /api, chování beze změny.
const router = Router();

// Agentní přístup pro Muse dle RBAC (vlna D). Token vytváří a ruší jen
// SUPER_ADMIN, token patří konkrétnímu uživateli a server vynucuje průnik
// scopes a role. Každá agentní akce se audituje na konkrétního člověka.
router.post('/admin/agent-tokens', requireAuth as any, requireRole('SUPER_ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, name, scopes, daysValid } = req.body || {};
    const result = await createAgentToken(userId || (req.user as any).id, name || 'Muse', Array.isArray(scopes) ? scopes : ['content:read'], clampDaysValid(daysValid));
    await auditAgentTokenManagement(req.user as any, 'CREATE', `Token ${result.id} pro uživatele ${userId || (req.user as any).id}, scopes: ${result.scopes.join(', ')}`);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/admin/agent-tokens/:id', requireAuth as any, requireRole('SUPER_ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await revokeAgentToken(req.params.id);
    await auditAgentTokenManagement(req.user as any, 'REVOKE', `Zrušen token ${req.params.id}`);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const requireAgent = (scope: AgentScope) => async (req: any, res: any, next: any) => {
  const header = String(req.headers.authorization || '');
  const auth = await authenticateAgentToken(header.replace(/^Bearer\s+/i, ''));
  if (!auth) return res.status(401).json({ error: 'Neplatný agentní token.' });
  if (!agentCan(auth, scope)) {
    // I odepřený pokus se audituje na konkrétního člověka (detekce obejití).
    auditAgentAction(auth, 'DENIED_' + scope.replace(':', '_').toUpperCase(), `${req.method} ${req.originalUrl}`).catch(() => {});
    return res.status(403).json({ error: 'Token nebo role uživatele toto oprávnění nemá.' });
  }
  req.agentAuth = auth;
  auditAgentAction(auth, scope.replace(':', '_').toUpperCase(), `${req.method} ${req.originalUrl}`).catch(() => {});
  next();
};

router.get('/agent/me', requireAgent('content:read'), async (req: any, res) => {
  const { user, token } = req.agentAuth;
  res.json({ user: { id: user.id, name: user.name, role: user.role }, scopes: token.scopes, expiresAt: token.expiresAt });
});

router.get('/agent/pages', requireAgent('content:read'), async (_req: any, res) => {
  res.json(await CmsService.getPages());
});

// Agentní zápis stránky (vlna H): scope content:write + průnik RBAC role
// vynucuje requireAgent/agentCan, server rozhoduje. Slug se nemění, jen
// povolená pole. Každá akce se audituje na konkrétního člověka.
router.put('/agent/pages/:slug', requireAgent('content:write'), async (req: any, res) => {
  try {
    const slug = decodeURIComponent(req.params.slug);
    const page = await CmsService.getPageBySlug(slug);
    if (!page) return res.status(404).json({ error: 'Stránka nenalezena' });
    const { title, content, published, seoTitle, seoDescription } = req.body || {};
    const patch: any = {};
    if (title !== undefined) { const v = validStringField(title, 300); if (v === undefined) return res.status(400).json({ error: 'Neplatný title.' }); patch.title = v; }
    if (content !== undefined) { const v = typeof content === 'string' ? validStringField(content, 500_000) : validStringField(JSON.stringify(content), 500_000); if (v === undefined) return res.status(400).json({ error: 'Neplatný content.' }); patch.content = v; }
    if (published !== undefined) { const v = validBooleanField(published); if (v === undefined) return res.status(400).json({ error: 'published musí být boolean.' }); patch.published = v; }
    if (seoTitle !== undefined) { const v = validStringField(seoTitle, 300); if (v === undefined) return res.status(400).json({ error: 'Neplatný seoTitle.' }); patch.seoTitle = v; }
    if (seoDescription !== undefined) { const v = validStringField(seoDescription, 1000); if (v === undefined) return res.status(400).json({ error: 'Neplatný seoDescription.' }); patch.seoDescription = v; }
    if (Object.keys(patch).length === 0) return res.status(400).json({ error: 'Žádná povolená pole k úpravě.' });
    const updated = await CmsService.updatePage(page.id, patch, req.agentAuth.user);
    await auditAgentAction(req.agentAuth, 'CONTENT_WRITE', `PUT /api/agent/pages/${slug} pole: ${Object.keys(patch).join(', ')}`);
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Vlna R: agentní API pro všechny oblasti administrace. Každá routa má
// scope a průnik RBAC role vynucuje requireAgent/agentCan, audit na člověka.
router.get('/agent/articles', requireAgent('content:read'), async (_req: any, res) => {
  res.json(await CmsService.getArticles());
});
router.put('/agent/articles/:slug', requireAgent('content:write'), async (req: any, res) => {
  try {
    const slug = decodeURIComponent(req.params.slug);
    const article = await CmsService.getArticleBySlug(slug);
    if (!article) return res.status(404).json({ error: 'Článek nenalezen' });
    const { title, content, published, excerpt } = req.body || {};
    const patch: any = {};
    if (title !== undefined) { const v = validStringField(title, 300); if (v === undefined) return res.status(400).json({ error: 'Neplatný title.' }); patch.title = v; }
    if (content !== undefined) { const v = validStringField(content, 500_000); if (v === undefined) return res.status(400).json({ error: 'Neplatný content.' }); patch.content = v; }
    if (published !== undefined) { const v = validBooleanField(published); if (v === undefined) return res.status(400).json({ error: 'published musí být boolean.' }); patch.published = v; }
    if (excerpt !== undefined) { const v = validStringField(excerpt, 2000); if (v === undefined) return res.status(400).json({ error: 'Neplatný excerpt.' }); patch.excerpt = v; }
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
    const updated = await CmsService.updateArticle(article.id, patch, req.agentAuth.user);
    await auditAgentAction(req.agentAuth, 'ARTICLE_WRITE', `PUT /api/agent/articles/${slug}`);
    res.json(updated);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});
const prismaOr503 = (res: any) => {
  const prisma = getPrismaClient() as any;
  if (!prisma) { res.status(503).json({ error: 'Databáze je nedostupná.' }); return null; }
  return prisma;
};
const agentError = (res: any, err: any) => {
  if (err?.code === 'P2025') return res.status(404).json({ error: 'Záznam nenalezen.' });
  return res.status(400).json({ error: 'Požadavek se nepodařilo zpracovat.' });
};

router.get('/agent/forum/threads', requireAgent('forum:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.forumThread.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })); }
  catch (err: any) { agentError(res, err); }
});
router.delete('/agent/forum/threads/:id', requireAgent('forum:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    await prisma.forumThread.delete({ where: { id: req.params.id } });
    await auditAgentAction(req.agentAuth, 'FORUM_DELETE', `DELETE thread ${req.params.id}`);
    res.json({ success: true });
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/tickets', requireAgent('tickets:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try { res.json(await prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' }, take: 100 })); }
  catch (err: any) { agentError(res, err); }
});
router.put('/agent/tickets/:id', requireAgent('tickets:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const { status, assignedToId } = req.body || {};
  const patch: any = {};
  if (status !== undefined) {
    if (!isValidTicketStatus(status)) return res.status(400).json({ error: 'Neplatný status tiketu.' });
    patch.status = status;
  }
  if (assignedToId !== undefined) {
    if (assignedToId !== null && typeof assignedToId !== 'string') return res.status(400).json({ error: 'Neplatný assignedToId.' });
    patch.assignedToId = assignedToId || null;
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
  try {
    const updated = await prisma.supportTicket.update({ where: { id: req.params.id }, data: patch });
    await auditAgentAction(req.agentAuth, 'TICKET_WRITE', `PUT ticket ${req.params.id}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/settings', requireAgent('settings:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const rows = await prisma.systemSetting.findMany();
    res.json(rows.map((r: any) => ({ key: r.key }))); // hodnoty se přes API nevracejí
  } catch (err: any) { agentError(res, err); }
});
router.put('/agent/settings/:key', requireAgent('settings:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  if (!isValidSettingKey(req.params.key)) return res.status(400).json({ error: 'Tento klíč nastavení přes agentní API měnit nelze.' });
  const value = validStringField(req.body?.value, 10_000);
  if (value === undefined) return res.status(400).json({ error: 'value musí být řetězec do 10000 znaků.' });
  try {
    await prisma.systemSetting.upsert({ where: { key: req.params.key }, update: { value }, create: { key: req.params.key, value } });
    await auditAgentAction(req.agentAuth, 'SETTINGS_WRITE', `PUT setting ${req.params.key}`);
    res.json({ success: true, key: req.params.key });
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/users', requireAgent('users:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const users = await prisma.user.findMany({ select: { id: true, email: true, name: true, role: true, status: true }, take: 500 });
    res.json(users);
  } catch (err: any) { agentError(res, err); }
});
router.put('/agent/users/:id/role', requireAgent('users:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const role = req.body?.role;
  if (!isValidRole(role)) return res.status(400).json({ error: 'Neplatná role.' });
  // Guardy proti obejití přes token: žádná změna vlastní role, žádné
  // udělení SUPER_ADMIN a žádná úprava SUPER_ADMIN účtu přes agentní API
  // (to patří do session administrace s MFA). Jinak by ukradený token
  // uměl trvale převzít portál nebo odebrat posledního superadmina.
  if (req.params.id === req.agentAuth.user.id) return res.status(403).json({ error: 'Vlastní roli přes agentní API měnit nelze.' });
  if (role === 'SUPER_ADMIN') return res.status(403).json({ error: 'Roli SUPER_ADMIN přes agentní API udělit nelze.' });
  try {
    const target = await prisma.user.findUnique({ where: { id: req.params.id }, select: { id: true, role: true } });
    if (!target) return res.status(404).json({ error: 'Uživatel nenalezen.' });
    if (target.role === 'SUPER_ADMIN') return res.status(403).json({ error: 'Účet SUPER_ADMIN přes agentní API měnit nelze.' });
    const updated = await prisma.user.update({ where: { id: req.params.id }, data: { role }, select: { id: true, email: true, role: true } });
    await auditAgentAction(req.agentAuth, 'USER_ROLE_WRITE', `PUT user ${req.params.id} role ${role}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});

export default router;
