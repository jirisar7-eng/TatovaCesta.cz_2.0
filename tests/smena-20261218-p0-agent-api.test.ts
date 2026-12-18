import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// P0 směna kolo 2 (18. 12. 2026) — agentní API: průnik scopes a RBAC,
// negativní testy obejití, validace a statické regresní asserty rout.
// Živý server/DB je NOT_VERIFIED, tady se hlídá logika a kód.

const read = (p: string) => fs.readFileSync(p, 'utf8');

import { agentCan, AGENT_SCOPES } from '../src/services/agentTokenService';
import {
  isValidSlug, isValidTicketPriority, isSecretSettingKey, isValidSettingKey,
  redactSetting, volunteerCanAccessTicket,
} from '../src/services/agentApiValidation';

const auth = (role: string, scopes: string[]) => ({ token: { scopes }, user: { role } });

test('agentCan: scope bez role nestačí a role bez scope taky ne', () => {
  for (const scope of AGENT_SCOPES) {
    assert.equal(agentCan(auth('USER', [scope]), scope), false, `USER + ${scope}`);
    assert.equal(agentCan(auth('REGISTERED_USER', [scope]), scope), false, `REGISTERED_USER + ${scope}`);
    assert.equal(agentCan(auth('SUPER_ADMIN', []), scope), false, `SUPER_ADMIN bez scope ${scope}`);
    assert.equal(agentCan(auth('SUPER_ADMIN', ['content:read']), scope), scope === 'content:read', `cizí scope vs ${scope}`);
  }
});

test('agentCan: MODERATOR moderuje fórum, ale nepublikuje obsah', () => {
  assert.equal(agentCan(auth('MODERATOR', ['forum:write']), 'forum:write'), true);
  assert.equal(agentCan(auth('MODERATOR', ['content:write']), 'content:write'), false);
  assert.equal(agentCan(auth('MODERATOR', ['users:read']), 'users:read'), false);
  assert.equal(agentCan(auth('MODERATOR', ['settings:read']), 'settings:read'), false);
});

test('agentCan: dobrovolník jen tikety/fórum/čtení obsahu, nikdy uživatelé a nastavení', () => {
  assert.equal(agentCan(auth('VOLUNTEER', ['tickets:write']), 'tickets:write'), true);
  assert.equal(agentCan(auth('VOLUNTEER', ['forum:write']), 'forum:write'), false);
  assert.equal(agentCan(auth('VOLUNTEER', ['content:write']), 'content:write'), false);
  assert.equal(agentCan(auth('VOLUNTEER', ['users:read']), 'users:read'), false);
  assert.equal(agentCan(auth('VOLUNTEER', ['settings:read']), 'settings:read'), false);
});

test('agentCan: ADMIN nesmí users:write ani settings:write, SYSTEM_ADMIN jen settings:read', () => {
  assert.equal(agentCan(auth('ADMIN', ['users:write']), 'users:write'), false);
  assert.equal(agentCan(auth('ADMIN', ['settings:write']), 'settings:write'), false);
  assert.equal(agentCan(auth('ADMIN', ['settings:read']), 'settings:read'), true);
  assert.equal(agentCan(auth('SYSTEM_ADMIN', ['settings:read']), 'settings:read'), true);
  assert.equal(agentCan(auth('SYSTEM_ADMIN', ['content:write']), 'content:write'), false);
  assert.equal(agentCan(auth('SYSTEM_ADMIN', ['users:read']), 'users:read'), false);
});

test('agentCan: neznámá role i chybějící auth = zákaz', () => {
  assert.equal(agentCan(auth('HACKER', ['content:read']), 'content:read'), false);
  assert.equal(agentCan(auth('', ['content:read']), 'content:read'), false);
  assert.equal(agentCan(null as any, 'content:read'), false);
  assert.equal(agentCan({ token: {}, user: {} } as any, 'content:read'), false);
});

test('validace: slug, priorita tiketu, tajné klíče nastavení a redakce', () => {
  assert.equal(isValidSlug('novy-clanek-2026'), true);
  assert.equal(isValidSlug('../etc/passwd'), false);
  assert.equal(isValidSlug('Velka-Pismena'), false);
  assert.equal(isValidSlug(''), false);
  assert.equal(isValidTicketPriority('high'), true);
  assert.equal(isValidTicketPriority('urgent!!!'), false);
  assert.equal(isSecretSettingKey('experimental.approved_users'), true);
  assert.equal(isSecretSettingKey('smtp_password'), true);
  assert.equal(isSecretSettingKey('site_title'), false);
  assert.equal(isValidSettingKey('experimental.approved_users'), false);
  assert.deepEqual(
    redactSetting({ key: 'api_key', value: 'tajne', category: 'system' }),
    { key: 'api_key', value: null, redacted: true, category: 'system', updatedAt: null },
  );
  assert.equal(redactSetting({ key: 'site_title', value: 'Táta má právo' }).value, 'Táta má právo');
});

test('dobrovolník a tikety: jen bez řešitele nebo vlastní', () => {
  assert.equal(volunteerCanAccessTicket('VOLUNTEER', 'ja', { assignedToId: null }), true);
  assert.equal(volunteerCanAccessTicket('VOLUNTEER', 'ja', { assignedToId: 'ja' }), true);
  assert.equal(volunteerCanAccessTicket('VOLUNTEER', 'ja', { assignedToId: 'nekdo-jiny' }), false);
  assert.equal(volunteerCanAccessTicket('ADMIN', 'ja', { assignedToId: 'nekdo-jiny' }), true);
});

test('routy: audit odepření, správy tokenů a guard změny role', () => {
  const routes = read('src/routes/agentApiRoutes.ts');
  assert.match(routes, /DENIED_/);
  assert.match(routes, /auditAgentTokenManagement\(req\.user as any, 'CREATE'/);
  assert.match(routes, /auditAgentTokenManagement\(req\.user as any, 'REVOKE'/);
  assert.match(routes, /Vlastní roli přes agentní API měnit nelze/);
  assert.match(routes, /Roli SUPER_ADMIN přes agentní API udělit nelze/);
  assert.match(routes, /Účet SUPER_ADMIN přes agentní API měnit nelze/);
});

test('routy: rozšířené oblasti mají scope, audit a validaci', () => {
  const routes = read('src/routes/agentApiRoutes.ts');
  for (const r of [
    "router.get('/agent/articles/:slug', requireAgent('content:read')",
    "router.post('/agent/articles', requireAgent('content:write')",
    "router.delete('/agent/articles/:slug', requireAgent('content:write')",
    "router.get('/agent/forum/threads/:id', requireAgent('forum:read')",
    "router.get('/agent/forum/posts', requireAgent('forum:read')",
    "router.delete('/agent/forum/posts/:id', requireAgent('forum:write')",
    "router.get('/agent/tickets/:id', requireAgent('tickets:read')",
    "router.post('/agent/tickets/:id/messages', requireAgent('tickets:write')",
    "router.get('/agent/settings/:key', requireAgent('settings:read')",
  ]) assert.ok(routes.includes(r), r);
  // Každá zápisová akce má vlastní audit záznam.
  for (const a of ['ARTICLE_CREATE', 'ARTICLE_DELETE', 'ARTICLE_WRITE', 'FORUM_POST_DELETE', 'FORUM_DELETE', 'TICKET_MESSAGE', 'TICKET_WRITE', 'SETTINGS_WRITE', 'USER_ROLE_WRITE', 'CONTENT_WRITE']) {
    assert.ok(routes.includes(`'${a}'`), a);
  }
  // Nový článek je výchozí koncept a excerpt se mapuje na summary.
  assert.match(routes, /published === undefined \? false/);
  assert.match(routes, /patch\.summary = v/);
  assert.ok(!routes.includes('patch.excerpt'));
  // Nastavení se čte jen redigovaně, dobrovolník má omezený rozsah tiketů.
  assert.match(routes, /redactSetting\(r\)/);
  assert.match(routes, /volunteerCanAccessTicket/);
  assert.match(routes, /Dobrovolník může tiket přiřadit jen sobě/);
  assert.match(routes, /Řešitel musí být aktivní uživatel/);
});
