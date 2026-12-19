import { AGENT_SCOPES, agentCan, effectiveAgentScopes, type AgentScope } from './agentTokenService';

// Katalog napojení Sofie (agentního tokenu) na funkce portálu.
// Audit 19. 12. 2026: profil Sofie je SUPER_ADMIN, ale její současný
// token má jen chat:read/chat:answer/vault:write. Napojení na oblast
// proto platí až po vydání nového tokenu se scopes níže; katalog to
// pravdivě ukazuje přes missingScopes, nic nepředstírá.
//
// Hranice, které agentní token nikdy nepřekročí (humanOnly):
// čtení trezoru (jen majitel), hesla/2FA/passkeys, udělení role
// SUPER_ADMIN/OWNER, smazání účtu a reset hesla, hromadný přístup
// k osobním spisům/CoParentu, GDPR export/výmaz, vytváření schránek
// s heslem, DNS zápisy, GitHub push a zásahy do serveru/deploy.
// Ty patří člověku v session s MFA, resp. vlastníkovi spisu.

export interface AgentCapabilityArea {
  id: string;
  title: string;
  scopes: AgentScope[];
  endpoints: string[];
  humanOnly?: string;
}

export const AGENT_CAPABILITY_AREAS: AgentCapabilityArea[] = [
  { id: 'overview', title: 'Přehled systému', scopes: ['operations:read'], endpoints: ['GET /api/agent/overview'] },
  { id: 'operations-overview', title: 'Operations Overview', scopes: ['operations:read', 'audits:read'], endpoints: ['GET /api/agent/overview', 'GET /api/agent/audits/release-gate'] },
  { id: 'project-control', title: 'Obsah & Projekt', scopes: ['team:read', 'team:write'], endpoints: ['GET /api/agent/project/tasks', 'POST /api/agent/project/tasks', 'PUT /api/agent/project/tasks/:id'] },
  { id: 'analytics', title: 'Analytika & Návštěvnost', scopes: ['analytics:read'], endpoints: ['GET /api/agent/analytics/detailed'] },
  { id: 'pages', title: 'Správa stránek', scopes: ['content:read', 'content:write'], endpoints: ['GET /api/agent/pages', 'PUT /api/agent/pages/:slug'] },
  { id: 'templates', title: 'Šablony stránek', scopes: ['content:read', 'content:write'], endpoints: ['GET /api/agent/cms/templates', 'PUT /api/agent/cms/templates/:id'] },
  { id: 'texts', title: 'Text Manager', scopes: ['content:read', 'content:write'], endpoints: ['GET /api/agent/cms/texts', 'PUT /api/agent/cms/texts/:id'] },
  { id: 'branding', title: 'Vzhled & Branding', scopes: ['operations:read', 'content:read'], endpoints: ['GET /api/agent/themes', 'GET /api/agent/cms/media'] },
  { id: 'custom-modules', title: 'Dynamické JSON Moduly', scopes: ['operations:read'], endpoints: ['GET /api/agent/modules'] },
  { id: 'cms', title: 'Obsah CMS', scopes: ['content:read', 'content:write'], endpoints: ['GET /api/agent/articles', 'GET /api/agent/cms/:collection', 'POST /api/agent/cms/:collection', 'PUT /api/agent/cms/:collection/:id', 'DELETE /api/agent/cms/:collection/:id'] },
  { id: 'users', title: 'Uživatelé & RBAC', scopes: ['users:read', 'users:write'], endpoints: ['GET /api/agent/users', 'PUT /api/agent/users/:id/role'], humanOnly: 'Udělení SUPER_ADMIN/OWNER, smazání účtu, reset hesla a 2FA jen člověk v session s MFA.' },
  { id: 'esbirka', title: 'Administrace e-Sbírka', scopes: ['infrastructure:read'], endpoints: ['GET /api/agent/infrastructure'], humanOnly: 'Synchronizace zákonů se spouští ze session administrace.' },
  { id: 'state-admin', title: 'Státní data & API Hub', scopes: ['infrastructure:read'], endpoints: ['GET /api/agent/infrastructure'] },
  { id: 'subjekty', title: 'Registr Subjektů', scopes: ['moderation:read', 'moderation:write'], endpoints: ['GET /api/agent/subjects', 'PUT /api/agent/subjects/:id/status'] },
  { id: 'schvalovani-kontaktu', title: 'Schvalování kontaktů', scopes: ['moderation:read', 'moderation:write'], endpoints: ['GET /api/agent/moderation/pending', 'PUT /api/agent/pracovnici/:id/status', 'PUT /api/agent/reviews/:id/status'] },
  { id: 'ai-context', title: 'AI Context & Index', scopes: ['ai:read'], endpoints: ['GET /api/agent/ai/overview'] },
  { id: 'qa', title: 'QA, Sofie & Audit', scopes: ['qa:read', 'qa:write', 'chat:read', 'chat:answer'], endpoints: ['GET /api/agent/qa/dashboard', 'POST /api/agent/qa/run', 'GET /api/agent/chat-queue'] },
  { id: 'tests', title: 'E2E AI Testy', scopes: ['qa:read', 'qa:write'], endpoints: ['GET /api/agent/qa/runs', 'POST /api/agent/qa/run'] },
  { id: 'orion', title: 'Sofie Trace Center', scopes: ['audits:read'], endpoints: ['GET /api/agent/audits/logs'] },
  { id: 'ai-control-center', title: 'AI Model Control Center', scopes: ['ai:read', 'ai:write'], endpoints: ['GET /api/agent/ai/providers', 'GET /api/agent/ai/models', 'PUT /api/agent/ai/models/:id', 'PUT /api/agent/ai/providers/:id'] },
  { id: 'ai-telemetry', title: 'AI Telemetrie & Modely', scopes: ['ai:read'], endpoints: ['GET /api/agent/ai/overview'] },
  { id: 'audit', title: 'Audit', scopes: ['audits:read', 'audits:write'], endpoints: ['GET /api/agent/audits', 'GET /api/agent/audits/logs', 'POST /api/agent/audits/sync'] },
  { id: 'compliance', title: 'Compliance Dokumenty', scopes: ['compliance:read', 'compliance:write'], endpoints: ['GET /api/agent/compliance/docs', 'POST /api/agent/compliance/docs/:key/draft'], humanOnly: 'Publikace právního dokumentu jen člověk po odborné revizi.' },
  { id: 'sponsors', title: 'Sponzoři a partneři', scopes: ['operations:read', 'operations:write'], endpoints: ['GET /api/agent/partners', 'POST /api/agent/partners', 'PUT /api/agent/partners/:id', 'DELETE /api/agent/partners/:id'] },
  { id: 'settings', title: 'Systémové Nastavení', scopes: ['settings:read', 'settings:write'], endpoints: ['GET /api/agent/settings', 'PUT /api/agent/settings/:key'] },
  { id: 'modules', title: 'Module Manager', scopes: ['operations:read', 'operations:write'], endpoints: ['GET /api/agent/modules', 'PUT /api/agent/modules/:key'] },
  { id: 'mailcow', title: 'Správa E-mailů', scopes: ['infrastructure:read'], endpoints: ['GET /api/agent/infrastructure'], humanOnly: 'Vytváření/mazání schránek a hesla jen člověk v session.' },
  { id: 'dns', title: 'Správa DNS', scopes: ['infrastructure:read'], endpoints: ['GET /api/agent/infrastructure'], humanOnly: 'Zápisy DNS jen člověk u poskytovatele/session.' },
  { id: 'vps', title: 'Server & Cockpit', scopes: ['infrastructure:read'], endpoints: ['GET /api/agent/infrastructure'], humanOnly: 'Terminál, kontejnery a deploy jen člověk v Cockpitu.' },
  { id: 'github', title: 'GitHub Publisher', scopes: ['infrastructure:read'], endpoints: ['GET /api/agent/infrastructure'], humanOnly: 'Push/PR přes portál jen člověk; Sofie pracuje přes vlastní schválené cesty.' },
  { id: 'trezor', title: 'Trezor tajemství', scopes: ['vault:write'], endpoints: ['POST /api/agent/vault/deposit'], humanOnly: 'Čtení trezoru výhradně majitel; agent smí jen zapisovat.' },
  { id: 'experimenty', title: 'Experimentální Lab', scopes: ['settings:read'], endpoints: ['GET /api/agent/settings'], humanOnly: 'Seznam schválených uživatelů laboratoře se přes agentní API nevrací ani nemění.' },
  { id: 'team-center', title: 'Team Center', scopes: ['team:read', 'tickets:read', 'tickets:write'], endpoints: ['GET /api/agent/team/volunteers', 'GET /api/agent/tickets'] },
  { id: 'forum', title: 'Komunita a fórum', scopes: ['forum:read', 'forum:write'], endpoints: ['GET /api/agent/forum/threads', 'DELETE /api/agent/forum/posts/:id'] },
  { id: 'chat', title: 'Chat a soukromé zprávy Sofie', scopes: ['chat:read', 'chat:answer'], endpoints: ['GET /api/agent/chat-queue', 'POST /api/agent/chat-queue/:id/answer', 'POST /api/agent/private-messages'] },
  { id: 'personal', title: 'Můj případ a CoParent', scopes: [], endpoints: [], humanOnly: 'Osobní spisy a CoParent patří vlastníkovi/členům prostoru; agentní token k nim hromadný přístup nemá.' },
];

// Plný rozsah pro profil Sofie (SUPER_ADMIN): všechny scopes, které
// server zná. Vydání tokenu dál vyžaduje člověka (SUPER_ADMIN session)
// a hodnota se ukládá jen do trezoru/Secure Vaultu, nikdy do chatu.
export const SOFIE_FULL_SCOPES: AgentScope[] = [...AGENT_SCOPES];

export function buildAgentCapabilities(auth: { token: any; user: any }) {
  const effective = effectiveAgentScopes(auth);
  const areas = AGENT_CAPABILITY_AREAS.map((area) => {
    const missingScopes = area.scopes.filter((scope) => !agentCan(auth, scope));
    return {
      ...area,
      connected: area.scopes.length > 0 && missingScopes.length === 0,
      missingScopes,
    };
  });
  return {
    user: { id: auth.user?.id, name: auth.user?.name, role: auth.user?.role },
    token: { id: auth.token?.id, name: auth.token?.name },
    effectiveScopes: effective,
    missingScopes: SOFIE_FULL_SCOPES.filter((scope) => !effective.includes(scope)),
    fullScopes: SOFIE_FULL_SCOPES,
    areas,
    connectedAreas: areas.filter((a) => a.connected).length,
    totalAreas: areas.length,
  };
}
