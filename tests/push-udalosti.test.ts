import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  coparentRecipients, notifyCoParentOthers, notifyPush, runReminderSweep, reminderWindow,
  coparentMessagePush, coparentRequestDecisionPush, sofieAnswerPush, deadlineReminderPush,
} from '../src/services/pushEvents';

// Příjemci CoParent: vlastník + členové, nikdy aktér, bez duplicit.
assert.deepEqual(
  coparentRecipients({ ownerId: 'a', members: [{ userId: 'a' }, { userId: 'b' }, { userId: 'c' }] }, 'b').sort(),
  ['a', 'c'],
);
assert.deepEqual(coparentRecipients(null, 'a'), []);

// Texty: správná kategorie, žádný obsah zpráv/dotazu.
assert.equal(coparentMessagePush().category, 'coparent');
assert.equal(coparentRequestDecisionPush('APPROVED').title, 'Žádost schválena');
assert.equal(coparentRequestDecisionPush('REJECTED').title, 'Žádost zamítnuta');
assert.equal(sofieAnswerPush('/muj-pripad').url, '/muj-pripad');
assert.equal(sofieAnswerPush('//zlo.example').url, '/portal/zpravy', 'cizí URL se nesmí propašovat, fallback jsou soukromé zprávy');
assert.equal(sofieAnswerPush(null).category, 'sofie');
assert.match(deadlineReminderPush('Odvolání', new Date('2026-12-20T10:00:00Z')).body, /Odvolání/);

// notifyPush nikdy nespadne a bez uživatele neposílá.
assert.equal((await notifyPush(null, coparentMessagePush())).skipped, 'no-user');
assert.equal((await notifyPush('u1', coparentMessagePush(), async () => { throw new Error('x'); })).skipped, 'send-failed');

// CoParent událost jde ostatním členům, ne aktérovi.
const sentTo: string[] = [];
const fakeClient = {
  coParentSpace: { findUnique: async () => ({ ownerId: 'a', members: [{ userId: 'a' }, { userId: 'b' }] }) },
};
const res = await notifyCoParentOthers('s1', 'a', coparentMessagePush(), {
  client: fakeClient,
  send: async (userId) => { sentTo.push(userId); return { sent: 1, removed: 0 }; },
});
assert.deepEqual(sentTo, ['b']);
assert.equal(res.sent, 1);

// Připomínky: okno 24 h, značka jen po skutečném odeslání.
const now = new Date('2026-12-19T12:00:00Z');
assert.equal(reminderWindow(now).lte.getTime() - now.getTime(), 24 * 60 * 60 * 1000);
const marked: string[] = [];
const sweepClient = {
  caseDeadline: {
    findMany: async () => [
      { id: 'd1', title: 'Lhůta', dueDate: new Date(now.getTime() + 3600e3), case: { ownerId: 'a' } },
      { id: 'd2', title: 'Vypnutá', dueDate: new Date(now.getTime() + 3600e3), case: { ownerId: 'b' } },
    ],
    update: async ({ where }: any) => { marked.push(where.id); },
  },
  caseEvent: {
    findMany: async () => [{ id: 'e1', title: 'Jednání', eventDate: new Date(now.getTime() + 7200e3), case: { ownerId: 'a' } }],
    update: async ({ where }: any) => { marked.push(where.id); },
  },
};
const sweep = await runReminderSweep(now, {
  client: sweepClient,
  send: async (userId) => userId === 'a' ? { sent: 1, removed: 0 } : { sent: 0, removed: 0, skipped: 'category-off' },
});
assert.equal(sweep.deadlines, 2);
assert.equal(sweep.events, 1);
assert.equal(sweep.sent, 2);
assert.deepEqual(marked.sort(), ['d1', 'e1'], 'neodeslaná připomínka se neznačí a zkusí se znovu');

// Zapojení v kódu: CoParent, odpověď Sofie, plánovač, migrace.
const coparent = readFileSync('src/services/coparentService.ts', 'utf8');
for (const fn of ['coparentMessagePush', 'coparentRequestPush', 'coparentExpensePush', 'coparentAgreementPush', 'coparentInviteAcceptedPush'])
  assert.ok(coparent.includes(fn), `chybí zapojení ${fn}`);
const routes = readFileSync('src/routes/sofieChatQueueRoutes.ts', 'utf8');
assert.match(routes, /sofieAnswerPush/);
assert.match(routes, /askerId/);
const server = readFileSync('server.ts', 'utf8');
assert.match(server, /startReminderScheduler\(\)/);
const schema = readFileSync('prisma/schema.prisma', 'utf8');
assert.match(schema, /pushRemindedAt/);
const mig = readFileSync('prisma/migrations/20261219_push_udalosti/migration.sql', 'utf8');
assert.match(mig, /SofieChatQuestion.*userId/);
assert.match(mig, /CaseDeadline.*pushRemindedAt/);
assert.match(mig, /CaseEvent.*pushRemindedAt/);
console.log('push-udalosti PASS');
