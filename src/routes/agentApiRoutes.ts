import { Router } from 'express';
import { requireAuth, requireRole, AuthenticatedRequest } from '../middleware/authMiddleware';
import { CmsService } from '../services/cmsService';
import { createAgentToken, revokeAgentToken, authenticateAgentToken, agentCan, auditAgentAction } from '../services/agentTokenService';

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

const requireAgent = (scope: 'content:read' | 'content:write' | 'users:read') => async (req: any, res: any, next: any) => {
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

export default router;
