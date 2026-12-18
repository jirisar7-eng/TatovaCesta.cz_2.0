import { Router } from 'express';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { CmsService } from '../services/cmsService';
import { createAgentToken, revokeAgentToken, authenticateAgentToken, agentCan, auditAgentAction, auditAgentTokenManagement, AgentScope } from '../services/agentTokenService';
import { getPrismaClient } from '../db/prisma';
import { isValidRole, isValidTicketStatus, isValidTicketPriority, isValidSlug, isValidSettingKey, redactSetting, volunteerCanAccessTicket, validStringField, validBooleanField, clampDaysValid } from '../services/agentApiValidation';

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

// Seznam tokenů bez hashů, aby šel ztracený token z administrace zrušit.
router.get('/admin/agent-tokens', requireAuth as any, requireRole('SUPER_ADMIN') as any, async (_req: AuthenticatedRequest, res) => {
  try {
    const prisma = getPrismaClient();
    if (!prisma) return res.status(503).json({ error: 'Databáze není dostupná.' });
    const tokens = await (prisma as any).agentToken.findMany({
      select: { id: true, userId: true, name: true, scopes: true, expiresAt: true, revokedAt: true, lastUsedAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(tokens);
  } catch (err: any) {
    res.status(500).json({ error: 'Seznam tokenů se nepodařilo načíst.' });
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

// /agent/me stačí platný token bez ohledu na scope (jinak by si token
// jen pro tikety neuměl ověřit vlastní oprávnění).
const requireAgentToken = async (req: any, res: any, next: any) => {
  const header = String(req.headers.authorization || '');
  const auth = await authenticateAgentToken(header.replace(/^Bearer\s+/i, ''));
  if (!auth) return res.status(401).json({ error: 'Neplatný agentní token.' });
  req.agentAuth = auth;
  auditAgentAction(auth, 'ME', `${req.method} ${req.originalUrl}`).catch(() => {});
  next();
};
router.get('/agent/me', requireAgentToken, async (req: any, res) => {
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
router.get('/agent/articles/:slug', requireAgent('content:read'), async (req: any, res) => {
  const article = await CmsService.getArticleBySlug(decodeURIComponent(req.params.slug));
  if (!article) return res.status(404).json({ error: 'Článek nenalezen' });
  res.json(article);
});
// Vytvoření článku: výchozí je koncept (published=false), publikace je
// vědomé rozhodnutí, ne vedlejší účinek chybějícího pole.
router.post('/agent/articles', requireAgent('content:write'), async (req: any, res) => {
  try {
    const { slug, title, summary, excerpt, content, published, category } = req.body || {};
    if (!isValidSlug(slug)) return res.status(400).json({ error: 'Neplatný slug (malá písmena, číslice, pomlčky).' });
    const cleanTitle = validStringField(title, 300);
    const cleanContent = validStringField(content, 500_000);
    const cleanSummary = validStringField(summary ?? excerpt ?? '', 2000);
    const cleanCategory = validStringField(category ?? 'obecne', 120);
    if (!cleanTitle || cleanContent === undefined || cleanSummary === undefined || !cleanCategory) {
      return res.status(400).json({ error: 'Neplatná pole článku.' });
    }
    const cleanPublished = published === undefined ? false : validBooleanField(published);
    if (cleanPublished === undefined) return res.status(400).json({ error: 'published musí být boolean.' });
    if (await CmsService.getArticleBySlug(slug)) return res.status(409).json({ error: 'Článek s tímto slugem už existuje.' });
    const created = await CmsService.createArticle(
      { slug, title: cleanTitle, summary: cleanSummary, content: cleanContent, published: cleanPublished, category: cleanCategory },
      req.agentAuth.user,
    );
    await auditAgentAction(req.agentAuth, 'ARTICLE_CREATE', `POST /api/agent/articles ${slug} published=${cleanPublished}`);
    res.status(201).json(created);
  } catch (err: any) { res.status(400).json({ error: 'Článek se nepodařilo vytvořit.' }); }
});
router.delete('/agent/articles/:slug', requireAgent('content:write'), async (req: any, res) => {
  try {
    const slug = decodeURIComponent(req.params.slug);
    const article = await CmsService.getArticleBySlug(slug);
    if (!article) return res.status(404).json({ error: 'Článek nenalezen' });
    await CmsService.deleteArticle(article.id, req.agentAuth.user);
    await auditAgentAction(req.agentAuth, 'ARTICLE_DELETE', `DELETE /api/agent/articles/${slug}`);
    res.json({ success: true });
  } catch (err: any) { res.status(400).json({ error: 'Článek se nepodařilo smazat.' }); }
});
router.put('/agent/articles/:slug', requireAgent('content:write'), async (req: any, res) => {
  try {
    const slug = decodeURIComponent(req.params.slug);
    const article = await CmsService.getArticleBySlug(slug);
    if (!article) return res.status(404).json({ error: 'Článek nenalezen' });
    const { title, content, published, summary, excerpt, category } = req.body || {};
    const patch: any = {};
    if (title !== undefined) { const v = validStringField(title, 300); if (v === undefined) return res.status(400).json({ error: 'Neplatný title.' }); patch.title = v; }
    if (content !== undefined) { const v = validStringField(content, 500_000); if (v === undefined) return res.status(400).json({ error: 'Neplatný content.' }); patch.content = v; }
    if (published !== undefined) { const v = validBooleanField(published); if (v === undefined) return res.status(400).json({ error: 'published musí být boolean.' }); patch.published = v; }
    const summaryValue = summary !== undefined ? summary : excerpt;
    if (summaryValue !== undefined) { const v = validStringField(summaryValue, 2000); if (v === undefined) return res.status(400).json({ error: 'Neplatný summary.' }); patch.summary = v; }
    if (category !== undefined) { const v = validStringField(category, 120); if (v === undefined || !v) return res.status(400).json({ error: 'Neplatná category.' }); patch.category = v; }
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
router.get('/agent/forum/threads/:id', requireAgent('forum:read'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const thread = await prisma.forumThread.findUnique({
      where: { id: req.params.id },
      include: { posts: { orderBy: { createdAt: 'asc' }, take: 500 } },
    });
    if (!thread) return res.status(404).json({ error: 'Vlákno nenalezeno.' });
    res.json(thread);
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/forum/posts', requireAgent('forum:read'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const threadId = typeof req.query.threadId === 'string' ? req.query.threadId : undefined;
  try {
    res.json(await prisma.forumPost.findMany({
      where: threadId ? { threadId } : undefined,
      orderBy: { createdAt: 'desc' }, take: 200,
    }));
  } catch (err: any) { agentError(res, err); }
});
router.delete('/agent/forum/posts/:id', requireAgent('forum:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    await prisma.forumPost.delete({ where: { id: req.params.id } });
    await auditAgentAction(req.agentAuth, 'FORUM_POST_DELETE', `DELETE post ${req.params.id}`);
    res.json({ success: true });
  } catch (err: any) { agentError(res, err); }
});
router.delete('/agent/forum/threads/:id', requireAgent('forum:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    await prisma.forumThread.delete({ where: { id: req.params.id } });
    await auditAgentAction(req.agentAuth, 'FORUM_DELETE', `DELETE thread ${req.params.id}`);
    res.json({ success: true });
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/tickets', requireAgent('tickets:read'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  // Dobrovolník vidí jen tikety bez řešitele a svoje, ne popisy všech uživatelů.
  const where = req.agentAuth.user.role === 'VOLUNTEER'
    ? { OR: [{ assignedToId: null }, { assignedToId: req.agentAuth.user.id }] }
    : undefined;
  try { res.json(await prisma.supportTicket.findMany({ where, orderBy: { createdAt: 'desc' }, take: 100 })); }
  catch (err: any) { agentError(res, err); }
});
router.get('/agent/tickets/:id', requireAgent('tickets:read'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: req.params.id },
      include: { messages: { orderBy: { createdAt: 'asc' }, take: 500 } },
    });
    if (!ticket) return res.status(404).json({ error: 'Tiket nenalezen.' });
    if (!volunteerCanAccessTicket(req.agentAuth.user.role, req.agentAuth.user.id, ticket)) {
      auditAgentAction(req.agentAuth, 'DENIED_TICKETS_READ', `GET ticket ${req.params.id} cizí řešitel`).catch(() => {});
      return res.status(403).json({ error: 'Tiket je přiřazený jinému řešiteli.' });
    }
    res.json(ticket);
  } catch (err: any) { agentError(res, err); }
});
router.post('/agent/tickets/:id/messages', requireAgent('tickets:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const content = validStringField(req.body?.content, 20_000);
  if (!content || !content.trim()) return res.status(400).json({ error: 'content je povinný řetězec.' });
  const isInternal = req.body?.isInternal === undefined ? false : validBooleanField(req.body.isInternal);
  if (isInternal === undefined) return res.status(400).json({ error: 'isInternal musí být boolean.' });
  try {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id }, select: { id: true, assignedToId: true } });
    if (!ticket) return res.status(404).json({ error: 'Tiket nenalezen.' });
    if (!volunteerCanAccessTicket(req.agentAuth.user.role, req.agentAuth.user.id, ticket)) {
      auditAgentAction(req.agentAuth, 'DENIED_TICKETS_WRITE', `POST message ticket ${req.params.id} cizí řešitel`).catch(() => {});
      return res.status(403).json({ error: 'Tiket je přiřazený jinému řešiteli.' });
    }
    const message = await prisma.supportTicketMessage.create({
      data: { ticketId: ticket.id, userId: req.agentAuth.user.id, content, isInternal },
    });
    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { lastActivityAt: new Date(), ...(isInternal ? { internalNotesCount: { increment: 1 } } : {}) },
    });
    await auditAgentAction(req.agentAuth, 'TICKET_MESSAGE', `POST message ticket ${ticket.id} internal=${isInternal}`);
    res.status(201).json(message);
  } catch (err: any) { agentError(res, err); }
});
router.put('/agent/tickets/:id', requireAgent('tickets:write'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  const { status, assignedToId, priority } = req.body || {};
  const patch: any = {};
  if (status !== undefined) {
    if (!isValidTicketStatus(status)) return res.status(400).json({ error: 'Neplatný status tiketu.' });
    patch.status = status;
    patch.resolvedAt = (status === 'resolved' || status === 'closed') ? new Date() : null;
  }
  if (priority !== undefined) {
    if (!isValidTicketPriority(priority)) return res.status(400).json({ error: 'Neplatná priorita tiketu.' });
    patch.priority = priority;
  }
  if (assignedToId !== undefined) {
    if (assignedToId !== null && typeof assignedToId !== 'string') return res.status(400).json({ error: 'Neplatný assignedToId.' });
    patch.assignedToId = assignedToId || null;
    patch.assignedById = assignedToId ? req.agentAuth.user.id : null;
    patch.assignedAt = assignedToId ? new Date() : null;
  }
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'Žádná povolená pole.' });
  try {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id }, select: { id: true, assignedToId: true } });
    if (!ticket) return res.status(404).json({ error: 'Tiket nenalezen.' });
    if (!volunteerCanAccessTicket(req.agentAuth.user.role, req.agentAuth.user.id, ticket)) {
      auditAgentAction(req.agentAuth, 'DENIED_TICKETS_WRITE', `PUT ticket ${req.params.id} cizí řešitel`).catch(() => {});
      return res.status(403).json({ error: 'Tiket je přiřazený jinému řešiteli.' });
    }
    // Dobrovolník si tiket smí vzít jen sám, nepřiřazuje ho jiným.
    if (req.agentAuth.user.role === 'VOLUNTEER' && patch.assignedToId && patch.assignedToId !== req.agentAuth.user.id) {
      return res.status(403).json({ error: 'Dobrovolník může tiket přiřadit jen sobě.' });
    }
    if (patch.assignedToId) {
      const assignee = await prisma.user.findUnique({ where: { id: patch.assignedToId }, select: { id: true, role: true, status: true } });
      const staffRoles = ['VOLUNTEER', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN'];
      if (!assignee || assignee.status !== 'ACTIVE' || !staffRoles.includes(assignee.role)) {
        return res.status(400).json({ error: 'Řešitel musí být aktivní uživatel s rolí pro tikety.' });
      }
    }
    patch.lastActivityAt = new Date();
    const updated = await prisma.supportTicket.update({ where: { id: req.params.id }, data: patch });
    await auditAgentAction(req.agentAuth, 'TICKET_WRITE', `PUT ticket ${req.params.id}`);
    res.json(updated);
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/settings', requireAgent('settings:read'), async (_req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const rows = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
    // Hodnoty se vracejí, ale tajemství a seznam schválených uživatelů
    // laboratoře jsou vždy redigované (value=null, redacted=true).
    res.json(rows.map((r: any) => redactSetting(r)));
  } catch (err: any) { agentError(res, err); }
});
router.get('/agent/settings/:key', requireAgent('settings:read'), async (req: any, res) => {
  const prisma = prismaOr503(res); if (!prisma) return;
  try {
    const row = await prisma.systemSetting.findUnique({ where: { key: req.params.key } });
    if (!row) return res.status(404).json({ error: 'Nastavení nenalezeno.' });
    res.json(redactSetting(row));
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
