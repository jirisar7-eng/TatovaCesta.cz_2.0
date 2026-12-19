import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  directMessageRecipientWhere, isDirectPrivateMessage, privateMessageFromQuestion,
  sendDirectPrivateMessage, validateDirectMessage, DIRECT_MESSAGE_ROUTE,
} from '../src/services/sofieChatQueue';

const now = new Date('2026-12-19T14:46:00Z');

// Validace: tělo 1–8000 znaků, předmět nepovinný a oříznutý.
assert.equal(validateDirectMessage(undefined, '  '), null);
assert.equal(validateDirectMessage(undefined, 'x'.repeat(8001)), null);
assert.deepEqual(validateDirectMessage(undefined, ' Ahoj '), { subject: 'Zpráva od Sofie', body: 'Ahoj' });
assert.equal(validateDirectMessage('y'.repeat(300), 'Ahoj')?.subject.length, 200);

// Příjemce jen aktivní účet, e-mail účtu i propojený Google/Microsoft.
const where = directMessageRecipientWhere('  Jiri@Example.cz ');
assert.equal(where.status, 'ACTIVE');
assert.equal(where.OR.length, 3);
assert.equal(where.OR[0].email.equals, 'jiri@example.cz');

// Odeslání přes falešného klienta: záznam ANSWERED příjemce, retence
// 7 dní, předmět v question, route soukromých zpráv, žádný poll token ven.
let seenCreate: any = null;
const client = {
  user: { findFirst: async () => ({ id: 'user-jiri' }) },
  sofieChatQuestion: {
    create: async (args: any) => {
      seenCreate = args;
      return { id: 'msg-1', expiresAt: args.data.expiresAt };
    },
  },
};
const sent: any = await sendDirectPrivateMessage(
  { to: 'jiri@example.cz', subject: 'Testovací zpráva', body: 'Dobrý den, test.' }, client, now,
);
assert.equal(sent.id, 'msg-1');
assert.equal(sent.userId, 'user-jiri');
assert.equal(seenCreate.data.status, 'ANSWERED');
assert.equal(seenCreate.data.userId, 'user-jiri');
assert.equal(seenCreate.data.question, 'Testovací zpráva');
assert.equal(seenCreate.data.answer, 'Dobrý den, test.');
assert.equal(seenCreate.data.route, DIRECT_MESSAGE_ROUTE);
assert.equal(seenCreate.data.answeredAt, now);
assert.equal(seenCreate.data.expiresAt.getTime() - now.getTime(), 7 * 24 * 60 * 60 * 1000);
assert.ok(seenCreate.data.pollTokenHash.length >= 32);

// Neexistující/neaktivní příjemce a neplatný vstup zprávu nevytvoří.
const missing: any = await sendDirectPrivateMessage(
  { to: 'nikdo@example.cz', body: 'Ahoj' },
  { user: { findFirst: async () => null }, sofieChatQuestion: { create: async () => { throw new Error('nesmí'); } } },
  now,
);
assert.equal(missing.error, 'RECIPIENT_NOT_FOUND');
const invalid: any = await sendDirectPrivateMessage({ to: '', body: '' }, client, now);
assert.equal(invalid.error, 'INVALID');

// Zobrazení: přímá zpráva má vlastní předmět a žádný „váš dotaz“,
// odpověď na dotaz zůstává beze změny.
const direct = privateMessageFromQuestion({
  id: 'msg-1', question: 'Testovací zpráva', answer: 'Dobrý den, test.',
  route: DIRECT_MESSAGE_ROUTE, answeredAt: now, expiresAt: sent.expiresAt, messageReadAt: null,
});
assert.equal(direct.kind, 'direct');
assert.equal(direct.subject, 'Testovací zpráva');
assert.equal(direct.question, '');
assert.equal(direct.unread, true);
assert.equal(isDirectPrivateMessage({ route: '/' }), false);
const answer = privateMessageFromQuestion({
  id: 'q1', question: 'Dotaz?', answer: 'Odpověď', route: '/',
  answeredAt: now, expiresAt: sent.expiresAt, messageReadAt: now,
});
assert.equal(answer.kind, 'answer');
assert.equal(answer.subject, 'Odpověď Sofie na váš dotaz');
assert.equal(answer.question, 'Dotaz?');

// Zapojení: agentní endpoint se scope chat:answer, audit bez obsahu,
// UI přímou zprávu pozná.
const routes = readFileSync(new URL('../src/routes/sofieChatQueueRoutes.ts', import.meta.url), 'utf8');
assert.ok(routes.includes("router.post('/agent/private-messages', requireAgent('chat:answer')"));
assert.ok(routes.includes('PRIVATE_MESSAGE_SEND'));
assert.ok(!routes.includes('auditAgentAction(req.agentAuth, \'PRIVATE_MESSAGE_SEND\', `POST /api/agent/private-messages ${req.body'));
const tab = readFileSync(new URL('../src/components/private/profile/PrivateMessagesTab.tsx', import.meta.url), 'utf8');
assert.ok(tab.includes("message.kind === 'direct'"));
assert.ok(tab.includes('{message.question && ('));

console.log('prime-zpravy-konektor: PASS');
