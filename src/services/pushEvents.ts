import { prisma, isPrismaAvailable } from '../db/prisma';
import { sendPushToUser, type PushPayload } from './pushNotificationService';
import { sendEmailToUser, type EmailNotifySender } from './emailNotifications';

// Napojení notifikací (systémové Web Push i e-mail) na skutečné události:
// termíny a lhůty spisu, CoParent a odpověď Sofie. Kategorie a vypnutí
// řeší sendPushToUser podle nastavení uživatele; tady se jen skládá
// pravdivý text a vybírají příjemci. Do notifikace nikdy nejde obsah
// zpráv, detail žádosti ani text dotazu/odpovědi — jen že událost nastala.
// Selhání push nikdy nesmí shodit akci, která událost vyvolala.

export type PushSender = (userId: string, payload: PushPayload) => Promise<{ sent: number; removed: number; skipped?: string }>;

const COPARENT_URL = '/coparent-hub';
const CASE_URL = '/muj-pripad';

export function coparentMessagePush(): PushPayload {
  return { title: 'Nová zpráva v CoParent', body: 'Spolurodič vám napsal zprávu. Otevřete CoParent Hub.', url: COPARENT_URL, category: 'coparent', tag: 'coparent-message' };
}
export function coparentRequestPush(): PushPayload {
  return { title: 'Nová žádost v CoParent', body: 'Spolurodič vytvořil žádost, která čeká na vaše rozhodnutí.', url: COPARENT_URL, category: 'coparent', tag: 'coparent-request' };
}
export function coparentRequestDecisionPush(status: string): PushPayload {
  const approved = status === 'APPROVED';
  return { title: approved ? 'Žádost schválena' : 'Žádost zamítnuta', body: `Vaše žádost v CoParent byla ${approved ? 'schválena' : 'zamítnuta'}.`, url: COPARENT_URL, category: 'coparent', tag: 'coparent-request-decision' };
}
export function coparentExpensePush(): PushPayload {
  return { title: 'Nový výdaj v CoParent', body: 'Spolurodič přidal výdaj, který čeká na vaše schválení.', url: COPARENT_URL, category: 'coparent', tag: 'coparent-expense' };
}
export function coparentExpenseDecisionPush(status: string): PushPayload {
  const approved = status === 'APPROVED';
  return { title: approved ? 'Výdaj schválen' : 'Výdaj zamítnut', body: `Váš výdaj v CoParent byl ${approved ? 'schválen' : 'zamítnut'}.`, url: COPARENT_URL, category: 'coparent', tag: 'coparent-expense-decision' };
}
export function coparentAgreementPush(): PushPayload {
  return { title: 'Nová dohoda v CoParent', body: 'Spolurodič navrhl novou dohodu. Otevřete CoParent Hub.', url: COPARENT_URL, category: 'coparent', tag: 'coparent-agreement' };
}
export function coparentContentPush(what: string): PushPayload {
  return { title: 'Nový sdílený obsah v CoParent', body: `Spolurodič přidal ${what}. Otevřete CoParent Hub.`, url: COPARENT_URL, category: 'coparent', tag: 'coparent-content' };
}
export function coparentInviteAcceptedPush(): PushPayload {
  return { title: 'Spolurodič se připojil', body: 'Pozvaný člen přijal pozvánku do vašeho CoParent prostoru.', url: COPARENT_URL, category: 'coparent', tag: 'coparent-invite-accepted' };
}
export function sofieAnswerPush(route?: string | null): PushPayload {
  // Odpověď přihlášenému tazateli přistane v soukromých zprávách;
  // push na ně rovnou odkazuje, obsah odpovědi v notifikaci není.
  const url = route && route.startsWith('/') && !route.startsWith('//') ? route : '/portal/zpravy';
  return { title: 'Sofie odpověděla', body: 'Odpověď na váš dotaz máte v soukromých zprávách portálu. Nejde o právní poradenství.', url, category: 'sofie', tag: 'sofie-answer' };
}

export function privateMessagePush(): PushPayload {
  // Bez jména odesílatele, předmětu i obsahu: jen že zpráva přišla.
  return { title: 'Nová soukromá zpráva', body: 'Máte novou soukromou zprávu na portálu Táta má právo.', url: '/portal/zpravy', category: 'privateMessages', tag: 'private-message' };
}

function formatWhen(d: Date): string {
  return d.toLocaleString('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function deadlineReminderPush(title: string, dueDate: Date): PushPayload {
  return {
    title: 'Blíží se lhůta',
    body: `${String(title || 'Lhůta').slice(0, 80)} — do ${formatWhen(dueDate)}.`,
    url: CASE_URL, category: 'caseReminders', tag: 'case-deadline',
  };
}
export function eventReminderPush(title: string, eventDate: Date): PushPayload {
  return {
    title: 'Blíží se termín',
    body: `${String(title || 'Termín').slice(0, 80)} — ${formatWhen(eventDate)}.`,
    url: CASE_URL, category: 'caseReminders', tag: 'case-event',
  };
}

/**
 * Bezpečné odeslání jednomu uživateli oběma kanály: systémová (Web Push)
 * i e-mailová notifikace, každá podle nastavení kategorie v profilu.
 * Nikdy nevyhodí výjimku a selhání jednoho kanálu neshodí druhý.
 */
export async function notifyUser(
  userId: string | null | undefined,
  payload: PushPayload,
  send: PushSender = sendPushToUser,
  sendEmail: EmailNotifySender = sendEmailToUser,
) {
  if (!userId) return { sent: 0, removed: 0, emailSent: 0, skipped: 'no-user' };
  const [push, email] = await Promise.all([
    send(userId, payload).catch(() => ({ sent: 0, removed: 0, skipped: 'send-failed' })),
    sendEmail(userId, payload).catch(() => ({ sent: 0, skipped: 'send-failed' })),
  ]);
  return {
    sent: push.sent, removed: push.removed, emailSent: email.sent,
    skipped: push.sent > 0 || email.sent > 0 ? undefined : (push.skipped || email.skipped),
    emailSkipped: email.skipped,
  };
}

/** Zpětná kompatibilita názvu; posílá push i e-mail jako notifyUser. */
export const notifyPush = notifyUser;

/** Příjemci CoParent události: vlastník + členové prostoru kromě aktéra. */
export function coparentRecipients(space: { ownerId?: string; members?: Array<{ userId: string }> } | null, actorId: string): string[] {
  if (!space) return [];
  const ids = new Set<string>();
  if (space.ownerId) ids.add(space.ownerId);
  for (const m of space.members || []) if (m?.userId) ids.add(m.userId);
  ids.delete(actorId);
  return [...ids];
}

export async function notifyCoParentOthers(
  spaceId: string,
  actorId: string,
  payload: PushPayload,
  deps: { client?: any; send?: PushSender; sendEmail?: EmailNotifySender } = {},
) {
  try {
    const client = deps.client ?? (isPrismaAvailable() ? (prisma as any) : null);
    if (!client) return { recipients: 0, sent: 0, emailSent: 0 };
    const space = await client.coParentSpace.findUnique({
      where: { id: spaceId },
      select: { ownerId: true, members: { select: { userId: true } } },
    });
    const recipients = coparentRecipients(space, actorId);
    let sent = 0, emailSent = 0;
    for (const userId of recipients) {
      const r = await notifyPush(userId, payload, deps.send, deps.sendEmail);
      sent += r.sent; emailSent += r.emailSent;
    }
    return { recipients: recipients.length, sent, emailSent };
  } catch {
    return { recipients: 0, sent: 0, emailSent: 0 };
  }
}

// Připomínky termínů a lhůt: jednou, v okně 24 h před termínem.
// pushRemindedAt se nastaví jen po skutečném odeslání aspoň jedním
// kanálem (push nebo e-mail), takže vypnutá
// kategorie/chybějící odběr připomínku nezahodí — zkusí se znovu
// v dalším běhu, dokud termín nepřejde.
export const REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000;

export function reminderWindow(now: Date) {
  return { gt: now, lte: new Date(now.getTime() + REMINDER_WINDOW_MS) };
}

export async function runReminderSweep(
  now = new Date(),
  deps: { client?: any; send?: PushSender; sendEmail?: EmailNotifySender } = {},
): Promise<{ deadlines: number; events: number; sent: number; emailSent: number }> {
  const client = deps.client ?? (isPrismaAvailable() ? (prisma as any) : null);
  if (!client) return { deadlines: 0, events: 0, sent: 0, emailSent: 0 };
  const window = reminderWindow(now);
  let sent = 0, emailSent = 0;

  const deadlines = await client.caseDeadline.findMany({
    where: { isCompleted: false, pushRemindedAt: null, dueDate: window },
    include: { case: { select: { ownerId: true } } },
    take: 200,
  }).catch(() => []);
  for (const d of deadlines) {
    const r = await notifyPush(d.case?.ownerId, { ...deadlineReminderPush(d.title, new Date(d.dueDate)), tag: `case-deadline-${d.id}` }, deps.send, deps.sendEmail);
    if (r.sent > 0 || r.emailSent > 0) {
      sent += r.sent; emailSent += r.emailSent;
      await client.caseDeadline.update({ where: { id: d.id }, data: { pushRemindedAt: now } }).catch(() => {});
    }
  }

  const events = await client.caseEvent.findMany({
    where: { pushRemindedAt: null, eventDate: window },
    include: { case: { select: { ownerId: true } } },
    take: 200,
  }).catch(() => []);
  for (const e of events) {
    const r = await notifyPush(e.case?.ownerId, { ...eventReminderPush(e.title, new Date(e.eventDate)), tag: `case-event-${e.id}` }, deps.send, deps.sendEmail);
    if (r.sent > 0 || r.emailSent > 0) {
      sent += r.sent; emailSent += r.emailSent;
      await client.caseEvent.update({ where: { id: e.id }, data: { pushRemindedAt: now } }).catch(() => {});
    }
  }

  return { deadlines: deadlines.length, events: events.length, sent, emailSent };
}

let reminderTimer: ReturnType<typeof setInterval> | null = null;
/** Plánovač připomínek v procesu serveru (bez nového cronu na VPS). */
export function startReminderScheduler(intervalMs = 15 * 60 * 1000) {
  if (reminderTimer) return reminderTimer;
  const run = () => { runReminderSweep().catch(() => {}); };
  const first = setTimeout(run, 60 * 1000);
  (first as any).unref?.();
  reminderTimer = setInterval(run, intervalMs);
  (reminderTimer as any).unref?.();
  return reminderTimer;
}
