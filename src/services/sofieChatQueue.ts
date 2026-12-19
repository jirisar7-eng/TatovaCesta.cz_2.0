import crypto from 'crypto';
import { getPrismaClient, isPrismaAvailable } from '../db/prisma';

// Fronta dotazů pro Sofii (Muse). Sofie není synchronní API, které by web
// mohl zavolat: dotaz se zařadí do fronty a Sofie si ho přes konektor
// s agentním tokenem vyzvedne, odpoví a odpověď zapíše zpět. Návštěvník
// mezitím vidí pravdivý stav „čeká na Sofii“, nikdy předem napsanou odpověď
// vydávanou za Sofii.
//
// Bezpečnost: veřejný dotaz může obsahovat osobní údaje, proto se ukládá
// jen text dotazu a cesta stránky, retence 7 dní, audit bez obsahu dotazu,
// přístup k odpovědi jen s jednorázovým poll tokenem (v DB jen hash),
// vyzvednutí jen agentním tokenem se scope chat:read/chat:answer
// v průniku s RBAC rolí (viz agentTokenService).

export const SOFIE_CHAT_RETENTION_DAYS = 7;
export const SOFIE_CHAT_CLAIM_LEASE_MINUTES = 15;
export const SOFIE_CHAT_MAX_QUESTION = 2000;
export const SOFIE_CHAT_MAX_ANSWER = 8000;

export type SofieChatStatus = 'QUEUED' | 'CLAIMED' | 'ANSWERED' | 'EXPIRED' | 'REJECTED';

export function hashPollToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function validateQuestion(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const q = raw.trim();
  if (q.length < 3 || q.length > SOFIE_CHAT_MAX_QUESTION) return null;
  return q;
}

export function validateAnswer(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const a = raw.trim();
  if (a.length < 1 || a.length > SOFIE_CHAT_MAX_ANSWER) return null;
  return a;
}

// Stav pro návštěvníka: pravdivý, bez technických detailů.
export function visitorStatusText(status: SofieChatStatus): string {
  switch (status) {
    case 'QUEUED': return 'Dotaz čeká na Sofii. Odpověď obvykle během minut až desítek minut, ne okamžitě; když Sofie právě neběží, dotaz počká ve frontě.';
    case 'CLAIMED': return 'Sofie dotaz právě zpracovává.';
    case 'ANSWERED': return 'Sofie odpověděla.';
    case 'EXPIRED': return 'Dotaz vypršel bez odpovědi. Zkuste to prosím znovu.';
    case 'REJECTED': return 'Na tento dotaz Sofie nemůže odpovědět.';
  }
}

const db = () => (isPrismaAvailable() ? (getPrismaClient() as any) : null);

// Retence 7 dní: po vypršení se maže obsah dotazu i odpovědi, zůstane jen
// prázdný záznam ve stavu EXPIRED (návštěvník s poll tokenem uvidí pravdivě
// „vypršel“, ne 404). Sweep běží serverově při zařazení/vyzvednutí/výpisu
// fronty, throttlovaně nejvýš jednou za hodinu na proces — žádný nový cron
// na VPS. Selhání úklidu nesmí shodit frontu. Audit sweepu neexistuje,
// protože se nezapisuje žádný obsah; vrací se jen počet smazaných záznamů.
export const SOFIE_CHAT_SWEEP_INTERVAL_MS = 60 * 60 * 1000;

export function retentionSweepWhere(now: Date) {
  return {
    expiresAt: { lte: now },
    OR: [{ question: { not: '' } }, { answer: { not: null } }, { claimedBy: { not: null } }],
  };
}

export const retentionSweepData = {
  question: '',
  answer: null,
  claimedBy: null,
  claimedUntil: null,
  status: 'EXPIRED',
} as const;

export async function sweepExpiredQuestions(now = new Date(), client?: any): Promise<number> {
  const prisma = client === undefined ? db() : client;
  if (!prisma) return 0;
  const result = await prisma.sofieChatQuestion.updateMany({
    where: retentionSweepWhere(now),
    data: { ...retentionSweepData },
  });
  return result.count;
}

export function shouldSweep(nowMs: number, lastSweepMs: number): boolean {
  return nowMs - lastSweepMs >= SOFIE_CHAT_SWEEP_INTERVAL_MS;
}

let lastSweepAtMs = 0;
async function maybeSweepExpired(): Promise<void> {
  const nowMs = Date.now();
  if (!shouldSweep(nowMs, lastSweepAtMs)) return;
  lastSweepAtMs = nowMs;
  try {
    await sweepExpiredQuestions(new Date(nowMs));
  } catch { /* úklid retence nesmí blokovat frontu; zkusí se za hodinu */ }
}

export async function enqueueQuestion(question: string, route: string, userId?: string | null) {
  const prisma = db();
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  await maybeSweepExpired();
  const pollToken = crypto.randomBytes(32).toString('base64url');
  const record = await prisma.sofieChatQuestion.create({
    data: {
      question,
      route: String(route || '/').slice(0, 200),
      status: 'QUEUED',
      // Jen přihlášený tazatel: anonymní dotaz žádný účet nemá a push
      // o odpovědi mu proto nemá kam jít (polling v okně dál funguje).
      userId: userId || null,
      pollTokenHash: hashPollToken(pollToken),
      expiresAt: new Date(Date.now() + SOFIE_CHAT_RETENTION_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  // Poll token se vrací jen jednou, v DB je jen hash.
  return { id: record.id, pollToken, status: record.status as SofieChatStatus };
}

export async function getQuestionForVisitor(id: string, pollToken: string) {
  const prisma = db();
  if (!prisma || !id || !pollToken) return null;
  const record = await prisma.sofieChatQuestion.findUnique({ where: { id } });
  if (!record || record.pollTokenHash !== hashPollToken(pollToken)) return null;
  const status = effectiveStatus(record);
  return {
    id: record.id,
    status,
    statusText: visitorStatusText(status),
    answer: status === 'ANSWERED' ? record.answer : null,
    answeredAt: record.answeredAt,
  };
}

// Vypršení se vyhodnocuje při čtení a platí i pro zodpovězené dotazy:
// po 7 dnech už odpověď není k dispozici, mazání obsahu řeší sweep.
export function effectiveStatus(record: { status: string; expiresAt: Date; claimedUntil?: Date | null }): SofieChatStatus {
  if (record.expiresAt <= new Date()) return 'EXPIRED';
  if (record.status === 'ANSWERED' || record.status === 'REJECTED') return record.status;
  if (record.status === 'CLAIMED' && record.claimedUntil && record.claimedUntil <= new Date()) return 'QUEUED';
  return record.status as SofieChatStatus;
}

export async function listQueuedQuestions(limit = 20) {
  const prisma = db();
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  await maybeSweepExpired();
  const now = new Date();
  return prisma.sofieChatQuestion.findMany({
    where: {
      expiresAt: { gt: now },
      OR: [{ status: 'QUEUED' }, { status: 'CLAIMED', claimedUntil: { lte: now } }],
    },
    orderBy: { createdAt: 'asc' },
    take: Math.min(50, Math.max(1, limit)),
    select: { id: true, question: true, route: true, status: true, createdAt: true },
  });
}

export async function claimQuestion(id: string, claimedBy: string) {
  const prisma = db();
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  await maybeSweepExpired();
  const now = new Date();
  // Atomický claim: uspěje jen jeden, lease chrání před zaseknutím.
  const result = await prisma.sofieChatQuestion.updateMany({
    where: {
      id,
      expiresAt: { gt: now },
      OR: [{ status: 'QUEUED' }, { status: 'CLAIMED', claimedUntil: { lte: now } }],
    },
    data: { status: 'CLAIMED', claimedBy, claimedUntil: new Date(now.getTime() + SOFIE_CHAT_CLAIM_LEASE_MINUTES * 60 * 1000) },
  });
  if (result.count === 0) return null;
  return prisma.sofieChatQuestion.findUnique({
    where: { id },
    select: { id: true, question: true, route: true, createdAt: true },
  });
}

export async function answerQuestion(id: string, claimedBy: string, answer: string, client?: any, now = new Date()) {
  const prisma = client === undefined ? db() : client;
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  const result = await prisma.sofieChatQuestion.updateMany({
    // Po vypršení retence už odpověď nesmí oživit smazaný/expired záznam.
    where: { id, status: 'CLAIMED', claimedBy, expiresAt: { gt: now } },
    data: { status: 'ANSWERED', answer, answeredAt: now, claimedUntil: null },
  });
  if (result.count === 0) return null;
  // Pro push „Sofie odpověděla“ přihlášenému tazateli; obsah se nevrací.
  const record = await prisma.sofieChatQuestion.findUnique({
    where: { id },
    select: { userId: true, route: true },
  }).catch(() => null);
  return { answered: true, userId: record?.userId ?? null, route: record?.route ?? '/' };
}


// Soukromé zprávy portálu: odpověď Sofie přihlášenému tazateli se mu
// ukáže i jako soukromá zpráva v profilu. Je to pohled na stejný záznam
// fronty (žádná druhá kopie obsahu), takže platí stejná retence 7 dní
// a po vypršení zpráva zmizí. Anonymní dotaz účet nemá, zpráva nevzniká;
// odpověď dál vidí jen v chatovacím okně přes poll token.
export const PRIVATE_MESSAGES_URL = '/portal/zpravy';

// Přímá zpráva od Sofie (ne odpověď na dotaz) má route soukromých zpráv
// a předmět uložený v poli question; žádný dotaz uživatele k ní nepatří.
export const DIRECT_MESSAGE_ROUTE = PRIVATE_MESSAGES_URL;

export function isDirectPrivateMessage(record: { route?: string | null }): boolean {
  return record.route === DIRECT_MESSAGE_ROUTE;
}

export function privateMessageFromQuestion(record: any) {
  const direct = isDirectPrivateMessage(record);
  return {
    id: record.id,
    sender: 'Sofie',
    kind: direct ? 'direct' : 'answer',
    subject: direct ? (record.question || 'Zpráva od Sofie') : 'Odpověď Sofie na váš dotaz',
    question: direct ? '' : record.question,
    body: record.answer,
    route: record.route,
    answeredAt: record.answeredAt,
    expiresAt: record.expiresAt,
    readAt: record.messageReadAt ?? null,
    unread: !record.messageReadAt,
  };
}

export function privateMessagesWhere(userId: string, now = new Date()) {
  return {
    userId,
    status: 'ANSWERED',
    answer: { not: null },
    expiresAt: { gt: now },
  };
}

export interface PrivateMessagesPageOptions {
  limit?: number;
  offset?: number;
  // Jen pro serverové slučování schránek; veřejné API dál drží limit 50.
  maxLimit?: number;
}

export function normalizePrivateMessagesPage(options: PrivateMessagesPageOptions = {}) {
  const rawLimit = Number(options.limit);
  const rawOffset = Number(options.offset);
  return {
    limit: Number.isFinite(rawLimit)
      ? Math.min(Math.min(10050, Math.max(50, Math.floor(options.maxLimit || 50))), Math.max(1, Math.floor(rawLimit)))
      : 50,
    offset: Number.isFinite(rawOffset) ? Math.min(10000, Math.max(0, Math.floor(rawOffset))) : 0,
  };
}

export async function listPrivateMessages(
  userId: string,
  client?: any,
  now = new Date(),
  options: PrivateMessagesPageOptions = {},
) {
  const prisma = client === undefined ? db() : client;
  if (!prisma || !userId) throw new Error('DATABASE_UNAVAILABLE');
  if (client === undefined) await maybeSweepExpired();
  const where = privateMessagesWhere(userId, now);
  const { limit, offset } = normalizePrivateMessagesPage(options);
  const records = await prisma.sofieChatQuestion.findMany({
    where,
    // Stabilní řazení i při stejné answeredAt, jinak stránkování může
    // zprávu přeskočit nebo vrátit dvakrát.
    orderBy: [{ answeredAt: 'desc' }, { id: 'desc' }],
    skip: offset,
    take: limit,
    select: {
      id: true, question: true, answer: true, route: true,
      answeredAt: true, expiresAt: true, messageReadAt: true,
    },
  });
  const items = records.map(privateMessageFromQuestion);
  // Počty musí platit pro všechny zprávy, ne jen pro vrácenou stránku.
  const count = prisma.sofieChatQuestion.count?.bind(prisma.sofieChatQuestion);
  const [totalCount, unreadCount] = count
    ? await Promise.all([
        count({ where }),
        count({ where: { ...where, messageReadAt: null } }),
      ])
    : [offset + items.length, items.filter((i: any) => i.unread).length];
  return {
    items,
    unreadCount,
    totalCount,
    limit,
    offset,
    hasMore: offset + items.length < totalCount,
  };
}

export async function markPrivateMessageRead(userId: string, id: string, client?: any, now = new Date()) {
  const prisma = client === undefined ? db() : client;
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  if (!userId || !id) return null;
  if (client === undefined) await maybeSweepExpired();
  const where = { ...privateMessagesWhere(userId, now), id };
  // Idempotentní: první přečtení se nepřepisuje opakovaným požadavkem.
  const result = await prisma.sofieChatQuestion.updateMany({
    where: { ...where, messageReadAt: null },
    data: { messageReadAt: now },
  });
  if (result.count > 0) return { id, readAt: now };
  const existing = await prisma.sofieChatQuestion.findFirst({
    where,
    select: { id: true, messageReadAt: true },
  });
  return existing?.messageReadAt ? { id, readAt: existing.messageReadAt } : null;
}

// Přímé odeslání soukromé zprávy Sofií přes konektor (agentní token,
// scope chat:answer): zpráva vznikne rovnou jako zodpovězený záznam
// příjemce, takže platí stejná retence 7 dní, nepřečtený stav i push
// jako u odpovědi na dotaz. Příjemce se hledá podle e-mailu účtu i
// propojeného Google/Microsoft e-mailu; neaktivní účet zprávu nedostane.
// Poll token se nikdy nevrací, v DB je jen hash náhodné hodnoty.
export const DIRECT_MESSAGE_MAX_SUBJECT = 200;

export function validateDirectMessage(rawSubject: unknown, rawBody: unknown) {
  const body = validateAnswer(rawBody);
  if (!body) return null;
  const subject = typeof rawSubject === 'string' && rawSubject.trim()
    ? rawSubject.trim().slice(0, DIRECT_MESSAGE_MAX_SUBJECT)
    : 'Zpráva od Sofie';
  return { subject, body };
}

export function directMessageRecipientWhere(to: string) {
  const email = to.trim().toLowerCase();
  return {
    status: 'ACTIVE',
    OR: [
      { email: { equals: email, mode: 'insensitive' } },
      { googleEmail: { equals: email, mode: 'insensitive' } },
      { microsoftEmail: { equals: email, mode: 'insensitive' } },
    ],
  };
}

export async function sendDirectPrivateMessage(
  input: { to: string; subject?: unknown; body: unknown },
  client?: any,
  now = new Date(),
) {
  const prisma = client === undefined ? db() : client;
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  const to = typeof input?.to === 'string' ? input.to.trim() : '';
  const message = validateDirectMessage(input?.subject, input?.body);
  if (!to || !message) return { error: 'INVALID' as const };
  if (client === undefined) await maybeSweepExpired();
  const recipient = await prisma.user.findFirst({
    where: directMessageRecipientWhere(to),
    select: { id: true },
  });
  if (!recipient) return { error: 'RECIPIENT_NOT_FOUND' as const };
  const record = await prisma.sofieChatQuestion.create({
    data: {
      question: message.subject,
      route: DIRECT_MESSAGE_ROUTE,
      status: 'ANSWERED',
      userId: recipient.id,
      pollTokenHash: hashPollToken(crypto.randomBytes(32).toString('base64url')),
      answer: message.body,
      answeredAt: now,
      expiresAt: new Date(now.getTime() + SOFIE_CHAT_RETENTION_DAYS * 24 * 60 * 60 * 1000),
    },
    select: { id: true, expiresAt: true },
  });
  return { id: record.id, userId: recipient.id, expiresAt: record.expiresAt };
}
