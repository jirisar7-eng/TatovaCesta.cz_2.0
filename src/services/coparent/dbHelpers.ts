import { prisma, isPrismaAvailable } from '../../lib/prisma';

// DB pomocníci CoParent služeb: chyba, delegáty, audit, e-maily účtu.

export class CoParentError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function getDelegate(p: any, ...names: string[]) {
  if (!p) return undefined;
  for (const n of names) {
    if (p[n]) return p[n];
  }
  const lower = names[0]?.toLowerCase();
  if (lower) {
    for (const k of Object.keys(p)) {
      if (k.toLowerCase() === lower) return p[k];
    }
  }
  return undefined;
}

export function requireDb() {
  const p = prisma;
  if (!isPrismaAvailable() || !p) throw new CoParentError('Databáze není dostupná.', 503);
  return p;
}

export function delegate(p: any, name: string) {
  const d = getDelegate(p, name);
  if (!d) throw new CoParentError(`Prisma model ${name} není dostupný.`, 503);
  return d;
}

export async function audit(p: any, spaceId: string, userId: string, action: string, entity: string, entityId: string | null, details: string) {
  const auditLogDelegate = getDelegate(p, 'coParentAuditLog');
  if (!auditLogDelegate) return;
  await auditLogDelegate.create({
    data: { spaceId, userId, action, entity, entityId, details },
  });
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(value: unknown): string {
  return String(value || '').trim().toLowerCase();
}

/**
 * Všechny e-maily účtu: hlavní i propojené Google/Microsoft. Pozvánka může
 * znít na kterýkoli z nich — dřív se porovnával jen hlavní e-mail, takže
 * druhý rodič přihlášený přes Google pozvánku na svůj Google e-mail
 * přijmout nemohl. req.user propojené e-maily nenese (sanitizeUser je
 * odstraňuje), proto se dotahují z DB.
 */
export async function accountEmails(p: any, user: any): Promise<string[]> {
  const emails = new Set<string>();
  for (const v of [user?.email, user?.googleEmail, user?.microsoftEmail]) {
    const e = normalizeEmail(v);
    if (e) emails.add(e);
  }
  const userDelegate = getDelegate(p, 'user');
  if (userDelegate?.findUnique && user?.id) {
    try {
      const dbUser = await userDelegate.findUnique({
        where: { id: user.id },
        select: { email: true, googleEmail: true, microsoftEmail: true },
      });
      for (const v of [dbUser?.email, dbUser?.googleEmail, dbUser?.microsoftEmail]) {
        const e = normalizeEmail(v);
        if (e) emails.add(e);
      }
    } catch { /* hlavní e-mail z req.user stačí jako záloha */ }
  }
  return [...emails];
}

/** Pořadí prostorů uživatele: sdílené (oba rodiče) první, pak nejstarší. */
export function sortSpacesForUser<T extends { members?: unknown[]; createdAt?: unknown }>(spaces: T[]): T[] {
  return [...spaces].sort((a, b) => {
    const am = Array.isArray(a.members) ? a.members.length : 0;
    const bm = Array.isArray(b.members) ? b.members.length : 0;
    const aShared = am > 1 ? 0 : 1;
    const bShared = bm > 1 ? 0 : 1;
    if (aShared !== bShared) return aShared - bShared;
    if (am !== bm) return bm - am;
    return new Date(a.createdAt as any).getTime() - new Date(b.createdAt as any).getTime();
  });
}

