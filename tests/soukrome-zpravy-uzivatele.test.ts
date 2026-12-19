import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  listUserPrivateMessages, markUserPrivateMessageRead, replySubject,
  replyToUserPrivateMessage, sendUserPrivateMessage,
  userPrivateMessageDto, validateRecipientEmail, validateUserPrivateMessage,
} from '../src/services/userPrivateMessages';
import { privateMessagePush } from '../src/services/pushEvents';
import { NOTIFICATION_CATEGORIES } from '../src/services/notificationCategories';

const now = new Date('2026-12-19T14:47:00Z');

// Validace vstupu.
assert.equal(validateRecipientEmail('  Anna@Example.cz '), 'anna@example.cz');
assert.equal(validateRecipientEmail('neni-email'), null);
assert.equal(validateRecipientEmail('a b@example.cz'), null);
assert.equal(validateUserPrivateMessage(undefined, '  '), null);
assert.equal(validateUserPrivateMessage(undefined, 'x'.repeat(8001)), null);
assert.deepEqual(validateUserPrivateMessage(undefined, ' Ahoj '), { subject: 'Soukromá zpráva', body: 'Ahoj' });
assert.equal(validateUserPrivateMessage('y'.repeat(300), 'Ahoj')?.subject.length, 200);
assert.equal(replySubject('Re: Re: Pozdrav'), 'Re: Pozdrav');

// Falešná DB: dva aktivní uživatelé a zprávy mezi nimi.
const users: Record<string, any> = {
  'user-a': { id: 'user-a', name: 'Anna', email: 'anna@example.cz', status: 'ACTIVE' },
  'user-b': { id: 'user-b', name: 'Bedřich', email: 'bedrich@example.cz', status: 'ACTIVE' },
  'user-c': { id: 'user-c', name: 'Cyril', email: 'cyril@example.cz', status: 'SUSPENDED' },
};
let messages: any[] = [];
let seq = 0;
const client = {
  user: {
    findFirst: async (args: any) => {
      if (args.where.id) {
        const u = users[args.where.id];
        return u && u.status === args.where.status ? { id: u.id, name: u.name } : null;
      }
      const email = args.where.OR[0].email.equals;
      const u = Object.values(users).find((x: any) => x.email === email && x.status === 'ACTIVE');
      return u ? { id: u.id, name: u.name } : null;
    },
  },
  userPrivateMessage: {
    create: async (args: any) => {
      const record = { id: `m${++seq}`, readAt: null, ...args.data };
      messages.push(record);
      return { id: record.id, recipientId: record.recipientId, createdAt: record.createdAt };
    },
    findFirst: async (args: any) => {
      const m = messages.find((x) => x.id === args.where.id);
      if (!m) return null;
      if (args.where.recipientId) return m.recipientId === args.where.recipientId ? m : null;
      const participant = args.where.OR.some((c: any) => c.senderId === m.senderId || c.recipientId === m.recipientId);
      const asked = args.where.OR[0].senderId;
      return participant && (m.senderId === asked || m.recipientId === asked) ? m : null;
    },
    findMany: async (args: any) => {
      const userId = args.where.OR[0].senderId;
      return messages
        .filter((m) => m.senderId === userId || m.recipientId === userId)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(args.skip, args.skip + args.take)
        .map((m) => ({
          ...m,
          sender: { name: users[m.senderId].name },
          recipient: { name: users[m.recipientId].name },
        }));
    },
    count: async (args: any) => {
      if (args.where.recipientId) {
        return messages.filter((m) => m.recipientId === args.where.recipientId && !m.readAt).length;
      }
      const userId = args.where.OR[0].senderId;
      return messages.filter((m) => m.senderId === userId || m.recipientId === userId).length;
    },
    updateMany: async (args: any) => {
      const m = messages.find((x) => x.id === args.where.id && x.recipientId === args.where.recipientId && !x.readAt);
      if (!m) return { count: 0 };
      m.readAt = args.data.readAt;
      return { count: 1 };
    },
  },
};

// Anna pošle Bedřichovi podle přesného e-mailu; Bedřich vidí nepřečtenou,
// Anna vlastní odeslanou jako přečtenou (pro ni není nová).
const sent: any = await sendUserPrivateMessage(
  { senderId: 'user-a', to: 'Bedrich@Example.cz', subject: 'Pozdrav', body: 'Dobrý den.' },
  client, now,
);
assert.equal(sent.userId, 'user-b');
const inboxB = await listUserPrivateMessages('user-b', client, { limit: 50, offset: 0 });
assert.equal(inboxB.items.length, 1);
assert.equal(inboxB.items[0].kind, 'user');
assert.equal(inboxB.items[0].direction, 'incoming');
assert.equal(inboxB.items[0].sender, 'Anna');
assert.equal(inboxB.items[0].unread, true);
assert.equal(inboxB.items[0].canReply, true);
assert.equal(inboxB.unreadCount, 1);
const inboxA = await listUserPrivateMessages('user-a', client, { limit: 50, offset: 0 });
assert.equal(inboxA.items[0].direction, 'outgoing');
assert.equal(inboxA.items[0].sender, 'Vy');
assert.equal(inboxA.items[0].recipient, 'Bedřich');
assert.equal(inboxA.items[0].unread, false);
assert.equal(inboxA.unreadCount, 0);

// Bedřich odpoví přímo ze zprávy, bez znalosti e-mailu Anny.
const reply: any = await replyToUserPrivateMessage(
  { senderId: 'user-b', messageId: sent.id, body: 'Děkuji, zdravím zpět.' },
  client, new Date(now.getTime() + 60_000),
);
assert.equal(reply.userId, 'user-a');
assert.equal(messages[1].subject, 'Re: Pozdrav');
const inboxA2 = await listUserPrivateMessages('user-a', client, { limit: 50, offset: 0 });
assert.equal(inboxA2.items.length, 2);
assert.equal(inboxA2.items[0].sender, 'Bedřich');
assert.equal(inboxA2.unreadCount, 1);

// Cizí uživatel zprávu nevidí, nemůže na ni odpovědět ani ji označit.
const inboxC = await listUserPrivateMessages('user-c', client, { limit: 50, offset: 0 });
assert.equal(inboxC.items.length, 0);
const foreignReply: any = await replyToUserPrivateMessage(
  { senderId: 'user-c', messageId: sent.id, body: 'Cizí odpověď' }, client, now,
);
assert.equal(foreignReply.error, 'MESSAGE_NOT_FOUND');
assert.equal(await markUserPrivateMessageRead('user-c', sent.id, client, now), null);
// Ani odesílatel nemůže označit přečtení za příjemce.
assert.equal(await markUserPrivateMessageRead('user-a', sent.id, client, now), null);
// Příjemce ano, opakovaně idempotentně.
assert.ok(await markUserPrivateMessageRead('user-b', sent.id, client, now));
const later = new Date(now.getTime() + 3600e3);
assert.equal((await markUserPrivateMessageRead('user-b', sent.id, client, later))?.readAt, now);

// Sobě, neexistujícímu, neaktivnímu a neplatnému vstupu zpráva nevznikne.
assert.equal((await sendUserPrivateMessage({ senderId: 'user-a', to: 'anna@example.cz', body: 'Sám sobě' }, client, now) as any).error, 'SELF');
assert.equal((await sendUserPrivateMessage({ senderId: 'user-a', to: 'nikdo@example.cz', body: 'Ahoj' }, client, now) as any).error, 'RECIPIENT_NOT_FOUND');
assert.equal((await sendUserPrivateMessage({ senderId: 'user-a', to: 'cyril@example.cz', body: 'Ahoj' }, client, now) as any).error, 'RECIPIENT_NOT_FOUND');
assert.equal((await sendUserPrivateMessage({ senderId: 'user-c', to: 'anna@example.cz', body: 'Ahoj' }, client, now) as any).error, 'SENDER_NOT_ACTIVE');
assert.equal((await sendUserPrivateMessage({ senderId: 'user-a', to: 'spatny', body: '' }, client, now) as any).error, 'INVALID');
assert.equal(messages.length, 2, 'neplatná odeslání nesmí vytvořit záznam');

// DTO nikdy nenese e-maily účastníků.
const dto = userPrivateMessageDto({
  id: 'm9', senderId: 'user-a', recipientId: 'user-b', subject: 'S', body: 'B',
  readAt: null, createdAt: now, sender: { name: 'Anna' }, recipient: { name: 'Bedřich' },
}, 'user-b');
assert.ok(!JSON.stringify(dto).includes('@example.cz'));

// Push bez jména, předmětu i obsahu; vlastní kategorie notifikací.
const push = privateMessagePush();
assert.equal(push.url, '/portal/zpravy');
assert.equal(push.category, 'privateMessages');
assert.ok(!push.body.includes('Anna'));
assert.ok(NOTIFICATION_CATEGORIES.some((c) => c.key === 'privateMessages' && c.defaultPush));

// Zapojení: routy jen pro přihlášeného, limit podle účtu, sloučená schránka,
// UI formulář + odpověď, schéma a migrace.
const routes = readFileSync('src/routes/sofieChatQueueRoutes.ts', 'utf8');
assert.match(routes, /router\.post\('\/private-messages', requireAuth/);
assert.match(routes, /router\.post\('\/private-messages\/:id\/reply', requireAuth/);
assert.match(routes, /privateMessageSendLimiter/);
assert.match(routes, /max: 60/);
assert.match(routes, /listUserPrivateMessages/);
assert.match(routes, /privateMessagePush\(\)/);
assert.match(routes, /markUserPrivateMessageRead/);
const tab = readFileSync('src/components/private/profile/PrivateMessagesTab.tsx', 'utf8');
assert.match(tab, /Napsat soukromou zprávu/);
assert.match(tab, /E-mail příjemce/);
assert.match(tab, /Odeslat odpověď/);
assert.match(tab, /min-h-11/);
assert.match(tab, /zprávy mezi uživateli zůstávají/);
const schema = readFileSync('prisma/schema.prisma', 'utf8');
assert.match(schema, /model UserPrivateMessage/);
assert.match(schema, /PrivateMessageSender/);
const mig = readFileSync('prisma/migrations/20261219_soukrome_zpravy_uzivatele/migration.sql', 'utf8');
assert.match(mig, /CREATE TABLE IF NOT EXISTS "UserPrivateMessage"/);
assert.match(mig, /ON DELETE CASCADE/);
const changelog = readFileSync('src/config/changelog.ts', 'utf8');
assert.match(changelog, /vzájemné zprávy mezi přihlášenými uživateli/);
assert.match(changelog, /11 kategorií/);

console.log('soukrome-zpravy-uzivatele PASS');
