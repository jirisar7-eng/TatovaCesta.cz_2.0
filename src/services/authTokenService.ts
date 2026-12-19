import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../db/prisma';

export const hashAuthToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
export function newAuthToken() { return crypto.randomBytes(32).toString('base64url'); }

export async function issueAuthToken(userId: string, purpose: 'PASSWORD_RESET' | 'EMAIL_VERIFY', ttlMs = 60 * 60 * 1000, client: any = prisma) {
  const token = newAuthToken();
  if (!isPrismaAvailable()) throw new Error('DATABASE_UNAVAILABLE');
  await client.authToken.create({ data: { userId, purpose, tokenHash: hashAuthToken(token), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}
// P1 auditora: spotreba reset tokenu, zmena hesla a revokace vsech
// AuthSession musi byt jedna transakce. Jinak selhani uprostred
// spotrebuje token bez zmeny hesla, nebo zmeni heslo a stare relace
// zustanou platne. Ostatni cekajici reset tokeny se zneplatni take.
export async function resetPasswordWithToken(token: string, passwordHash: string): Promise<string | null> {
  if (!isPrismaAvailable() || !token) return null;
  return (prisma as any).$transaction(async (tx: any) => {
    const now = new Date();
    const row = await tx.authToken.findUnique({ where: { tokenHash: hashAuthToken(token) } });
    if (!row || row.purpose !== 'PASSWORD_RESET' || row.usedAt || row.expiresAt <= now) return null;
    const claim = await tx.authToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claim.count !== 1) return null;
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
    await tx.authSession.updateMany({
      where: { userId: row.userId, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.authToken.updateMany({
      where: { userId: row.userId, purpose: 'PASSWORD_RESET', usedAt: null },
      data: { usedAt: now },
    });
    return row.userId as string;
  });
}
export async function verifyEmailWithToken(token: string): Promise<string | null> {
  if (!isPrismaAvailable() || !token) return null;
  return (prisma as any).$transaction(async (tx: any) => {
    const now = new Date();
    const row = await tx.authToken.findUnique({ where: { tokenHash: hashAuthToken(token) } });
    if (!row || row.purpose !== 'EMAIL_VERIFY' || row.usedAt || row.expiresAt <= now) return null;
    const claim = await tx.authToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (claim.count !== 1) return null;
    await tx.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: now } });
    return row.userId as string;
  });
}
export async function consumeAuthToken(token: string, purpose: 'PASSWORD_RESET' | 'EMAIL_VERIFY') {
  if (!isPrismaAvailable() || !token) return null;
  const row = await (prisma as any).authToken.findUnique({ where: { tokenHash: hashAuthToken(token) } });
  if (!row || row.purpose !== purpose || row.usedAt || row.expiresAt <= new Date()) return null;
  const claim = await (prisma as any).authToken.updateMany({
    where: { id: row.id, usedAt: null, expiresAt: { gt: new Date() } },
    data: { usedAt: new Date() },
  });
  return claim.count === 1 ? row.userId as string : null;
}
export async function createAuthSession(userId: string, userAgent?: string, ttlMs = 24 * 60 * 60 * 1000) {
  const token = newAuthToken();
  if (!isPrismaAvailable()) throw new Error('DATABASE_UNAVAILABLE');
  await (prisma as any).authSession.create({ data: { userId, tokenHash: hashAuthToken(token), userAgent: userAgent?.slice(0, 500), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}
export async function revokeAuthSession(token: string) {
  if (!isPrismaAvailable() || !token) return false;
  const r = await (prisma as any).authSession.updateMany({ where: { tokenHash: hashAuthToken(token), revokedAt: null }, data: { revokedAt: new Date() } });
  return r.count === 1;
}
export async function revokeAllAuthSessions(userId: string) {
  if (!isPrismaAvailable()) return 0;
  const r = await (prisma as any).authSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  return r.count;
}

// --- AuthSession ridi autentizaci (audit nocni smeny) ---
// JWT nese jen sid; platnost urcuje zaznam v DB. Revokace (reset hesla,
// logout, zmena 2FA) proto okamzite zneplatni i dosud platny JWT.
export async function createSessionRecord(userId: string, userAgent?: string, ttlMs = 24 * 60 * 60 * 1000) {
  if (!isPrismaAvailable()) throw new Error('DATABASE_UNAVAILABLE');
  const id = crypto.randomUUID();
  const row = await (prisma as any).authSession.create({
    data: { id, userId, tokenHash: hashAuthToken(id), userAgent: userAgent?.slice(0, 500), expiresAt: new Date(Date.now() + ttlMs) },
  });
  return { id: row.id as string, expiresAt: row.expiresAt as Date };
}
export async function verifyAuthSession(sessionId: unknown, userId: string): Promise<boolean> {
  if (!isPrismaAvailable() || typeof sessionId !== 'string' || !sessionId) return false;
  const row = await (prisma as any).authSession.findUnique({ where: { id: sessionId } });
  if (!row || row.userId !== userId || row.revokedAt || row.expiresAt <= new Date()) return false;
  // lastSeenAt jen obcas, at kazdy request nepise do DB.
  if (Date.now() - new Date(row.lastSeenAt).getTime() > 5 * 60 * 1000) {
    await (prisma as any).authSession.updateMany({
      where: { id: sessionId, revokedAt: null, lastSeenAt: { lt: new Date(Date.now() - 5 * 60 * 1000) } },
      data: { lastSeenAt: new Date() },
    }).catch(() => {});
  }
  return true;
}
export async function revokeAuthSessionById(sessionId: unknown) {
  if (!isPrismaAvailable() || typeof sessionId !== 'string' || !sessionId) return false;
  const r = await (prisma as any).authSession.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
  return r.count === 1;
}
