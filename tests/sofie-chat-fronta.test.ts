import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateQuestion, validateAnswer, visitorStatusText, effectiveStatus, hashPollToken,
  retentionSweepWhere, retentionSweepData, sweepExpiredQuestions, shouldSweep,
  SOFIE_CHAT_SWEEP_INTERVAL_MS,
} from '../src/services/sofieChatQueue';
import { AGENT_SCOPES, AGENT_SCOPE_ROLES, agentCan } from '../src/services/agentTokenService';

test('validace dotazu a odpovědi', () => {
  assert.equal(validateQuestion('ab'), null);
  assert.equal(validateQuestion('  Jak funguje OSPOD? '), 'Jak funguje OSPOD?');
  assert.equal(validateQuestion('x'.repeat(2001)), null);
  assert.equal(validateAnswer(''), null);
  assert.equal(validateAnswer('Odpověď'), 'Odpověď');
});

test('pravdivé stavy pro návštěvníka', () => {
  assert.match(visitorStatusText('QUEUED'), /čeká na Sofii/);
  assert.match(visitorStatusText('QUEUED'), /ne okamžitě/);
  assert.match(visitorStatusText('QUEUED'), /když Sofie právě neběží, dotaz počká/);
  assert.match(visitorStatusText('CLAIMED'), /zpracovává/);
  assert.match(visitorStatusText('EXPIRED'), /vypršel/);
  const future = new Date(Date.now() + 60_000);
  assert.equal(effectiveStatus({ status: 'QUEUED', expiresAt: future }), 'QUEUED');
  assert.equal(effectiveStatus({ status: 'QUEUED', expiresAt: new Date(0) }), 'EXPIRED');
  assert.equal(effectiveStatus({ status: 'CLAIMED', expiresAt: future, claimedUntil: new Date(0) }), 'QUEUED');
  // Po retenci už není k dispozici ani zodpovězený dotaz.
  assert.equal(effectiveStatus({ status: 'ANSWERED', expiresAt: new Date(0) }), 'EXPIRED');
  assert.equal(effectiveStatus({ status: 'ANSWERED', expiresAt: future }), 'ANSWERED');
  assert.notEqual(hashPollToken('a'), 'a');
});

test('retence 7 dní: sweep maže obsah, zůstává prázdný EXPIRED záznam', async () => {
  const now = new Date('2026-12-26T10:00:00Z');
  const where = retentionSweepWhere(now);
  assert.deepEqual(where.expiresAt, { lte: now });
  assert.deepEqual(retentionSweepData, {
    question: '', answer: null, claimedBy: null, claimedUntil: null, status: 'EXPIRED',
  });
  let seen: any = null;
  const fakeClient = {
    sofieChatQuestion: {
      updateMany: async (args: any) => { seen = args; return { count: 3 }; },
    },
  };
  assert.equal(await sweepExpiredQuestions(now, fakeClient), 3);
  assert.deepEqual(seen.data, { ...retentionSweepData });
  assert.deepEqual(seen.where.expiresAt, { lte: now });
  // Sweep bez DB nic neshodí a vrátí 0.
  assert.equal(await sweepExpiredQuestions(now, null), 0);
});

test('sweep je throttlovaný a zapojený do zařazení/výpisu/claimu/soukromých zpráv', () => {
  assert.equal(shouldSweep(1_000_000, 0), false);
  assert.equal(shouldSweep(SOFIE_CHAT_SWEEP_INTERVAL_MS, 0), true);
  assert.equal(shouldSweep(SOFIE_CHAT_SWEEP_INTERVAL_MS - 1, 0), false);
  const service = readFileSync('src/services/sofieChatQueue.ts', 'utf8');
  // Zařazení, výpis fronty, claim, výpis zpráv, označení přečtení
  // a přímé odeslání zprávy přes konektor.
  assert.equal((service.match(/await maybeSweepExpired\(\)/g) || []).length, 6);
});

test('chat scopes jen pro ADMIN/SUPER_ADMIN, dobrovolník ne', () => {
  assert.ok((AGENT_SCOPES as readonly string[]).includes('chat:read'));
  assert.deepEqual([...AGENT_SCOPE_ROLES['chat:answer']], ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER']);
  const volunteer = { token: { scopes: ['chat:read', 'chat:answer'] }, user: { role: 'VOLUNTEER' } };
  assert.equal(agentCan(volunteer, 'chat:read'), false);
  const sofie = { token: { scopes: ['chat:read'] }, user: { role: 'SUPER_ADMIN' } };
  assert.equal(agentCan(sofie, 'chat:read'), true);
  assert.equal(agentCan(sofie, 'chat:answer'), false);
});

test('routy a migrace existují, audit bez obsahu', () => {
  const routes = readFileSync('src/routes/sofieChatQueueRoutes.ts', 'utf8');
  assert.match(routes, /\/sofie-chat\/questions/);
  assert.match(routes, /\/agent\/chat-queue/);
  assert.doesNotMatch(routes, /auditAgentAction\([^)]*question/);
  const migration = readFileSync('prisma/migrations/20261219_sofie_chat_queue/migration.sql', 'utf8');
  assert.match(migration, /CREATE TABLE "SofieChatQuestion"/);
  const server = readFileSync('server.ts', 'utf8');
  assert.match(server, /sofieChatQueueRoutes/);
});
