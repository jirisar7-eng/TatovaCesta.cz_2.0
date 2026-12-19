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
    case 'QUEUED': return 'Dotaz čeká na Sofii. Odpověď se tu objeví, jakmile ji Sofie napíše.';
    case 'CLAIMED': return 'Sofie dotaz právě zpracovává.';
    case 'ANSWERED': return 'Sofie odpověděla.';
    case 'EXPIRED': return 'Dotaz vypršel bez odpovědi. Zkuste to prosím znovu.';
    case 'REJECTED': return 'Na tento dotaz Sofie nemůže odpovědět.';
  }
}

const db = () => (isPrismaAvailable() ? (getPrismaClient() as any) : null);

export async function enqueueQuestion(question: string, route: string) {
  const prisma = db();
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  const pollToken = crypto.randomBytes(32).toString('base64url');
  const record = await prisma.sofieChatQuestion.create({
    data: {
      question,
      route: String(route || '/').slice(0, 200),
      status: 'QUEUED',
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

// Vypršení se vyhodnocuje při čtení, mazání obsahu řeší úklid (retence).
export function effectiveStatus(record: { status: string; expiresAt: Date; claimedUntil?: Date | null }): SofieChatStatus {
  if (record.status === 'ANSWERED' || record.status === 'REJECTED') return record.status;
  if (record.expiresAt <= new Date()) return 'EXPIRED';
  if (record.status === 'CLAIMED' && record.claimedUntil && record.claimedUntil <= new Date()) return 'QUEUED';
  return record.status as SofieChatStatus;
}

export async function listQueuedQuestions(limit = 20) {
  const prisma = db();
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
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

export async function answerQuestion(id: string, claimedBy: string, answer: string) {
  const prisma = db();
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  const result = await prisma.sofieChatQuestion.updateMany({
    where: { id, status: 'CLAIMED', claimedBy },
    data: { status: 'ANSWERED', answer, answeredAt: new Date(), claimedUntil: null },
  });
  return result.count > 0;
}
