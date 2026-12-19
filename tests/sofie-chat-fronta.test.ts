import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  validateQuestion, validateAnswer, visitorStatusText, effectiveStatus, hashPollToken,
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
  assert.match(visitorStatusText('EXPIRED'), /vypršel/);
  const future = new Date(Date.now() + 60_000);
  assert.equal(effectiveStatus({ status: 'QUEUED', expiresAt: future }), 'QUEUED');
  assert.equal(effectiveStatus({ status: 'QUEUED', expiresAt: new Date(0) }), 'EXPIRED');
  assert.equal(effectiveStatus({ status: 'CLAIMED', expiresAt: future, claimedUntil: new Date(0) }), 'QUEUED');
  assert.notEqual(hashPollToken('a'), 'a');
});

test('chat scopes jen pro ADMIN/SUPER_ADMIN, dobrovolník ne', () => {
  assert.ok((AGENT_SCOPES as readonly string[]).includes('chat:read'));
  assert.deepEqual([...AGENT_SCOPE_ROLES['chat:answer']], ['ADMIN', 'SUPER_ADMIN']);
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
