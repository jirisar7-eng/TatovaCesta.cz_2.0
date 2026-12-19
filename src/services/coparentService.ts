import { prisma, isPrismaAvailable } from '../lib/prisma';
import { User } from '../types';
import crypto from 'crypto';
import {
  notifyCoParentOthers, notifyPush, coparentMessagePush, coparentRequestPush,
  coparentRequestDecisionPush, coparentExpensePush, coparentExpenseDecisionPush,
  coparentAgreementPush, coparentInviteAcceptedPush,
} from './pushEvents';
import { buildAgreementContent, custodyLabel, scheduleLabel } from './coparent/agreementText';
import { generateCareEvents } from './care/careEventsFromJudgment';
import { buildCoParentInviteEmail, sendPortalEmail } from './emailService';

// CoParent P0/P1 (18. 12. 2026):
// - každá operace nad prostorem ověřuje členství volajícího (owner nebo member),
// - odpovědi nikdy neobsahují passwordHash / TOTP tajemství / OAuth ID,
// - pozvánka nese roli a e-mail pozvaného; roli si přijímající nemůže zvolit sám,
// - export má stabilní tvar a SHA-256 kontrolní součet obsahu (ne „úřední otisk“).

export const COPARENT_ROLES = ['PARENT', 'FATHER', 'MOTHER', 'MEDIATOR', 'LAWYER'] as const;

/** České názvy rolí pozvaného (UI výběr i e-mail pozvánky). */
export const COPARENT_ROLE_LABELS: Record<(typeof COPARENT_ROLES)[number], string> = {
  PARENT: 'Rodič',
  FATHER: 'Otec',
  MOTHER: 'Matka',
  MEDIATOR: 'Mediátor',
  LAWYER: 'Advokát / právní zástupce',
};
export const COPARENT_CONFLICT_MODES = ['COOPERATION', 'DISAGREEMENT', 'HIGH_CONFLICT'] as const;
export const COPARENT_REQUEST_TYPES = ['SCHEDULE_CHANGE', 'EXPENSE_APPROVAL', 'AGREEMENT_MODIFICATION', 'OTHER'] as const;
export const COPARENT_DECISIONS = ['APPROVED', 'REJECTED'] as const;

// Veřejná projekce uživatele pro CoParent odpovědi. Nikdy sem nepřidávat
// passwordHash, totpSecret, totpTempSecret, totpBackupCodes, googleId, microsoftId.
export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  avatar: true,
} as const;

const SENSITIVE_KEYS = new Set([
  'passwordHash', 'password', 'totpSecret', 'totpTempSecret', 'totpBackupCodes',
  'totpEnabled', 'googleId', 'microsoftId', 'tokenHash', 'secret',
]);

/** Hluboce odstraní citlivé klíče z libovolné struktury před odesláním klientovi. */
export function stripSensitive<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => stripSensitive(v)) as T;
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k)) continue;
      out[k] = stripSensitive(v);
    }
    return out as T;
  }
  return value;
}

/** Stabilní JSON (seřazené klíče) pro kontrolní součet exportu. */
export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (value instanceof Date) return JSON.stringify(value.toISOString());
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stableStringify(v)}`).join(',')}}`;
}

export function sha256Hex(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export class CoParentError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function getDelegate(p: any, ...names: string[]) {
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

function requireDb() {
  const p = prisma;
  if (!isPrismaAvailable() || !p) throw new CoParentError('Databáze není dostupná.', 503);
  return p;
}

function delegate(p: any, name: string) {
  const d = getDelegate(p, name);
  if (!d) throw new CoParentError(`Prisma model ${name} není dostupný.`, 503);
  return d;
}

async function audit(p: any, spaceId: string, userId: string, action: string, entity: string, entityId: string | null, details: string) {
  const auditLogDelegate = getDelegate(p, 'coParentAuditLog');
  if (!auditLogDelegate) return;
  await auditLogDelegate.create({
    data: { spaceId, userId, action, entity, entityId, details },
  });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

export class CoParentService {
  /**
   * Ověří, že uživatel je vlastník nebo člen prostoru. Vrací prostor.
   * Cizí prostor = 403 (existenci cizích prostorů neprozrazujeme jinak než zákazem).
   */
  public static async assertMember(spaceId: string, userId: string) {
    const p = requireDb();
    if (!spaceId || typeof spaceId !== 'string') throw new CoParentError('Chybí spaceId.', 400);
    const spaceDelegate = delegate(p, 'coParentSpace');
    const space = await spaceDelegate.findUnique({ where: { id: spaceId } });
    if (!space) throw new CoParentError('Spolurodičovský prostor nenalezen.', 404);
    if (space.ownerId === userId) return space;
    const memberDelegate = delegate(p, 'coParentMember');
    const member = await memberDelegate.findFirst({ where: { spaceId, userId } });
    if (!member) throw new CoParentError('Nejste členem tohoto spolurodičovského prostoru.', 403);
    return space;
  }

  /** Všechny prostory, kde je uživatel vlastník nebo člen (oba rodiče). */
  public static async listSpaces(userId: string) {
    const p = requireDb();
    const spaceDelegate = delegate(p, 'coParentSpace');
    const spaces = await spaceDelegate.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId } } },
        ],
      },
      include: {
        members: { include: { user: { select: PUBLIC_USER_SELECT } }, orderBy: { createdAt: 'asc' } },
        children: { orderBy: { createdAt: 'asc' } },
      },
    });
    return stripSensitive(sortSpacesForUser(spaces || []).map((space: any) => ({
      id: space.id,
      title: space.title,
      conflictMode: space.conflictMode,
      ownerId: space.ownerId,
      isOwner: space.ownerId === userId,
      memberCount: (space.members || []).length,
      shared: (space.members || []).length > 1,
      members: space.members || [],
      children: (space.children || []).map((c: any) => ({ id: c.id, firstName: c.firstName, lastName: c.lastName })),
      createdAt: space.createdAt,
    })));
  }

  /**
   * Aktivní prostor uživatele. Dřív se bral libovolný první prostor, takže
   * druhý rodič, který si před přijetím pozvánky otevřel CoParent (a tím si
   * založil vlastní prázdný prostor), po přijetí dál viděl svůj prázdný
   * prostor místo sdíleného. Nově: výslovně zvolený prostor (pokud je člen),
   * jinak sdílený prostor s oběma rodiči, jinak nejstarší vlastní.
   */
  public static async getOrCreateSpace(user: User, preferredSpaceId?: string) {
    const p = requireDb();
    const spaceDelegate = delegate(p, 'coParentSpace');
    const include = {
      members: { include: { user: { select: PUBLIC_USER_SELECT } } },
      children: true,
      documents: true,
    };

    const spaces = await spaceDelegate.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { members: { some: { userId: user.id } } },
        ],
      },
      include,
    });

    if (spaces?.length) {
      const preferred = preferredSpaceId
        ? spaces.find((sp: any) => sp.id === preferredSpaceId)
        : undefined;
      return stripSensitive(preferred || sortSpacesForUser(spaces)[0]);
    }

    const space = await spaceDelegate.create({
      data: {
        title: 'Spolurodičovský prostor',
        conflictMode: 'COOPERATION',
        ownerId: user.id,
        members: { create: [{ userId: user.id, role: 'PARENT' }] },
      },
      include,
    });
    await audit(p, space.id, user.id, 'SPACE_CREATED', 'CoParentSpace', space.id,
      'Vytvořen nový spolurodičovský prostor.');
    return stripSensitive(space);
  }

  /** Dashboard ze skutečných dat prostoru; jen pro člena. */
  public static async getDashboard(spaceId: string, userId: string) {
    const p = requireDb();
    await CoParentService.assertMember(spaceId, userId);
    const spaceDelegate = delegate(p, 'coParentSpace');

    const space = await spaceDelegate.findUnique({
      where: { id: spaceId },
      include: {
        children: { orderBy: { createdAt: 'asc' } },
        members: { include: { user: { select: PUBLIC_USER_SELECT } }, orderBy: { createdAt: 'asc' } },
        events: { orderBy: { startDate: 'asc' } },
        handovers: { orderBy: { scheduledAt: 'asc' } },
        expenses: { orderBy: { createdAt: 'desc' } },
        requests: { orderBy: { createdAt: 'desc' } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 50,
          include: { sender: { select: PUBLIC_USER_SELECT } },
        },
        agreements: { orderBy: { createdAt: 'desc' } },
        documents: { orderBy: { createdAt: 'desc' } },
        items: { orderBy: { createdAt: 'desc' } },
        dailyUpdates: { orderBy: { date: 'desc' }, take: 50 },
      },
    });
    if (!space) throw new CoParentError('Spolurodičovský prostor nenalezen.', 404);

    const inviteDelegate = getDelegate(p, 'coParentInvite');
    const pendingInvites = inviteDelegate?.findMany
      ? (await inviteDelegate.findMany({
          where: { spaceId, status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
        })).filter((inv: any) => new Date(inv.expiresAt) > new Date())
          .map((inv: any) => ({
            // Kód vidí jen ověřený člen prostoru (assertMember výše) —
            // Jiří ho v UI nikde neviděl, takže pozvánku nemohl předat.
            id: inv.id, email: inv.email, role: inv.role, code: inv.code,
            invitedBy: inv.invitedBy, expiresAt: inv.expiresAt, createdAt: inv.createdAt,
          }))
      : [];

    const now = new Date();
    const upcomingHandovers = (space.handovers || []).filter(
      (h: any) => new Date(h.scheduledAt) >= now && h.status === 'SCHEDULED',
    );
    const pendingExpenses = (space.expenses || []).filter((e: any) => e.status === 'PENDING');
    const pendingRequests = (space.requests || []).filter((r: any) => r.status === 'PENDING');

    return stripSensitive({
      space: {
        id: space.id,
        title: space.title,
        conflictMode: space.conflictMode,
        ownerId: space.ownerId,
        createdAt: space.createdAt,
      },
      conflictMode: space.conflictMode,
      children: space.children || [],
      members: space.members || [],
      events: space.events || [],
      handovers: space.handovers || [],
      upcomingHandovers,
      expenses: space.expenses || [],
      pendingExpenses,
      requests: space.requests || [],
      pendingRequests,
      recentMessages: space.messages || [],
      agreements: space.agreements || [],
      agreementsCount: (space.agreements || []).length,
      documents: space.documents || [],
      items: space.items || [],
      dailyUpdates: space.dailyUpdates || [],
      pendingInvites,
    });
  }

  public static async updateConflictMode(spaceId: string, conflictMode: string, user: User) {
    const p = requireDb();
    if (!(COPARENT_CONFLICT_MODES as readonly string[]).includes(conflictMode)) {
      throw new CoParentError('Neplatný režim konfliktu.', 400);
    }
    await CoParentService.assertMember(spaceId, user.id);
    const spaceDelegate = delegate(p, 'coParentSpace');
    const updated = await spaceDelegate.update({
      where: { id: spaceId },
      data: { conflictMode },
    });
    await audit(p, spaceId, user.id, 'CONFLICT_MODE_CHANGED', 'CoParentSpace', spaceId,
      `Režim konfliktu změněn na: ${conflictMode}.`);
    return stripSensitive(updated);
  }

  public static async createRequest(spaceId: string, userId: string, type: string, details: string) {
    const p = requireDb();
    if (!(COPARENT_REQUEST_TYPES as readonly string[]).includes(type)) {
      throw new CoParentError('Neplatný typ žádosti.', 400);
    }
    if (!details?.trim() || details.length > 5000) {
      throw new CoParentError('Detail žádosti je povinný (max. 5000 znaků).', 400);
    }
    await CoParentService.assertMember(spaceId, userId);
    const requestDelegate = delegate(p, 'coParentRequest');
    const request = await requestDelegate.create({
      data: { spaceId, requesterId: userId, type, details: details.trim(), status: 'PENDING' },
    });
    await audit(p, spaceId, userId, 'REQUEST_CREATED', 'CoParentRequest', request.id,
      `Nová strukturovaná žádost [${type}].`);
    void notifyCoParentOthers(spaceId, userId, coparentRequestPush());
    return stripSensitive(request);
  }

  /** Schválení/zamítnutí žádosti — rozhoduje jiný člen než žadatel. */
  public static async updateRequestStatus(requestId: string, userId: string, status: string) {
    const p = requireDb();
    if (!(COPARENT_DECISIONS as readonly string[]).includes(status)) {
      throw new CoParentError('Neplatný stav žádosti.', 400);
    }
    const requestDelegate = delegate(p, 'coParentRequest');
    const request = await requestDelegate.findUnique({ where: { id: requestId } });
    if (!request) throw new CoParentError('Žádost nenalezena.', 404);
    await CoParentService.assertMember(request.spaceId, userId);
    if (request.status !== 'PENDING') {
      throw new CoParentError('O této žádosti už bylo rozhodnuto.', 409);
    }
    if (request.requesterId === userId) {
      throw new CoParentError('Vlastní žádost nemůžete schválit ani zamítnout; rozhoduje druhý člen prostoru.', 403);
    }
    const updated = await requestDelegate.update({ where: { id: requestId }, data: { status } });
    await audit(p, request.spaceId, userId, `REQUEST_${status}`, 'CoParentRequest', requestId,
      `Žádost byla ${status === 'APPROVED' ? 'schválena' : 'zamítnuta'}.`);
    void notifyPush(request.requesterId, coparentRequestDecisionPush(status));
    return stripSensitive(updated);
  }

  public static async sendMessage(spaceId: string, userId: string, content: string) {
    const p = requireDb();
    if (!content?.trim() || content.length > 5000) {
      throw new CoParentError('Zpráva je povinná (max. 5000 znaků).', 400);
    }
    const space = await CoParentService.assertMember(spaceId, userId);
    if (space.conflictMode === 'HIGH_CONFLICT') {
      throw new CoParentError(
        'V režimu vysokého konfliktu (HIGH_CONFLICT) je přímý chat deaktivován. Použijte prosím strukturované žádosti.',
        403,
      );
    }
    const messageDelegate = delegate(p, 'coParentMessage');
    const message = await messageDelegate.create({
      data: { spaceId, senderId: userId, content: content.trim(), isApproved: true },
      include: { sender: { select: PUBLIC_USER_SELECT } },
    });
    await audit(p, spaceId, userId, 'MESSAGE_SENT', 'CoParentMessage', message.id, 'Odeslána zpráva v chatu.');
    void notifyCoParentOthers(spaceId, userId, coparentMessagePush());
    return stripSensitive(message);
  }

  /**
   * Export záznamů prostoru. Tvar je stabilní a odpovídá tiskovému náhledu
   * (spaceId/spaceName/generatedAt/requestedBy/logs) i původnímu JSON exportu.
   * auditHash = SHA-256 kanonického JSONu obsahu bez samotného hashe; slouží
   * k ověření, že se soubor po stažení nezměnil. Není to úřední pečeť ani
   * důkaz neměnnosti záznamů na serveru.
   */
  public static async exportAuditData(spaceId: string, userId: string) {
    const p = requireDb();
    await CoParentService.assertMember(spaceId, userId);
    const spaceDelegate = delegate(p, 'coParentSpace');

    const space = await spaceDelegate.findUnique({
      where: { id: spaceId },
      include: {
        members: { include: { user: { select: PUBLIC_USER_SELECT } } },
        children: true,
        events: { orderBy: { startDate: 'asc' } },
        handovers: { orderBy: { scheduledAt: 'asc' } },
        messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: PUBLIC_USER_SELECT } } },
        agreements: true,
        expenses: true,
        dailyUpdates: true,
        requests: true,
        documents: true,
        items: true,
        auditLogs: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!space) throw new CoParentError('Prostor nenalezen.', 404);

    const requester = (space.members || []).find((m: any) => m.userId === userId)?.user;
    // Staré auditní detaily mohly obsahovat kód pozvánky — v exportu ho maskujeme.
    const maskInviteCodes = (text: string) => String(text || '').replace(/CP-[A-Z0-9]{4,}/g, 'CP-•••');
    const auditLogs = (space.auditLogs || []).map((log: any) => ({
      ...log,
      details: maskInviteCodes(log.details),
    }));

    const payload = stripSensitive({
      exportVersion: '2.0.0',
      exportedAt: new Date().toISOString(),
      generatedAt: new Date().toISOString(),
      spaceId: space.id,
      spaceName: space.title,
      requestedBy: requester ? `${requester.name} (${requester.email})` : userId,
      spaceInfo: {
        id: space.id,
        title: space.title,
        conflictMode: space.conflictMode,
        createdAt: space.createdAt,
      },
      members: space.members,
      children: space.children,
      events: space.events,
      handovers: space.handovers,
      messages: space.messages,
      agreements: space.agreements,
      expenses: space.expenses,
      dailyUpdates: space.dailyUpdates,
      requests: space.requests,
      documents: space.documents,
      items: space.items,
      auditLogs,
      logs: auditLogs,
      hashNote:
        'auditHash je SHA-256 kontrolní součet kanonického JSONu tohoto exportu (bez pole auditHash). ' +
        'Umožňuje ověřit, že se stažený soubor později nezměnil. Není to úřední pečeť, elektronický podpis ' +
        'ani důkaz, že záznamy na serveru nikdy nešly upravit.',
    });

    const auditHash = sha256Hex(stableStringify(payload));

    await audit(p, spaceId, userId, 'AUDIT_DATA_EXPORTED', 'CoParentSpace', spaceId,
      'Exportovány záznamy spolurodičovského prostoru.');

    return { ...payload, auditHash };
  }

  public static async createExpense(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    const amount = Number(data?.amount);
    if (!data?.title?.trim() || !Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
      throw new CoParentError('Výdaj musí mít název a kladnou částku.', 400);
    }
    const currency = String(data.currency || 'CZK').toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) throw new CoParentError('Neplatná měna.', 400);
    await CoParentService.assertMember(spaceId, userId);
    const expenseDelegate = delegate(p, 'coParentExpense');
    const expense = await expenseDelegate.create({
      data: {
        spaceId,
        createdBy: userId,
        title: String(data.title).trim().slice(0, 300),
        amount,
        currency,
        category: String(data.category || 'GENERAL').slice(0, 50),
        receiptUrl: data.receiptUrl ? String(data.receiptUrl).slice(0, 2000) : null,
        status: 'PENDING',
      },
    });
    await audit(p, spaceId, userId, 'EXPENSE_CREATED', 'CoParentExpense', expense.id,
      `Přidán nový výdaj: ${expense.title} (${expense.amount} ${expense.currency}).`);
    void notifyCoParentOthers(spaceId, userId, coparentExpensePush());
    return stripSensitive(expense);
  }

  /** Schválení/zamítnutí výdaje — rozhoduje jiný člen než autor výdaje. */
  public static async updateExpenseStatus(expenseId: string, userId: string, status: string) {
    const p = requireDb();
    if (!(COPARENT_DECISIONS as readonly string[]).includes(status)) {
      throw new CoParentError('Neplatný stav výdaje.', 400);
    }
    const expenseDelegate = delegate(p, 'coParentExpense');
    const expense = await expenseDelegate.findUnique({ where: { id: expenseId } });
    if (!expense) throw new CoParentError('Výdaj nenalezen.', 404);
    await CoParentService.assertMember(expense.spaceId, userId);
    if (expense.status !== 'PENDING') {
      throw new CoParentError('O tomto výdaji už bylo rozhodnuto.', 409);
    }
    if (expense.createdBy === userId) {
      throw new CoParentError('Vlastní výdaj nemůžete schválit ani zamítnout; rozhoduje druhý člen prostoru.', 403);
    }
    const updated = await expenseDelegate.update({ where: { id: expenseId }, data: { status } });
    await audit(p, expense.spaceId, userId, `EXPENSE_${status}`, 'CoParentExpense', expenseId,
      `Výdaj "${expense.title}" byl ${status === 'APPROVED' ? 'schválen' : 'zamítnut'}.`);
    void notifyPush(expense.createdBy, coparentExpenseDecisionPush(status));
    return stripSensitive(updated);
  }

  public static async createAgreement(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    if (!data?.title?.trim() || !data?.content?.trim() || data.content.length > 20000) {
      throw new CoParentError('Dohoda musí mít název a obsah (max. 20000 znaků).', 400);
    }
    await CoParentService.assertMember(spaceId, userId);
    const agreementDelegate = delegate(p, 'coParentAgreement');
    const agreement = await agreementDelegate.create({
      data: {
        spaceId,
        title: String(data.title).trim().slice(0, 300),
        content: String(data.content).trim(),
        status: 'PROPOSED',
      },
    });
    await audit(p, spaceId, userId, 'AGREEMENT_CREATED', 'CoParentAgreement', agreement.id,
      `Navržena nová dohoda: ${agreement.title}.`);
    void notifyCoParentOthers(spaceId, userId, coparentAgreementPush());
    return stripSensitive(agreement);
  }

  /**
   * Pozvánka: roli určuje zvoucí (allowlist), e-mail pozvaného se při přijetí
   * ověřuje proti účtu. Limit 5 pozvánek / hodinu na zvoucího (vedle IP limitu
   * na routě). Kód se do audit logu nezapisuje.
   *
   * Po vytvoření se pozvanému odešle e-mail s kódem (Jiří 19. 12. 2026:
   * „Měl by se poslat email“). Bez nastaveného SMTP se pravdivě vrací
   * emailSent=false a kód zůstává viditelný zvoucímu v UI jako záloha —
   * selhání e-mailu vytvořenou pozvánku nikdy neruší.
   */
  public static async createInvite(
    spaceId: string, userId: string, email: string, role: string = 'PARENT',
    deps: { sendEmail?: typeof sendPortalEmail } = {},
  ) {
    const p = requireDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(normalizedEmail)) {
      throw new CoParentError('Zadejte platný e-mail pozvaného rodiče.', 400);
    }
    if (!(COPARENT_ROLES as readonly string[]).includes(role)) {
      throw new CoParentError('Neplatná role pozvaného.', 400);
    }
    await CoParentService.assertMember(spaceId, userId);
    const inviteDelegate = delegate(p, 'coParentInvite');

    // Pozvat sám sebe ani stávajícího člena nedává smysl a mate to:
    // druhý rodič už v prostoru je, stačí mu říct, ať si prostor přepne.
    const inviterEmails = await accountEmails(p, { id: userId });
    if (inviterEmails.includes(normalizedEmail)) {
      throw new CoParentError('Nemůžete pozvat sami sebe. Pozvěte druhého rodiče na jeho e-mail.', 400);
    }
    const memberDelegate = delegate(p, 'coParentMember');
    const currentMembers = await memberDelegate.findMany({
      where: { spaceId },
      include: { user: { select: { id: true, email: true, googleEmail: true, microsoftEmail: true } } },
    });
    const alreadyMember = (currentMembers || []).some((m: any) =>
      [m.user?.email, m.user?.googleEmail, m.user?.microsoftEmail]
        .map(normalizeEmail).includes(normalizedEmail));
    if (alreadyMember) {
      throw new CoParentError('Tento rodič už je členem prostoru. Obsah s ním už sdílíte; pozvánka není potřeba.', 409);
    }

    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentCount = await inviteDelegate.count({
      where: { invitedBy: userId, createdAt: { gte: hourAgo } },
    });
    if (recentCount >= 5) {
      throw new CoParentError('Překročen limit pozvánek (5 za hodinu). Zkuste to prosím později.', 429);
    }

    // Předchozí čekající pozvánky pro stejný e-mail a prostor zneplatníme,
    // aby platil vždy jen nejnovější kód.
    await inviteDelegate.updateMany({
      where: { spaceId, email: normalizedEmail, status: 'PENDING' },
      data: { status: 'REVOKED' },
    });

    const code = `CP-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const invite = await inviteDelegate.create({
      data: {
        spaceId,
        invitedBy: userId,
        email: normalizedEmail,
        role,
        code,
        status: 'PENDING',
        expiresAt,
      },
    });
    // E-mail s kódem pozvanému. Jakékoli selhání (chybějící SMTP, chyba
    // odeslání) jen pravdivě ohlásíme v emailSent/emailSkipped — pozvánka
    // platí dál a kód je vidět v UI čekajících pozvánek.
    let emailSent = false;
    let emailSkipped: string | undefined;
    try {
      let inviterName: string | null = null;
      const userDelegate = getDelegate(p, 'user');
      if (userDelegate?.findUnique) {
        const inviter = await userDelegate.findUnique({
          where: { id: userId }, select: { name: true },
        }).catch(() => null);
        inviterName = inviter?.name || null;
      }
      const mail = buildCoParentInviteEmail({
        code,
        roleLabel: COPARENT_ROLE_LABELS[role as (typeof COPARENT_ROLES)[number]] || role,
        expiresAt,
        inviterName,
      });
      const result = await (deps.sendEmail ?? sendPortalEmail)(
        normalizedEmail, mail.subject, mail.html, mail.text,
      );
      emailSent = result.sent === true;
      if (!emailSent) emailSkipped = result.skipped || 'send-failed';
    } catch {
      emailSent = false;
      emailSkipped = 'send-failed';
    }

    await audit(p, spaceId, userId, 'INVITE_CREATED', 'CoParentInvite', invite.id,
      `Vytvořena pozvánka pro ${normalizedEmail} s rolí ${role}. `
      + (emailSent ? 'E-mail s kódem odeslán.' : 'E-mail s kódem se neodeslal (kód předá zvoucí).'));
    return stripSensitive({
      ...invite,
      emailSent,
      ...(emailSkipped ? { emailSkipped } : {}),
    });
  }

  /**
   * Přijetí pozvánky: roli určuje pozvánka (ne klient), e-mail účtu musí
   * odpovídat e-mailu pozvánky.
   */
  public static async acceptInvite(code: string, user: User) {
    const p = requireDb();
    const normalizedCode = String(code || '').trim().toUpperCase();
    if (!/^CP-[A-Z0-9]{8,}$/.test(normalizedCode)) {
      throw new CoParentError('Neplatný formát kódu pozvánky.', 400);
    }
    const inviteDelegate = delegate(p, 'coParentInvite');
    const invite = await inviteDelegate.findUnique({ where: { code: normalizedCode } });

    if (!invite) throw new CoParentError('Pozvánka s tímto kódem nebyla nalezena.', 404);
    if (invite.status !== 'PENDING') {
      throw new CoParentError('Tato pozvánka již byla využita, zneplatněna nebo vypršela.', 409);
    }
    if (new Date() > new Date(invite.expiresAt)) {
      await inviteDelegate.update({ where: { id: invite.id }, data: { status: 'EXPIRED' } });
      throw new CoParentError('Platnost pozvánky vypršela (48 h).', 410);
    }
    if (!invite.spaceId) throw new CoParentError('Pozvánka není přiřazena k žádnému prostoru.', 409);
    const emails = await accountEmails(p, user);
    if (!emails.includes(normalizeEmail(invite.email))) {
      throw new CoParentError(
        'Pozvánka byla vytvořena pro jiný e-mail. Přihlaste se účtem s e-mailem, na který pozvánka zní (platí i propojený Google/Microsoft e-mail v profilu).',
        403,
      );
    }

    const spaceDelegate = delegate(p, 'coParentSpace');
    const spaceExists = await spaceDelegate.findUnique({ where: { id: invite.spaceId } });
    if (!spaceExists) {
      throw new CoParentError('Pracovní prostor přidružený k této pozvánce neexistuje nebo byl smazán.', 404);
    }

    const role = (COPARENT_ROLES as readonly string[]).includes(invite.role) ? invite.role : 'PARENT';
    const memberDelegate = delegate(p, 'coParentMember');
    const existingMember = await memberDelegate.findFirst({
      where: { spaceId: invite.spaceId, userId: user.id },
    });
    if (!existingMember) {
      await memberDelegate.create({
        data: { spaceId: invite.spaceId, userId: user.id, role },
      });
    }

    await inviteDelegate.update({ where: { id: invite.id }, data: { status: 'ACCEPTED' } });
    await audit(p, invite.spaceId, user.id, 'INVITE_ACCEPTED', 'CoParentInvite', invite.id,
      `Uživatel přijal pozvánku a připojil se do prostoru s rolí ${role}.`);
    void notifyCoParentOthers(invite.spaceId, user.id, coparentInviteAcceptedPush());

    return { success: true, spaceId: invite.spaceId, role, alreadyMember: !!existingMember };
  }

  public static async getMembers(spaceId: string, userId: string) {
    const p = requireDb();
    await CoParentService.assertMember(spaceId, userId);
    const memberDelegate = delegate(p, 'coParentMember');
    const members = await memberDelegate.findMany({
      where: { spaceId },
      include: { user: { select: PUBLIC_USER_SELECT } },
      orderBy: { createdAt: 'asc' },
    });
    return stripSensitive(members);
  }

  /** Apply AI Extracted Judgment Setup — jen pro člena prostoru. */
  public static async applyJudgmentSetup(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    await CoParentService.assertMember(spaceId, userId);

    const nameParts = (data.childName || 'Dítě Novák').trim().split(' ');
    const firstName = nameParts[0] || 'Dítě';
    const lastName = nameParts.slice(1).join(' ') || '';

    const childDelegate = delegate(p, 'coParentChild');
    const child = await childDelegate.create({
      data: {
        spaceId,
        firstName,
        lastName,
        birthDate: data.childBirthDate || null,
        notes: [
          custodyLabel(data.custodyType) ? `Režim péče: ${custodyLabel(data.custodyType)}` : null,
          scheduleLabel(data.scheduleType) ? `Rozvrh: ${scheduleLabel(data.scheduleType)}` : null,
          data.evenWeek?.summary ? `Sudý týden: ${data.evenWeek.summary}` : null,
          data.oddWeek?.summary ? `Lichý týden: ${data.oddWeek.summary}` : null,
          data.court ? `Soud: ${data.court}` : null,
          data.caseNumber ? `Spisová značka: ${data.caseNumber}` : null,
          `Prázdniny: ${data.holidaysRule || 'není určeno'}`,
        ].filter(Boolean).join('. '),
      },
    });

    const handoverDelegate = delegate(p, 'coParentHandover');
    const inviteDelegate = getDelegate(p, 'coParentInvite');
    const pendingInvites = inviteDelegate?.findMany
      ? (await inviteDelegate.findMany({
          where: { spaceId, status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
        })).filter((inv: any) => new Date(inv.expiresAt) > new Date())
          .map((inv: any) => ({
            // Kód vidí jen ověřený člen prostoru (assertMember výše) —
            // Jiří ho v UI nikde neviděl, takže pozvánku nemohl předat.
            id: inv.id, email: inv.email, role: inv.role, code: inv.code,
            invitedBy: inv.invitedBy, expiresAt: inv.expiresAt, createdAt: inv.createdAt,
          }))
      : [];

    const now = new Date();
    const handover = await handoverDelegate.create({
      data: {
        spaceId,
        scheduledAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
        location: data.handoverLocation || 'Předávací místo / Bydliště',
        status: 'SCHEDULED',
        notes: [
          data.handoverStartTime || data.handoverTime
            ? `Čas předání dle rozsudku: od ${data.handoverStartTime || data.handoverTime}${data.handoverEndTime ? ` do ${data.handoverEndTime}` : ''}`
            : 'Předání dle rozsudku',
          data.informationDuty ? `Informační povinnost: ${data.informationDuty}` : null,
        ].filter(Boolean).join('. '),
      },
    });

    const expenseDelegate = delegate(p, 'coParentExpense');
    if (data.alimonyAmount && data.alimonyAmount > 0) {
      await expenseDelegate.create({
        data: {
          spaceId,
          title: `Měsíční výživné na ${firstName} (${data.alimonyDueDate}. den v měsíci)`,
          amount: Number(data.alimonyAmount),
          currency: 'CZK',
          category: 'ALIMONY',
          status: 'APPROVED',
          createdBy: userId,
        },
      });
    }

    if (data.alimonyDebtAmount && data.alimonyDebtAmount > 0) {
      await expenseDelegate.create({
        data: {
          spaceId,
          title: `Dlužné výživné na ${firstName}${data.alimonyDebtPeriod ? ` za ${data.alimonyDebtPeriod}` : ''}${data.alimonyDebtDueDate ? ` (${data.alimonyDebtDueDate})` : ''}`,
          amount: Number(data.alimonyDebtAmount),
          currency: 'CZK',
          category: 'ALIMONY',
          status: 'PENDING',
          createdBy: userId,
        },
      });
    }

    const contentStr = buildAgreementContent(data);

    const agreementDelegate = delegate(p, 'coParentAgreement');
    await agreementDelegate.create({
      data: {
        spaceId,
        title: `Soudní rozsudek / Dohoda o péči - ${firstName} ${lastName}`,
        content: contentStr,
        status: 'ACCEPTED',
      },
    });

    const eventDelegate = delegate(p, 'coParentEvent');
    for (const event of generateCareEvents(data, now, 60)) {
      await eventDelegate.create({
        data: {
          spaceId,
          title: event.title,
          description: event.description,
          startDate: event.startDate,
          endDate: event.endDate,
          category: event.category,
        },
      });
    }

    await audit(p, spaceId, userId, 'JUDGMENT_IMPORTED', 'CoParentChild', child?.id || null,
      `Importován rozsudek / dohoda pro dítě ${firstName} ${lastName} (AI Extractor).`);

    return stripSensitive({ success: true, child, handover });
  }
}
