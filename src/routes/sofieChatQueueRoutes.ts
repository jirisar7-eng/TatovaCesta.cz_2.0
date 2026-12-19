import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import {
  enqueueQuestion, getQuestionForVisitor, listQueuedQuestions,
  claimQuestion, answerQuestion, validateQuestion, validateAnswer,
  listPrivateMessages, markPrivateMessageRead, PRIVATE_MESSAGES_URL,
  sendDirectPrivateMessage,
} from '../services/sofieChatQueue';
import { requireAuth } from '../middleware/authMiddleware';
import {
  authenticateAgentToken, agentCan, auditAgentAction, AgentScope,
} from '../services/agentTokenService';
import { notifyPush, privateMessagePush, sofieAnswerPush } from '../services/pushEvents';
import {
  listUserPrivateMessages, markUserPrivateMessageRead,
  replyToUserPrivateMessage, sendUserPrivateMessage,
} from '../services/userPrivateMessages';

// Fronta dotazů pro Sofii (Muse). Veřejná část jen zařadí dotaz a čte
// odpověď s poll tokenem; agentní část (vyzvednutí + odpověď) vyžaduje
// agentní token se scope chat:read/chat:answer v průniku s RBAC rolí.
// Audit nikdy neobsahuje text dotazu ani odpovědi.

const router = Router();

const enqueueLimiter = process.env.NODE_ENV === 'test'
  ? ((_req: Request, _res: Response, next: () => void) => next())
  : rateLimit({
      windowMs: 60 * 60 * 1000,
      max: 10,
      message: { error: 'Příliš mnoho dotazů. Zkuste to prosím znovu za hodinu.' },
      standardHeaders: true,
      legacyHeaders: false,
    });

router.post('/sofie-chat/questions', enqueueLimiter as any, async (req: any, res: Response) => {
  const question = validateQuestion(req.body?.message ?? req.body?.question);
  if (!question) return res.status(400).json({ error: 'Dotaz musí mít 3 až 2000 znaků.' });
  try {
    // Přihlášenému tazateli přijde po odpovědi push; anonymnímu nemá kam.
    const askerId = req.user?.id && req.user.id !== 'preview-actor'
      && req.user.status !== 'BANNED' && req.user.status !== 'SUSPENDED'
      && !(req.user.totpEnabled && !req.tokenMfaVerified)
      ? req.user.id
      : null;
    const created = await enqueueQuestion(question, String(req.body?.currentRoute || '/'), askerId);
    return res.status(202).json({
      id: created.id,
      pollToken: created.pollToken,
      status: created.status,
      privateMessage: Boolean(askerId),
      message: askerId
        ? 'Dotaz čeká na Sofii. Odpověď obvykle během minut až desítek minut, ne okamžitě; když Sofie právě neběží, dotaz počká ve frontě. Přijde vám sem i do soukromých zpráv v profilu. Nejde o právní poradenství.'
        : 'Dotaz čeká na Sofii. Odpověď obvykle během minut až desítek minut, ne okamžitě; když Sofie právě neběží, dotaz počká ve frontě. Nejde o právní poradenství.',
    });
  } catch {
    return res.status(503).json({ error: 'Fronta dotazů je právě nedostupná. Zkuste to prosím znovu.' });
  }
});

// Soukromé zprávy přihlášeného uživatele: odpovědi Sofie i vzájemné zprávy uživatelů.
// Jen vlastní zprávy, server vynucuje podle přihlášeného účtu.
const privateNoStore = (res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Authorization, Cookie');
};

// Odesílání mezi uživateli omezujeme podle účtu, ne jen IP adresy.
const privateMessageSendLimiter = process.env.NODE_ENV === 'test'
  ? ((_req: Request, _res: Response, next: () => void) => next())
  : rateLimit({
      windowMs: 60 * 60 * 1000,
      max: 60,
      keyGenerator: (req: any) => `private-message:${req.user?.id || 'anon'}`,
      message: { error: 'Příliš mnoho soukromých zpráv. Zkuste to prosím znovu za hodinu.' },
      standardHeaders: true,
      legacyHeaders: false,
    });

router.get('/private-messages', requireAuth as any, async (req: any, res: Response) => {
  privateNoStore(res);
  try {
    const limit = Number(req.query.limit);
    const offset = Number(req.query.offset);
    const safeLimit = Number.isFinite(limit) ? Math.min(50, Math.max(1, Math.floor(limit))) : 50;
    const safeOffset = Number.isFinite(offset) ? Math.min(10000, Math.max(0, Math.floor(offset))) : 0;
    // Jedna schránka: zprávy od Sofie i vzájemné zprávy uživatelů.
    // Z každého zdroje načteme limit+offset nejnovějších a sloučíme je,
    // aby stránkování nad spojeným seznamem nic nepřeskočilo.
    const fetchCount = safeLimit + safeOffset;
    const [sofie, users] = await Promise.all([
      listPrivateMessages(req.user.id, undefined, new Date(), { limit: fetchCount, offset: 0, maxLimit: fetchCount }),
      listUserPrivateMessages(req.user.id, undefined, { limit: fetchCount, offset: 0, maxLimit: fetchCount }),
    ]);
    const items = [...sofie.items, ...users.items]
      .sort((a: any, b: any) => {
        const byDate = new Date(b.answeredAt || b.createdAt).getTime()
          - new Date(a.answeredAt || a.createdAt).getTime();
        return byDate || String(b.id).localeCompare(String(a.id));
      })
      .slice(safeOffset, safeOffset + safeLimit);
    const totalCount = sofie.totalCount + users.totalCount;
    return res.json({
      items,
      unreadCount: sofie.unreadCount + users.unreadCount,
      totalCount,
      limit: safeLimit,
      offset: safeOffset,
      hasMore: safeOffset + items.length < totalCount,
    });
  } catch {
    return res.status(503).json({ error: 'Soukromé zprávy jsou právě nedostupné.' });
  }
});

router.post('/private-messages', requireAuth as any, privateMessageSendLimiter as any, async (req: any, res: Response) => {
  privateNoStore(res);
  try {
    const sent = await sendUserPrivateMessage({
      senderId: req.user.id,
      to: req.body?.to,
      subject: req.body?.subject,
      body: req.body?.body,
    });
    if ('error' in sent) {
      if (sent.error === 'INVALID') {
        return res.status(400).json({ error: 'Zadejte platný e-mail příjemce a text zprávy 1 až 8000 znaků.' });
      }
      if (sent.error === 'SELF') {
        return res.status(400).json({ error: 'Soukromou zprávu si nemůžete poslat sami sobě.' });
      }
      if (sent.error === 'SENDER_NOT_ACTIVE') {
        return res.status(403).json({ error: 'Váš účet není aktivní.' });
      }
      return res.status(404).json({ error: 'Aktivní účet s tímto e-mailem neexistuje.' });
    }
    void notifyPush(sent.userId, privateMessagePush());
    return res.status(201).json({ success: true, id: sent.id, createdAt: sent.createdAt });
  } catch {
    return res.status(503).json({ error: 'Soukromé zprávy jsou právě nedostupné.' });
  }
});

router.post('/private-messages/:id/reply', requireAuth as any, privateMessageSendLimiter as any, async (req: any, res: Response) => {
  privateNoStore(res);
  try {
    const sent = await replyToUserPrivateMessage({
      senderId: req.user.id,
      messageId: String(req.params.id),
      subject: req.body?.subject,
      body: req.body?.body,
    });
    if ('error' in sent) {
      if (sent.error === 'INVALID') {
        return res.status(400).json({ error: 'Text odpovědi musí mít 1 až 8000 znaků.' });
      }
      if (sent.error === 'SENDER_NOT_ACTIVE') {
        return res.status(403).json({ error: 'Váš účet není aktivní.' });
      }
      return res.status(404).json({ error: 'Zpráva nebo aktivní účet druhého účastníka neexistuje.' });
    }
    void notifyPush(sent.userId, privateMessagePush());
    return res.status(201).json({ success: true, id: sent.id, createdAt: sent.createdAt });
  } catch {
    return res.status(503).json({ error: 'Soukromé zprávy jsou právě nedostupné.' });
  }
});

router.post('/private-messages/:id/read', requireAuth as any, async (req: any, res: Response) => {
  privateNoStore(res);
  try {
    const id = String(req.params.id);
    const done = await markUserPrivateMessageRead(req.user.id, id)
      || await markPrivateMessageRead(req.user.id, id);
    if (!done) return res.status(404).json({ error: 'Zpráva nenalezena.' });
    return res.json({ success: true, ...done });
  } catch {
    // Výpadek databáze není „zpráva nenalezena“.
    return res.status(503).json({ error: 'Soukromé zprávy jsou právě nedostupné.' });
  }
});

router.get('/sofie-chat/questions/:id', async (req: Request, res: Response) => {
  const pollToken = String(req.headers['x-poll-token'] || '');
  const found = await getQuestionForVisitor(String(req.params.id), pollToken).catch(() => null);
  if (!found) return res.status(404).json({ error: 'Dotaz nenalezen.' });
  return res.json(found);
});

const requireAgent = (scope: AgentScope) => async (req: any, res: Response, next: () => void) => {
  const header = String(req.headers.authorization || '');
  const auth = await authenticateAgentToken(header.replace(/^Bearer\s+/i, ''));
  if (!auth) return res.status(401).json({ error: 'Neplatný agentní token.' });
  if (!agentCan(auth, scope)) {
    auditAgentAction(auth, 'DENIED_' + scope.replace(':', '_').toUpperCase(), `${req.method} /api/agent/chat-queue`).catch(() => {});
    return res.status(403).json({ error: 'Token nebo role uživatele toto oprávnění nemá.' });
  }
  req.agentAuth = auth;
  next();
};

router.get('/agent/chat-queue', requireAgent('chat:read') as any, async (req: any, res: Response) => {
  try {
    const items = await listQueuedQuestions(Number(req.query.limit) || 20);
    await auditAgentAction(req.agentAuth, 'CHAT_READ', `GET /api/agent/chat-queue položek: ${items.length}`);
    return res.json({ items });
  } catch {
    return res.status(503).json({ error: 'Fronta dotazů je právě nedostupná.' });
  }
});

router.post('/agent/chat-queue/:id/claim', requireAgent('chat:answer') as any, async (req: any, res: Response) => {
  const claimedBy = `${req.agentAuth.user.id}:${req.agentAuth.token.id}`;
  const claimed = await claimQuestion(String(req.params.id), claimedBy).catch(() => null);
  if (!claimed) return res.status(409).json({ error: 'Dotaz už zpracovává někdo jiný, nebo vypršel.' });
  await auditAgentAction(req.agentAuth, 'CHAT_CLAIM', `POST /api/agent/chat-queue/${claimed.id}/claim`);
  return res.json(claimed);
});

router.post('/agent/chat-queue/:id/answer', requireAgent('chat:answer') as any, async (req: any, res: Response) => {
  const answer = validateAnswer(req.body?.answer);
  if (!answer) return res.status(400).json({ error: 'Odpověď musí mít 1 až 8000 znaků.' });
  const claimedBy = `${req.agentAuth.user.id}:${req.agentAuth.token.id}`;
  const done = await answerQuestion(String(req.params.id), claimedBy, answer).catch(() => null);
  if (!done) return res.status(409).json({ error: 'Dotaz není vyzvednutý tímto tokenem.' });
  void notifyPush(done.userId, sofieAnswerPush(PRIVATE_MESSAGES_URL));
  await auditAgentAction(req.agentAuth, 'CHAT_ANSWER', `POST /api/agent/chat-queue/${req.params.id}/answer`);
  return res.json({ success: true });
});

// Přímá soukromá zpráva od Sofie konkrétnímu uživateli přes konektor,
// bez předchozího dotazu. Stejný scope jako odpověď (chat:answer), aby
// šel použít současný token Sofie; audit bez předmětu, těla i e-mailu.
router.post('/agent/private-messages', requireAgent('chat:answer') as any, async (req: any, res: Response) => {
  privateNoStore(res);
  try {
    const sent = await sendDirectPrivateMessage({
      to: String(req.body?.to || ''),
      subject: req.body?.subject,
      body: req.body?.body,
    });
    if ('error' in sent && sent.error === 'INVALID') {
      return res.status(400).json({ error: 'Chybí příjemce (to) nebo text zprávy 1 až 8000 znaků.' });
    }
    if ('error' in sent) {
      return res.status(404).json({ error: 'Aktivní účet s tímto e-mailem neexistuje.' });
    }
    void notifyPush(sent.userId, sofieAnswerPush(PRIVATE_MESSAGES_URL));
    await auditAgentAction(req.agentAuth, 'PRIVATE_MESSAGE_SEND', `POST /api/agent/private-messages příjemce: ${sent.userId}`);
    return res.status(201).json({ success: true, id: sent.id, expiresAt: sent.expiresAt });
  } catch {
    return res.status(503).json({ error: 'Soukromé zprávy jsou právě nedostupné.' });
  }
});

export default router;
