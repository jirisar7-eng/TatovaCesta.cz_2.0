import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import {
  directMessageRecipientWhere,
  normalizePrivateMessagesPage,
  type PrivateMessagesPageOptions,
} from './sofieChatQueue';

// Soukromé zprávy mezi přihlášenými uživateli. Příjemce se zadává přesným
// e-mailem účtu (nebo propojeného Google/Microsoft účtu), takže portál
// nezveřejňuje seznam uživatelů ani jejich e-maily. Odpověď na přijatou
// zprávu e-mail nepotřebuje: server druhého účastníka odvodí ze záznamu.
// Obsah vidí jen odesílatel a příjemce; push ani audit obsah nenesou.

export const USER_PRIVATE_MESSAGE_MAX_SUBJECT = 200;
export const USER_PRIVATE_MESSAGE_MAX_BODY = 8000;

const db = () => (isPrismaAvailable() ? (getPrismaClient() as any) : null);

export function validateUserPrivateMessage(rawSubject: unknown, rawBody: unknown) {
  if (typeof rawBody !== 'string') return null;
  const body = rawBody.trim();
  if (body.length < 1 || body.length > USER_PRIVATE_MESSAGE_MAX_BODY) return null;
  const subject = typeof rawSubject === 'string' && rawSubject.trim()
    ? rawSubject.trim().slice(0, USER_PRIVATE_MESSAGE_MAX_SUBJECT)
    : 'Soukromá zpráva';
  return { subject, body };
}

export function validateRecipientEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (email.length < 3 || email.length > 254 || /\s/.test(email)) return null;
  // Záměrně jednoduchá kontrola tvaru; existenci účtu ověří dotaz do DB.
  if (!/^[^@]+@[^@]+\.[^@]+$/.test(email)) return null;
  return email;
}

export function userPrivateMessagesWhere(userId: string) {
  return { OR: [{ senderId: userId }, { recipientId: userId }] };
}

export function userPrivateMessageDto(record: any, currentUserId: string) {
  const outgoing = record.senderId === currentUserId;
  const senderName = record.sender?.name || 'Uživatel portálu';
  const recipientName = record.recipient?.name || 'Uživatel portálu';
  return {
    id: record.id,
    sender: outgoing ? 'Vy' : senderName,
    recipient: recipientName,
    kind: 'user' as const,
    direction: outgoing ? 'outgoing' as const : 'incoming' as const,
    canReply: true,
    subject: record.subject,
    question: '',
    body: record.body,
    route: '/portal/zpravy',
    answeredAt: record.createdAt,
    createdAt: record.createdAt,
    expiresAt: null,
    readAt: outgoing ? record.readAt ?? null : record.readAt ?? null,
    // Odeslaná zpráva není pro odesílatele nepřečtená, i když ji
    // příjemce ještě neotevřel.
    unread: !outgoing && !record.readAt,
  };
}

async function activeUser(prisma: any, id: string) {
  if (!id) return null;
  return prisma.user.findFirst({
    where: { id, status: 'ACTIVE' },
    select: { id: true, name: true },
  });
}

async function createMessage(
  prisma: any,
  senderId: string,
  recipientId: string,
  message: { subject: string; body: string },
  now: Date,
) {
  const record = await prisma.userPrivateMessage.create({
    data: {
      senderId,
      recipientId,
      subject: message.subject,
      body: message.body,
      createdAt: now,
    },
    select: { id: true, recipientId: true, createdAt: true },
  });
  return { id: record.id, userId: record.recipientId, createdAt: record.createdAt };
}

export async function sendUserPrivateMessage(
  input: { senderId: string; to: unknown; subject?: unknown; body: unknown },
  client?: any,
  now = new Date(),
) {
  const prisma = client === undefined ? db() : client;
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  const email = validateRecipientEmail(input?.to);
  const message = validateUserPrivateMessage(input?.subject, input?.body);
  if (!input?.senderId || !email || !message) return { error: 'INVALID' as const };

  const sender = await activeUser(prisma, input.senderId);
  if (!sender) return { error: 'SENDER_NOT_ACTIVE' as const };
  const recipient = await prisma.user.findFirst({
    where: directMessageRecipientWhere(email),
    select: { id: true, name: true },
  });
  if (!recipient) return { error: 'RECIPIENT_NOT_FOUND' as const };
  if (recipient.id === sender.id) return { error: 'SELF' as const };
  return createMessage(prisma, sender.id, recipient.id, message, now);
}

export function replySubject(originalSubject: unknown): string {
  const base = typeof originalSubject === 'string' && originalSubject.trim()
    ? originalSubject.trim().replace(/^(Re:\s*)+/i, '')
    : 'Soukromá zpráva';
  return `Re: ${base}`.slice(0, USER_PRIVATE_MESSAGE_MAX_SUBJECT);
}

export async function replyToUserPrivateMessage(
  input: { senderId: string; messageId: string; subject?: unknown; body: unknown },
  client?: any,
  now = new Date(),
) {
  const prisma = client === undefined ? db() : client;
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  if (!input?.senderId || !input?.messageId) return { error: 'INVALID' as const };

  const original = await prisma.userPrivateMessage.findFirst({
    where: {
      id: input.messageId,
      OR: [{ senderId: input.senderId }, { recipientId: input.senderId }],
    },
    select: { id: true, senderId: true, recipientId: true, subject: true },
  });
  if (!original) return { error: 'MESSAGE_NOT_FOUND' as const };

  const message = validateUserPrivateMessage(
    typeof input.subject === 'string' && input.subject.trim()
      ? input.subject
      : replySubject(original.subject),
    input.body,
  );
  if (!message) return { error: 'INVALID' as const };

  const sender = await activeUser(prisma, input.senderId);
  if (!sender) return { error: 'SENDER_NOT_ACTIVE' as const };
  const recipientId = original.senderId === input.senderId
    ? original.recipientId
    : original.senderId;
  const recipient = await activeUser(prisma, recipientId);
  if (!recipient) return { error: 'RECIPIENT_NOT_FOUND' as const };
  if (recipient.id === sender.id) return { error: 'SELF' as const };
  return createMessage(prisma, sender.id, recipient.id, message, now);
}

export async function listUserPrivateMessages(
  userId: string,
  client?: any,
  options: PrivateMessagesPageOptions = {},
) {
  const prisma = client === undefined ? db() : client;
  if (!prisma || !userId) throw new Error('DATABASE_UNAVAILABLE');
  const { limit, offset } = normalizePrivateMessagesPage(options);
  const where = userPrivateMessagesWhere(userId);
  const records = await prisma.userPrivateMessage.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: offset,
    take: limit,
    select: {
      id: true, senderId: true, recipientId: true, subject: true, body: true,
      readAt: true, createdAt: true,
      sender: { select: { name: true } },
      recipient: { select: { name: true } },
    },
  });
  const items = records.map((record: any) => userPrivateMessageDto(record, userId));
  const count = prisma.userPrivateMessage.count?.bind(prisma.userPrivateMessage);
  const [totalCount, unreadCount] = count
    ? await Promise.all([
        count({ where }),
        count({ where: { recipientId: userId, readAt: null } }),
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

export async function markUserPrivateMessageRead(
  userId: string,
  id: string,
  client?: any,
  now = new Date(),
) {
  const prisma = client === undefined ? db() : client;
  if (!prisma) throw new Error('DATABASE_UNAVAILABLE');
  if (!userId || !id) return null;
  // Přečtení smí označit jen příjemce; odesílatel ani cizí uživatel ne.
  const where = { id, recipientId: userId };
  const result = await prisma.userPrivateMessage.updateMany({
    where: { ...where, readAt: null },
    data: { readAt: now },
  });
  if (result.count > 0) return { id, readAt: now };
  const existing = await prisma.userPrivateMessage.findFirst({
    where,
    select: { id: true, readAt: true },
  });
  return existing?.readAt ? { id, readAt: existing.readAt } : null;
}
