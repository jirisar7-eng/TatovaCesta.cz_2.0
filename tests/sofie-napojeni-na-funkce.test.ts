import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { AGENT_SCOPES, agentCan } from '../src/services/agentTokenService';
import { AGENT_CAPABILITY_AREAS, SOFIE_FULL_SCOPES, buildAgentCapabilities } from '../src/services/agentPortalCapabilities';

const read = (p: string) => fs.readFileSync(p, 'utf8');
const auth = (role: string, scopes: string[]) => ({ token: { id: 't1', name: 'sofie', scopes }, user: { id: 'u1', name: 'Sofie', role } });

test('současný token Sofie (chat+vault) není druhý super admin', () => {
  const caps = buildAgentCapabilities(auth('SUPER_ADMIN', ['chat:read', 'chat:answer', 'vault:write']));
  assert.ok(caps.missingScopes.includes('content:write'));
  assert.ok(caps.missingScopes.includes('analytics:read'));
  assert.equal(caps.areas.find((a) => a.id === 'chat')?.connected, true);
  assert.equal(caps.areas.find((a) => a.id === 'analytics')?.connected, false);
  assert.equal(caps.areas.find((a) => a.id === 'personal')?.connected, false);
  assert.ok(caps.areas.find((a) => a.id === 'trezor')?.humanOnly?.includes('Čtení trezoru'));
});

test('plný token SUPER_ADMIN pokryje všechny scopes i oblasti se scope', () => {
  assert.deepEqual(SOFIE_FULL_SCOPES, [...AGENT_SCOPES]);
  const caps = buildAgentCapabilities(auth('SUPER_ADMIN', [...AGENT_SCOPES]));
  assert.deepEqual(caps.missingScopes, []);
  for (const area of caps.areas.filter((a) => a.scopes.length > 0)) {
    assert.equal(area.connected, true, area.id);
  }
});

test('nové scopes drží RBAC průnik, zápisy provozu/AI jen SUPER_ADMIN', () => {
  for (const scope of ['operations:write', 'ai:write', 'infrastructure:read'] as const) {
    assert.equal(agentCan(auth('SUPER_ADMIN', [scope]), scope), true, scope);
    assert.equal(agentCan(auth('ADMIN', [scope]), scope), false, scope);
    assert.equal(agentCan(auth('VOLUNTEER', [scope]), scope), false, scope);
  }
  assert.equal(agentCan(auth('MODERATOR', ['moderation:write']), 'moderation:write'), true);
  assert.equal(agentCan(auth('MODERATOR', ['analytics:read']), 'analytics:read'), false);
  assert.equal(agentCan(auth('LEGAL_EDITOR', ['compliance:read']), 'compliance:read'), true);
  assert.equal(agentCan(auth('LEGAL_EDITOR', ['compliance:write']), 'compliance:write'), false);
  // Žádný scope na čtení trezoru ani osobní spisy neexistuje.
  assert.ok(!AGENT_SCOPES.some((s) => s.includes('vault:read') || s.includes('case') || s.includes('coparent')));
});

test('katalog pokrývá záložky administrace a označuje hranice člověka', () => {
  const nav = read('src/config/adminNavigation.ts');
  const ids = [...nav.matchAll(/id: '([a-z-]+)',\n        title:/g)].map((m) => m[1]);
  const catalogIds = new Set(AGENT_CAPABILITY_AREAS.map((a) => a.id));
  for (const id of ids) assert.ok(catalogIds.has(id), `chybí oblast ${id}`);
  for (const id of ['trezor', 'users', 'mailcow', 'dns', 'vps', 'github', 'compliance', 'personal']) {
    assert.ok(AGENT_CAPABILITY_AREAS.find((a) => a.id === id)?.humanOnly, id);
  }
});

test('routy: každá nová oblast má scope, zápisy audit, žádná tajemství', () => {
  const routes = read('src/routes/agentAdminRoutes.ts');
  for (const r of [
    "router.get('/agent/capabilities', requireAgentToken",
    "router.get('/agent/overview', requireAgent('operations:read')",
    "router.get('/agent/analytics/detailed', requireAgent('analytics:read')",
    "router.get('/agent/cms/:collection', requireAgent('content:read')",
    "router.post('/agent/cms/:collection', requireAgent('content:write')",
    "router.put('/agent/cms/:collection/:id', requireAgent('content:write')",
    "router.delete('/agent/cms/:collection/:id', requireAgent('content:write')",
    "router.get('/agent/partners', requireAgent('operations:read')",
    "router.post('/agent/partners', requireAgent('operations:write')",
    "router.put('/agent/modules/:key', requireAgent('operations:write')",
    "router.get('/agent/ai/models', requireAgent('ai:read')",
    "router.put('/agent/ai/models/:id', requireAgent('ai:write')",
    "router.get('/agent/compliance/docs', requireAgent('compliance:read')",
    "router.post('/agent/compliance/docs/:key/draft', requireAgent('compliance:write')",
    "router.get('/agent/subjects', requireAgent('moderation:read')",
    "router.put('/agent/subjects/:id/status', requireAgent('moderation:write')",
    "router.get('/agent/team/volunteers', requireAgent('team:read')",
    "router.post('/agent/project/tasks', requireAgent('team:write')",
    "router.get('/agent/infrastructure', requireAgent('infrastructure:read')",
  ]) assert.ok(routes.includes(r), r);
  for (const a of ['CMS_CREATE', 'CMS_WRITE', 'CMS_DELETE', 'PARTNER_CREATE', 'MODULE_WRITE', 'AI_MODEL_WRITE', 'COMPLIANCE_DRAFT', 'SUBJECT_STATUS', 'PROJECT_TASK_CREATE']) {
    assert.ok(routes.includes(`'${a}'`), a);
  }
  // Compliance jen koncept, formuláře/dobrovolníci minimalizované,
  // infrastruktura jen přítomnost konfigurace, nikdy hodnoty.
  assert.ok(routes.includes("status: 'DRAFT' as any"));
  assert.ok(!routes.includes('publishVersion'));
  assert.ok(routes.includes("select: { id: true, formId: true, formName: true, createdAt: true }"));
  assert.ok(!routes.includes('dataJson: true'));
  assert.ok(routes.includes('liveExternalChecks'));
  assert.ok(!/process\.env\[[^\]]+\]\s*[,}]/.test(routes.replace('Boolean(process.env[name]?.trim())', '')));
  // Server nové routy skutečně montuje.
  assert.ok(read('server.ts').includes("app.use('/api', agentAdminRoutes)"));
});
