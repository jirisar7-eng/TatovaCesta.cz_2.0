import { User } from '../types';
import crypto from 'crypto';
import {
  notifyCoParentOthers, notifyPush, coparentMessagePush, coparentRequestPush,
  coparentRequestDecisionPush, coparentExpensePush, coparentExpenseDecisionPush,
  coparentAgreementPush, coparentInviteAcceptedPush,
} from './pushEvents';
import { buildCoParentInviteEmail, sendPortalEmail } from './emailService';
import { stripSensitive, stableStringify, sha256Hex } from './coparent/sanitize';
import {
  CoParentError, getDelegate, requireDb, delegate, audit, EMAIL_RE,
  normalizeEmail, accountEmails, sortSpacesForUser,
} from './coparent/dbHelpers';
import { isParentRole } from './coparent/roles';
import { projectChildName } from './coparent/childName';
import { applyJudgmentSetupToSpace } from './coparent/judgmentSetup';
import { moneyDecimal } from './money';
import {
  expenseContentKey, expenseDedupeKey, expenseDuplicateCutoff,
  isUniqueViolation, normalizeDedupeText,
} from './coparent/dedupe';

export { stripSensitive, stableStringify, sha256Hex, CoParentError, normalizeEmail, accountEmails, sortSpacesForUser };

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

  /** Členství včetně role; vlastník má vždy plná rodičovská práva. */
  public static async assertMemberRole(spaceId: string, userId: string) {
    const space = await CoParentService.assertMember(spaceId, userId);
    if (space.ownerId === userId) return { space, role: 'PARENT', isOwner: true };
    const member = await delegate(requireDb(), 'coParentMember')
      .findFirst({ where: { spaceId, userId } });
    return { space, role: String(member?.role || ''), isOwner: false };
  }

  /**
   * Jen rodič (Rodič/Otec/Matka, vč. vlastníka). Mediátor a advokát mají
   * čtení + komunikaci; správa členů/pozvánek, děti, dohody, rozhodování
   * a nastavení prostoru jim backend odmítne (403), ne jen skryje v UI.
   */
  public static async assertParent(spaceId: string, userId: string) {
    const { space, role } = await CoParentService.assertMemberRole(spaceId, userId);
    if (!isParentRole(role)) {
      throw new CoParentError(
        'Tuto akci může provést jen rodič. Mediátor a advokát mají v prostoru jen čtení a komunikaci.',
        403,
      );
    }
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
      children: (space.children || []).map((c: any) => projectChildName({ id: c.id, firstName: c.firstName, lastName: c.lastName })),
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
    const { role: viewerRole } = await CoParentService.assertMemberRole(spaceId, userId);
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

    // Čekající pozvánky včetně kódu vidí jen rodič, ne mediátor/advokát.
    const inviteDelegate = getDelegate(p, 'coParentInvite');
    const pendingInvites = isParentRole(viewerRole) && inviteDelegate?.findMany
      ? (await inviteDelegate.findMany({
          where: { spaceId, status: 'PENDING' },
          orderBy: { createdAt: 'desc' },
        })).filter((inv: any) => new Date(inv.expiresAt) > new Date())
          .map((inv: any) => ({
            // Kód vidí jen ověřený člen prostoru (assertMember výše) —
            // Jiří ho v UI nikde neviděl, takže pozvánku nemohl předat.
            id: inv.id, email: inv.email, role: inv.role,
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
      children: (space.children || []).map((c: any) => projectChildName(c)),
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
    await CoParentService.assertParent(spaceId, user.id);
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
    await CoParentService.assertParent(request.spaceId, userId);
    if (request.status !== 'PENDING') {
      throw new CoParentError('O této žádosti už bylo rozhodnuto.', 409);
    }
    if (request.requesterId === userId) {
      throw new CoParentError('Vlastní žádost nemůžete schválit ani zamítnout; rozhoduje druhý člen prostoru.', 403);
    }
    const claim = await requestDelegate.updateMany({ where: { id: requestId, status: 'PENDING' }, data: { status } });
    if (claim.count !== 1) throw new CoParentError('O této žádosti už bylo rozhodnuto.', 409);
    const updated = { ...request, status };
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
    await CoParentService.assertParent(spaceId, userId);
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
    // Historické detaily mohly obsahovat kód pozvánky, e-mail i částku:
    // v exportu maskujeme vše, původní záznam v DB se nemění.
    const maskInviteCodes = (text: string) => String(text || '')
      .replace(/CP-[A-Z0-9]{4,}/g, 'CP-•••')
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '•••@•••')
      .replace(/\b\d[\d\s]*([.,]\d+)?\s*(Kč|CZK|€|EUR)\b/g, '•••');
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
    await CoParentService.assertParent(spaceId, userId);
    const title = String(data.title).trim().slice(0, 300);
    const contentKey = expenseContentKey(spaceId, userId, title, amount, currency);
    let txFn: any = null; try { txFn = p.$transaction; } catch { txFn = null; }
    if (typeof txFn !== 'function') {
      // Bez transakce nelze klouzavé okno vynutit atomicky; fail-closed
      // je lepší než souběžná duplicita přes hranici pevného bucketu.
      throw new CoParentError('Databáze není dostupná.', 503);
    }
    const run = async (tx: any) => {
      if (typeof tx.$executeRaw !== 'function' || typeof tx.$queryRaw !== 'function') {
        throw new CoParentError('Databáze není dostupná.', 503);
      }
      // Stejný obsah výdaje se serializuje napříč instancemi aplikace.
      // Druhý pokus počká na commit prvního a teprve potom vyhodnotí
      // klouzavé okno podle skutečného createdAt, takže hranice
      // dvouminutového bucketu už duplicitu nepropustí.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${contentKey}, 0))`;
      const clockRows = await tx.$queryRaw`SELECT clock_timestamp() AS now`;
      const now = new Date(clockRows?.[0]?.now);
      if (!Number.isFinite(now.getTime())) {
        throw new CoParentError('Databáze není dostupná.', 503);
      }
      const expenseDelegate = delegate(tx, 'coParentExpense');
      const recent = await expenseDelegate.findMany({
        where: {
          spaceId, createdBy: userId, currency, status: 'PENDING',
          createdAt: { gt: expenseDuplicateCutoff(now) },
        },
        select: { title: true, amount: true, createdAt: true },
      });
      const duplicate = (recent || []).some((row: any) =>
        normalizeDedupeText(row.title) === normalizeDedupeText(title)
        && Number(row.amount).toFixed(2) === amount.toFixed(2));
      if (duplicate) {
        throw new CoParentError('Stejný výdaj už byl právě zaznamenán.', 409);
      }
      const expense = await expenseDelegate.create({
        data: {
          spaceId,
          createdBy: userId,
          title,
          amount,
          amountDecimal: moneyDecimal(amount),
          currency,
          category: String(data.category || 'GENERAL').slice(0, 50),
          receiptUrl: data.receiptUrl ? String(data.receiptUrl).slice(0, 2000) : null,
          status: 'PENDING',
          dedupeKey: expenseDedupeKey(spaceId, userId, title, amount, currency, now),
          createdAt: now,
        },
      });
      await audit(tx, spaceId, userId, 'EXPENSE_CREATED', 'CoParentExpense', expense.id,
        `Přidán nový výdaj: ${expense.title} (${expense.amount} ${expense.currency}).`);
      return expense;
    };
    let expense;
    try {
      expense = await txFn.call(p, run, { maxWait: 10000, timeout: 10000 });
    } catch (e: any) {
      if (isUniqueViolation(e)) {
        throw new CoParentError('Stejný výdaj už byl právě zaznamenán.', 409);
      }
      throw e;
    }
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
    await CoParentService.assertParent(expense.spaceId, userId);
    if (expense.status !== 'PENDING') {
      throw new CoParentError('O tomto výdaji už bylo rozhodnuto.', 409);
    }
    if (expense.createdBy === userId) {
      throw new CoParentError('Vlastní výdaj nemůžete schválit ani zamítnout; rozhoduje druhý člen prostoru.', 403);
    }
    // Rozhodnutý výdaj klíč uvolní: stejný výdaj lze po zamítnutí
    // zadat znovu i ve stejném dvouminutovém okně.
    const claim = await expenseDelegate.updateMany({ where: { id: expenseId, status: 'PENDING' }, data: { status, dedupeKey: null } });
    if (claim.count !== 1) throw new CoParentError('O tomto výdaji už bylo rozhodnuto.', 409);
    const updated = { ...expense, status, dedupeKey: null };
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
    await CoParentService.assertParent(spaceId, userId);
    const agreementDelegate = delegate(p, 'coParentAgreement');
    let agreement;
    try {
      agreement = await agreementDelegate.create({
        data: {
          spaceId,
          title: String(data.title).trim().slice(0, 300),
          content: String(data.content).trim(),
          status: 'PROPOSED',
          version: 1,
          contentHash: sha256Hex(String(data.content).trim()),
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new CoParentError(
          'Dohoda se stejným názvem už v prostoru existuje; použijte revizi stávající dohody.', 409);
      }
      throw e;
    }
    await audit(p, spaceId, userId, 'AGREEMENT_CREATED', 'CoParentAgreement', agreement.id,
      `Navržena nová dohoda: ${agreement.title}.`);
    void notifyCoParentOthers(spaceId, userId, coparentAgreementPush());
    return stripSensitive(agreement);
  }

  /**
   * Revize dohody: přijaté ani navržené znění se nikdy nepřepisuje.
   * Vznikne nový řádek PROPOSED s version+1 a supersedesId na původní;
   * původní řádek (vč. ACCEPTED) zůstává beze změny jako důkaz znění.
   */
  public static async reviseAgreement(agreementId: string, userId: string, data: any) {
    const p = requireDb();
    if (!data?.content?.trim() || data.content.length > 20000) {
      throw new CoParentError('Revize dohody musí mít obsah (max. 20000 znaků).', 400);
    }
    const agreementDelegate = delegate(p, 'coParentAgreement');
    const original = await agreementDelegate.findUnique({ where: { id: agreementId } });
    if (!original?.spaceId) throw new CoParentError('Dohoda nenalezena.', 404);
    await CoParentService.assertParent(original.spaceId, userId);
    const content = String(data.content).trim();
    let revision;
    try {
      revision = await agreementDelegate.create({
      data: {
        spaceId: original.spaceId,
        title: String(data.title || original.title).trim().slice(0, 300),
        content,
        status: 'PROPOSED',
        version: Number(original.version || 1) + 1,
        contentHash: sha256Hex(content),
        supersedesId: original.id,
      },
      });
    } catch (e) {
      if (isUniqueViolation(e)) {
        throw new CoParentError('Revize této dohody už existuje; revidujte nejnovější verzi.', 409);
      }
      throw e;
    }
    await audit(p, original.spaceId, userId, 'AGREEMENT_REVISED', 'CoParentAgreement', revision.id,
      `Navržena revize dohody verze ${revision.version}; původní znění zachováno.`);
    return stripSensitive(revision);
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
    await CoParentService.assertParent(spaceId, userId);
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

    // 10 bajtů = 80 bitů entropie (dřív 6 bajtů / 48 bitů).
    const code = `CP-${crypto.randomBytes(10).toString('hex').toUpperCase()}`;
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const invite = await inviteDelegate.create({
      data: {
        spaceId,
        invitedBy: userId,
        email: normalizedEmail,
        role,
        codeHash: crypto.createHash('sha256').update(code).digest('hex'),
        status: 'PENDING',
        expiresAt,
      },
    });
    // E-mail s kódem pozvanému. Jakékoli selhání (chybějící SMTP, chyba
    // odeslání) jen pravdivě ohlásíme v emailSent/emailSkipped — pozvánka
    // platí dál a kód se zvoucímu ukáže jednorázově v odpovědi.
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
    const { codeHash: _codeHash, ...invitePublic } = invite;
    return stripSensitive({
      ...invitePublic,
      code, // jednorázové zobrazení; v DB je jen hash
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
    const codeHash = crypto.createHash('sha256').update(normalizedCode).digest('hex');
    const invite = await inviteDelegate.findUnique({ where: { codeHash } });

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
    // Atomický claim PENDING -> ACCEPTED v transakci s vytvořením člena:
    // souběžné přijetí/zneplatnění nemůže pozvánku použít dvakrát ani
    // přepsat REVOKED na ACCEPTED. Bez $transaction (testovací fake)
    // podmíněný updateMany claim platí stejně.
    const run = async (tx: any) => {
      const claim = await delegate(tx, 'coParentInvite').updateMany({
        where: { id: invite.id, status: 'PENDING', expiresAt: { gt: new Date() } }, data: { status: 'ACCEPTED' },
      });
      if (!claim || claim.count !== 1) {
        throw new CoParentError('Tato pozvánka již byla využita, zneplatněna nebo vypršela.', 409);
      }
      const memberDelegate = delegate(tx, 'coParentMember');
      const existing = await memberDelegate.findFirst({
        where: { spaceId: invite.spaceId, userId: user.id },
      });
      if (!existing) {
        await memberDelegate.create({ data: { spaceId: invite.spaceId, userId: user.id, role } });
      }
      await audit(tx, invite.spaceId, user.id, 'INVITE_ACCEPTED', 'CoParentInvite', invite.id);
      return !!existing;
    };
    let txFn: any = null; try { txFn = p.$transaction; } catch { txFn = null; }
    const existingMember = typeof txFn === 'function' ? await txFn.call(p, run) : await run(p);
    void notifyCoParentOthers(invite.spaceId, user.id, coparentInviteAcceptedPush());

    return { success: true, spaceId: invite.spaceId, role, alreadyMember: existingMember };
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

  /** Import nového rozsudku/dohody: přepis aktuálních údajů, historie zůstává. */
  public static async applyJudgmentSetup(spaceId: string, userId: string, data: any) {
    const p = requireDb();
    await CoParentService.assertParent(spaceId, userId);
    const run = async (tx: any) => {
      const r = await applyJudgmentSetupToSpace(tx, spaceId, userId, data);
      await audit(tx, spaceId, userId, 'JUDGMENT_IMPORTED', 'CoParentChild', r.child?.id || null);
      return r;
    };
    let txFn: any = null; try { txFn = p.$transaction; } catch { txFn = null; }
    const result = typeof txFn === 'function' ? await txFn.call(p, run) : await run(p);
    return stripSensitive({ success: true, child: result.child, handover: result.handover });
  }

}
