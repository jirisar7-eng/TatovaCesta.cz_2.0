import { Router } from 'express';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { CmsService } from '../services/cmsService';
import { createAgentToken, revokeAgentToken, authenticateAgentToken, agentCan, auditAgentAction, AgentScope } from '../services/agentTokenService';
import { getPrismaClient } from '../db/prisma';

// Agentní API pro Muse dle RBAC, vytažené ze server.ts (vlna H/4).
// Montuje se na /api, chování beze změny.
const router = Router();

// Agentní přístup pro Muse dle RBAC (vlna D). Token vytváří a ruší jen
// SUPER_ADMIN, token patří konkrétnímu uživateli a server vynucuje průnik
// scopes a role. Každá agentní akce se audituje na konkrétního člověka.
router.post('/admin/agent-tokens', requireAuth as any, requireRole('SUPER_ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, name, scopes, daysValid } = req.body || {};
    const result = await createAgentToken(userId || (req.user as any).id, name || 'Muse', Array.isArray(scopes) ? scopes : ['content:read'], daysValid || 90);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

router.delete('/admin/agent-tokens/:id', requireAuth as any, requireRole('SUPER_ADMIN') as any, async (req: AuthenticatedRequest, res) => {
  try {
    res.json(await revokeAgentToken(req.params.id));
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

const requireAgent = (scope: AgentScope) => async (req: any, res: any, next: any) => {
  const header = String(req.headers.authorization || '');
  const auth = await authenticateAgentToken(header.replace(/^Bearer\s+/i, ''));
  if (!auth) return res.status(401).json({ error: 'Neplatný agentní token.' });
  if (!agentCan(auth, scope)) return res.status(403).json({ error: 'Token nebo role uživatele toto oprávnění nemá.' });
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
    if (title !== undefined) patch.title = String(title);
    if (content !== undefined) patch.content = typeof content === 'string' ? content : JSON.stringify(content);
    if (published !== undefined) patch.published = Boolean(published);
    if (seoTitle !== undefined) patch.seoTitle = String(seoTitle);
    if (seoDescription !== undefined) patch.seoDescription = String(seoDescription);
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
    if (title !== undefined) patch.title = String(title);
    if (content !== undefined) patch.content = String(content);
    if (published !== undefined) patch.published = Boolean(published);
    if (excerpt !== undefined) patch.excerpt = String(excerpt);
    if (!Object.keys(patch).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
    const updated = await CmsService.updateArticle(article.id, patch, req.agentAuth.user);
    await auditAgentAction(req.agentAuth, 'ARTICLE_WRITE', `PUT /api/agent/articles/${slug}`);
    res.json(updated);
  } catch (err: any) { res.status(400).json({ error: err.message }); }
});
router.get('/agent/forum/threads', requireAgent('forum:read'), async (_req: any, res) => {
  const prisma = getPrismaClient() as any;
  res.json(await prisma.forumThread.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }));
});
router.delete('/agent/forum/threads/:id', requireAgent('forum:write'), async (req: any, res) => {
  const prisma = getPrismaClient() as any;
  await prisma.forumThread.delete({ where: { id: req.params.id } });
  await auditAgentAction(req.agentAuth, 'FORUM_DELETE', `DELETE thread ${req.params.id}`);
  res.json({ success: true });
});
router.get('/agent/tickets', requireAgent('tickets:read'), async (_req: any, res) => {
  const prisma = getPrismaClient() as any;
  res.json(await prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }));
});
router.put('/agent/tickets/:id', requireAgent('tickets:write'), async (req: any, res) => {
  const prisma = getPrismaClient() as any;
  const { status, assignedToId } = req.body || {};
  const patch: any = {};
  if (status !== undefined) patch.status = String(status);
  if (assignedToId !== undefined) patch.assignedToId = assignedToId || null;
  const updated = await prisma.supportTicket.update({ where: { id: req.params.id }, data: patch });
  await auditAgentAction(req.agentAuth, 'TICKET_WRITE', `PUT ticket ${req.params.id}`);
  res.json(updated);
});
router.get('/agent/settings', requireAgent('settings:read'), async (_req: any, res) => {
  const prisma = getPrismaClient() as any;
  const rows = await prisma.systemSetting.findMany();
  res.json(rows.map((r: any) => ({ key: r.key }))); // hodnoty se přes API nevracejí
});
router.put('/agent/settings/:key', requireAgent('settings:write'), async (req: any, res) => {
  const prisma = getPrismaClient() as any;
  const value = String(req.body?.value ?? '');
  await prisma.systemSetting.upsert({ where: { key: req.params.key }, update: { value }, create: { key: req.params.key, value } });
  await auditAgentAction(req.agentAuth, 'SETTINGS_WRITE', `PUT setting ${req.params.key}`);
  res.json({ success: true, key: req.params.key });
});
router.get('/agent/users', requireAgent('users:read'), async (_req: any, res) => {
  const prisma = getPrismaClient() as any;
  const users = await prisma.user.findMany({ select: { id: true, email: true, name: true, role: true, status: true } });
  res.json(users);
});
router.put('/agent/users/:id/role', requireAgent('users:write'), async (req: any, res) => {
  const prisma = getPrismaClient() as any;
  const role = String(req.body?.role || '');
  const updated = await prisma.user.update({ where: { id: req.params.id }, data: { role }, select: { id: true, email: true, role: true } });
  await auditAgentAction(req.agentAuth, 'USER_ROLE_WRITE', `PUT user ${req.params.id} role ${role}`);
  res.json(updated);
});

export default router;
