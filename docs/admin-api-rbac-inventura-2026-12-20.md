# Inventura admin API a RBAC — 20. 12. 2026

Statická inventura z kódu (větev auditní, základ 245b89c). Není to důkaz
živého chování produkce; HTTP 401/403 pro vybrané cesty dokládá
`tests/admin-rbac-http.test.ts`, úplné E2E s reálnými účty je NOT_VERIFIED.

## Souhrn

- Rout celkem v `src/routes/*.ts`: 611.
- S guardem na řádku routy nebo přes `router.use`: 461. Zbytek jsou
  převážně veřejné stránky/data a veřejné formuláře; část rout je
  chráněná až v handleru nebo mountem v jiném souboru (např.
  `caseCareRoutes` přes `router.use(requireAuth)` v `caseRoutes.ts`),
  takže statický počet není verdikt o bezpečnosti každé routy.
- Admin/QA/audit/vault/experimentální řádků v tabulce níže: 184,
  z toho 172 s guardem a 12 na allowlistu s odůvodněním.

## Allowlist bez guardu na řádku

| Cesta | Odůvodnění |
|---|---|
| `POST /api/volunteers` | Veřejná přihláška dobrovolníka, rate limiter, validace a povinné souhlasy v handleru. |
| `POST /api/audit` | Veřejný zápis auditní události (i neúspěšné přihlášení), rate limiter, limity délek, identita jen z tokenu, ne z těla. |
| `POST /agent/vault/deposit` | Agentní token ověřený v handleru, scope `vault:write`, jednosměrný vklad bez čtení. |
| `GET /api/state-admin/*` (9 cest) | Veřejná data státní správy (MSp, ČSÚ, NKOD, ISDS, e-Legislativa); health veřejně jen souhrn, detail je za ADMIN na `/api/admin/state-admin/health`. |

Nová admin cesta bez guardu a bez zápisu sem má padnout v regresním
testu `tests/nocni-smena-qa-rbac-inventura.test.ts`.

## Tabulka admin cest

| Soubor:řádek | Metoda | Cesta | Guard |
|---|---|---|---|
| adminAiRoutes.ts:18 | GET | `/overview` | guard na řádku/router.use |
| adminAiRoutes.ts:45 | GET | `/providers` | guard na řádku/router.use |
| adminAiRoutes.ts:56 | GET | `/models` | guard na řádku/router.use |
| adminAiRoutes.ts:67 | GET | `/routing` | guard na řádku/router.use |
| adminAiRoutes.ts:91 | PATCH | `/providers/:key/status` | guard na řádku/router.use |
| adminAiRoutes.ts:118 | PATCH | `/models/:id` | guard na řádku/router.use |
| adminAiRoutes.ts:145 | POST | `/refresh` | guard na řádku/router.use |
| adminAiRoutes.ts:172 | POST | `/health-check` | guard na řádku/router.use |
| adminAiRoutes.ts:194 | POST | `/models/discover` | guard na řádku/router.use |
| adminAiRoutes.ts:216 | GET | `/telemetry` | guard na řádku/router.use |
| adminAiRoutes.ts:236 | GET | `/policy` | guard na řádku/router.use |
| adminAiRoutes.ts:256 | PATCH | `/policy` | guard na řádku/router.use |
| adminAiRoutes.ts:282 | PATCH | `/policy/models/:key` | guard na řádku/router.use |
| adminAiRoutes.ts:310 | POST | `/council/evaluate-delegation` | guard na řádku/router.use |
| adminAiRoutes.ts:332 | POST | `/council/simulate` | guard na řádku/router.use |
| adminRoutes.ts:9 | POST | `/run-tests` | guard na řádku/router.use |
| adminRoutes.ts:25 | GET | `/test-status` | guard na řádku/router.use |
| adminRoutes.ts:46 | GET | `/experimental/approved-users` | guard na řádku/router.use |
| adminRoutes.ts:69 | POST | `/experimental/approved-users` | guard na řádku/router.use |
| adminRoutes.ts:128 | DELETE | `/experimental/approved-users` | guard na řádku/router.use |
| adminSystemRoutes.ts:57 | GET | `/api/admin/outbox/stats` | guard na řádku/router.use |
| adminSystemRoutes.ts:62 | POST | `/api/admin/outbox/:id/retry` | guard na řádku/router.use |
| adminSystemRoutes.ts:68 | GET | `/api/mailcow/health` | guard na řádku/router.use |
| adminSystemRoutes.ts:84 | GET | `/api/mailcow/domains` | guard na řádku/router.use |
| adminSystemRoutes.ts:100 | GET | `/api/mailcow/mailboxes` | guard na řádku/router.use |
| adminSystemRoutes.ts:136 | POST | `/api/mailcow/mailboxes` | guard na řádku/router.use |
| adminSystemRoutes.ts:182 | DELETE | `/api/mailcow/mailboxes/:email` | guard na řádku/router.use |
| adminSystemRoutes.ts:219 | PUT | `/api/mailcow/mailboxes/:email/password` | guard na řádku/router.use |
| adminSystemRoutes.ts:258 | POST | `/api/volunteers` | bez guardu na řádku — viz allowlist |
| adminSystemRoutes.ts:307 | GET | `/api/admin/dns` | guard na řádku/router.use |
| adminSystemRoutes.ts:308 | POST | `/api/admin/dns` | guard na řádku/router.use |
| adminSystemRoutes.ts:309 | DELETE | `/api/admin/dns/:recordId` | guard na řádku/router.use |
| adminSystemRoutes.ts:329 | GET | `/api/admin/github/status` | guard na řádku/router.use |
| adminSystemRoutes.ts:405 | POST | `/api/admin/github/push` | guard na řádku/router.use |
| adminSystemRoutes.ts:418 | POST | `/api/admin/github/force-push` | guard na řádku/router.use |
| adminSystemRoutes.ts:422 | GET | `/api/admin/git/suggest-push-name` | guard na řádku/router.use |
| adminSystemRoutes.ts:432 | GET | `/api/admin/github/suggest-push-name` | guard na řádku/router.use |
| adminSystemRoutes.ts:444 | POST | `/api/admin/github/copilot/branch` | guard na řádku/router.use |
| adminSystemRoutes.ts:455 | POST | `/api/admin/github/copilot/push` | guard na řádku/router.use |
| adminSystemRoutes.ts:466 | POST | `/api/admin/github/copilot/pr` | guard na řádku/router.use |
| adminSystemRoutes.ts:477 | GET | `/api/admin/github/copilot/ci-status` | guard na řádku/router.use |
| adminSystemRoutes.ts:493 | POST | `/api/admin/control-plane/analyze` | guard na řádku/router.use |
| adminSystemRoutes.ts:503 | POST | `/api/admin/control-plane/action` | guard na řádku/router.use |
| adminSystemRoutes.ts:513 | POST | `/api/admin/control-plane/action/:id/snapshot` | guard na řádku/router.use |
| adminSystemRoutes.ts:525 | POST | `/api/admin/control-plane/action/:id/approve` | guard na řádku/router.use |
| adminSystemRoutes.ts:536 | POST | `/api/admin/control-plane/action/:id/complete` | guard na řádku/router.use |
| adminSystemRoutes.ts:548 | POST | `/api/admin/control-plane/action/:id/rollback` | guard na řádku/router.use |
| adminSystemRoutes.ts:559 | GET | `/api/admin/control-plane/actions` | guard na řádku/router.use |
| adminSystemRoutes.ts:572 | GET | `/api/admin/control-plane/action/:id` | guard na řádku/router.use |
| adminUsersRoutes.ts:54 | GET | `/api/admin/users` | guard na řádku/router.use |
| adminUsersRoutes.ts:55 | GET | `/api/users` | guard na řádku/router.use |
| adminUsersRoutes.ts:57 | PUT | `/api/admin/users/:id` | guard na řádku/router.use |
| adminUsersRoutes.ts:68 | DELETE | `/api/admin/users/:id` | guard na řádku/router.use |
| adminUsersRoutes.ts:82 | POST | `/api/admin/users/:id/reset-password` | guard na řádku/router.use |
| adminUsersRoutes.ts:95 | GET | `/api/auth/users` | guard na řádku/router.use |
| adminUsersRoutes.ts:100 | POST | `/api/users/quick-create` | guard na řádku/router.use |
| adminUsersRoutes.ts:205 | PUT | `/api/users/:id/role` | guard na řádku/router.use |
| adminUsersRoutes.ts:222 | PUT | `/api/users/:id/status` | guard na řádku/router.use |
| adminUsersRoutes.ts:236 | GET | `/api/roles` | guard na řádku/router.use |
| adminUsersRoutes.ts:241 | GET | `/api/permissions` | guard na řádku/router.use |
| agentAdminRoutes.ts:19 | GET | `/agent/capabilities` | guard na řádku/router.use |
| agentAdminRoutes.ts:25 | GET | `/agent/overview` | guard na řádku/router.use |
| agentAdminRoutes.ts:39 | GET | `/agent/analytics/detailed` | guard na řádku/router.use |
| agentAdminRoutes.ts:78 | GET | `/agent/cms/:collection` | guard na řádku/router.use |
| agentAdminRoutes.ts:84 | GET | `/agent/cms/:collection/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:93 | POST | `/agent/cms/:collection` | guard na řádku/router.use |
| agentAdminRoutes.ts:104 | PUT | `/agent/cms/:collection/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:115 | DELETE | `/agent/cms/:collection/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:125 | GET | `/agent/partners` | guard na řádku/router.use |
| agentAdminRoutes.ts:142 | POST | `/agent/partners` | guard na řádku/router.use |
| agentAdminRoutes.ts:151 | PUT | `/agent/partners/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:160 | DELETE | `/agent/partners/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:169 | GET | `/agent/modules` | guard na řádku/router.use |
| agentAdminRoutes.ts:174 | PUT | `/agent/modules/:key` | guard na řádku/router.use |
| agentAdminRoutes.ts:184 | GET | `/agent/themes` | guard na řádku/router.use |
| agentAdminRoutes.ts:190 | GET | `/agent/ai/overview` | guard na řádku/router.use |
| agentAdminRoutes.ts:201 | GET | `/agent/ai/providers` | guard na řádku/router.use |
| agentAdminRoutes.ts:206 | GET | `/agent/ai/models` | guard na řádku/router.use |
| agentAdminRoutes.ts:211 | PUT | `/agent/ai/models/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:223 | PUT | `/agent/ai/providers/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:234 | GET | `/agent/compliance/docs` | guard na řádku/router.use |
| agentAdminRoutes.ts:239 | POST | `/agent/compliance/docs/:key/draft` | guard na řádku/router.use |
| agentAdminRoutes.ts:250 | GET | `/agent/subjects` | guard na řádku/router.use |
| agentAdminRoutes.ts:256 | PUT | `/agent/subjects/:id/status` | guard na řádku/router.use |
| agentAdminRoutes.ts:265 | GET | `/agent/moderation/pending` | guard na řádku/router.use |
| agentAdminRoutes.ts:291 | GET | `/agent/team/volunteers` | guard na řádku/router.use |
| agentAdminRoutes.ts:298 | GET | `/agent/project/tasks` | guard na řádku/router.use |
| agentAdminRoutes.ts:302 | POST | `/agent/project/tasks` | guard na řádku/router.use |
| agentAdminRoutes.ts:311 | PUT | `/agent/project/tasks/:id` | guard na řádku/router.use |
| agentAdminRoutes.ts:322 | GET | `/agent/infrastructure` | guard na řádku/router.use |
| agentApiRoutes.ts:24 | POST | `/admin/agent-tokens` | guard na řádku/router.use |
| agentApiRoutes.ts:36 | GET | `/admin/agent-tokens` | guard na řádku/router.use |
| agentApiRoutes.ts:50 | DELETE | `/admin/agent-tokens/:id` | guard na řádku/router.use |
| agentApiRoutes.ts:392 | GET | `/agent/audits` | guard na řádku/router.use |
| agentApiRoutes.ts:409 | GET | `/agent/audits/stats` | guard na řádku/router.use |
| agentApiRoutes.ts:413 | GET | `/agent/audits/findings` | guard na řádku/router.use |
| agentApiRoutes.ts:431 | GET | `/agent/audits/release-gate` | guard na řádku/router.use |
| agentApiRoutes.ts:435 | GET | `/agent/audits/logs` | guard na řádku/router.use |
| agentApiRoutes.ts:443 | POST | `/agent/audits/sync` | guard na řádku/router.use |
| agentApiRoutes.ts:450 | GET | `/agent/audits/:id` | guard na řádku/router.use |
| agentApiRoutes.ts:457 | GET | `/agent/qa/dashboard` | guard na řádku/router.use |
| agentApiRoutes.ts:461 | GET | `/agent/qa/runs` | guard na řádku/router.use |
| agentApiRoutes.ts:467 | GET | `/agent/qa/runs/compare` | guard na řádku/router.use |
| agentApiRoutes.ts:474 | GET | `/agent/qa/registry` | guard na řádku/router.use |
| agentApiRoutes.ts:479 | POST | `/agent/qa/discover` | guard na řádku/router.use |
| agentApiRoutes.ts:488 | POST | `/agent/qa/run` | guard na řádku/router.use |
| aiContextRoutes.ts:62 | POST | `/api/admin/ai-context/refresh` | guard na řádku/router.use |
| auditCenterRoutes.ts:33 | POST | `/orion/analyze` | guard na řádku/router.use |
| auditCenterRoutes.ts:69 | POST | `/orion/propose-action` | guard na řádku/router.use |
| auditCenterRoutes.ts:106 | GET | `/release-gate` | guard na řádku/router.use |
| auditCenterRoutes.ts:129 | GET | `/findings` | guard na řádku/router.use |
| auditCenterRoutes.ts:159 | GET | `/` | guard na řádku/router.use |
| auditCenterRoutes.ts:187 | GET | `/stats` | guard na řádku/router.use |
| auditCenterRoutes.ts:206 | POST | `/sync` | guard na řádku/router.use |
| auditCenterRoutes.ts:236 | GET | `/:id` | guard na řádku/router.use |
| auditCenterRoutes.ts:257 | GET | `/:id/download` | guard na řádku/router.use |
| auditCenterRoutes.ts:287 | GET | `/:id/pdf` | guard na řádku/router.use |
| auditCenterRoutes.ts:375 | POST | `/:id/share` | guard na řádku/router.use |
| auditCenterRoutes.ts:413 | DELETE | `/shares/:shareId` | guard na řádku/router.use |
| cmsRoutes.ts:60 | GET | `/api/admin/content-export` | guard na řádku/router.use |
| customModuleRoutes.ts:33 | GET | `/admin` | guard na řádku/router.use |
| externalLegalRoutes.ts:42 | GET | `/admin/external-legal/status` | guard na řádku/router.use |
| legalGdprRoutes.ts:138 | POST | `/api/legal/admin/documents` | guard na řádku/router.use |
| legalGdprRoutes.ts:168 | POST | `/api/legal/admin/documents/:slug/version` | guard na řádku/router.use |
| legalGdprRoutes.ts:196 | GET | `/api/legal/admin/audit-logs` | guard na řádku/router.use |
| legalGdprRoutes.ts:378 | GET | `/api/audit` | guard na řádku/router.use |
| legalGdprRoutes.ts:389 | POST | `/api/audit` | bez guardu na řádku — viz allowlist |
| projectControlRoutes.ts:27 | GET | `/overview` | guard na řádku/router.use |
| projectControlRoutes.ts:47 | GET | `/content` | guard na řádku/router.use |
| projectControlRoutes.ts:73 | GET | `/recommendations` | guard na řádku/router.use |
| projectControlRoutes.ts:100 | GET | `/phases` | guard na řádku/router.use |
| projectControlRoutes.ts:121 | GET | `/tasks` | guard na řádku/router.use |
| projectControlRoutes.ts:148 | POST | `/tasks` | guard na řádku/router.use |
| projectControlRoutes.ts:190 | PUT | `/tasks/:id` | guard na řádku/router.use |
| projectControlRoutes.ts:235 | DELETE | `/tasks/:id` | guard na řádku/router.use |
| qaRoutes.ts:18 | GET | `/dashboard` | guard na řádku/router.use |
| qaRoutes.ts:28 | GET | `/ai-orchestrator/status` | guard na řádku/router.use |
| qaRoutes.ts:39 | POST | `/ai-orchestrator/toggle` | guard na řádku/router.use |
| qaRoutes.ts:54 | POST | `/ai-orchestrator/analyze` | guard na řádku/router.use |
| qaRoutes.ts:70 | POST | `/discover` | guard na řádku/router.use |
| qaRoutes.ts:80 | POST | `/run-audit` | guard na řádku/router.use |
| qaRoutes.ts:92 | POST | `/run-incremental-audit` | guard na řádku/router.use |
| qaRoutes.ts:103 | GET | `/registry` | guard na řádku/router.use |
| qaRoutes.ts:114 | GET | `/ai-stats` | guard na řádku/router.use |
| qaRoutes.ts:124 | POST | `/run-ai-analysis` | guard na řádku/router.use |
| qaRoutes.ts:146 | GET | `/runs` | guard na řádku/router.use |
| qaRoutes.ts:156 | GET | `/runs/compare` | guard na řádku/router.use |
| qaRoutes.ts:171 | POST | `/copilot/plan` | guard na řádku/router.use |
| qaRoutes.ts:185 | POST | `/copilot/execute-step` | guard na řádku/router.use |
| qaRoutes.ts:205 | GET | `/knowledge-mirror/status` | guard na řádku/router.use |
| qaRoutes.ts:215 | POST | `/knowledge-mirror/sync` | guard na řádku/router.use |
| qaRoutes.ts:229 | GET | `/knowledge` | guard na řádku/router.use |
| qaRoutes.ts:239 | GET | `/infrastructure-audit` | guard na řádku/router.use |
| qaRoutes.ts:249 | POST | `/infrastructure-audit/run` | guard na řádku/router.use |
| secretVaultRoutes.ts:82 | GET | `/admin/secret-vault` | guard na řádku/router.use |
| secretVaultRoutes.ts:86 | POST | `/admin/secret-vault` | guard na řádku/router.use |
| secretVaultRoutes.ts:95 | POST | `/admin/secret-vault/:id/reveal` | guard na řádku/router.use |
| secretVaultRoutes.ts:99 | DELETE | `/admin/secret-vault/:id` | guard na řádku/router.use |
| secretVaultRoutes.ts:105 | GET | `/admin/secret-vault/catalog` | guard na řádku/router.use |
| secretVaultRoutes.ts:112 | POST | `/admin/secret-vault/migrate-env` | guard na řádku/router.use |
| secretVaultRoutes.ts:121 | POST | `/admin/secret-vault/refresh-config` | guard na řádku/router.use |
| secretVaultRoutes.ts:128 | GET | `/admin/secret-vault/step-up/status` | guard na řádku/router.use |
| secretVaultRoutes.ts:147 | POST | `/admin/secret-vault/step-up/options` | guard na řádku/router.use |
| secretVaultRoutes.ts:165 | POST | `/admin/secret-vault/step-up/verify` | guard na řádku/router.use |
| secretVaultRoutes.ts:200 | POST | `/admin/secret-vault/step-up/totp` | guard na řádku/router.use |
| secretVaultRoutes.ts:229 | POST | `/admin/secret-vault/step-up/lock` | guard na řádku/router.use |
| secretVaultRoutes.ts:238 | POST | `/agent/vault/deposit` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:134 | GET | `/api/admin/esbirka/scheduler/status` | guard na řádku/router.use |
| stateRoutes.ts:144 | GET | `/api/admin/esbirka/audits` | guard na řádku/router.use |
| stateRoutes.ts:155 | GET | `/api/admin/esbirka/laws` | guard na řádku/router.use |
| stateRoutes.ts:165 | GET | `/api/admin/esbirka/laws/:code` | guard na řádku/router.use |
| stateRoutes.ts:490 | GET | `/api/state-admin/health` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:508 | GET | `/api/state-admin/justice/statistics` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:518 | GET | `/api/state-admin/justice/cases` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:528 | GET | `/api/state-admin/csu/demographics` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:548 | GET | `/api/state-admin/csu/nkod` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:549 | GET | `/api/state-admin/nkod/search` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:551 | GET | `/api/state-admin/registries/ovm` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:561 | GET | `/api/state-admin/registries/verify-professional` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:574 | GET | `/api/state-admin/e-legislativa/bills` | bez guardu na řádku — viz allowlist |
| stateRoutes.ts:585 | GET | `/api/state-admin/audits` | guard na řádku/router.use |
| stateRoutes.ts:595 | GET | `/api/admin/state-admin/health` | guard na řádku/router.use |
| stateRoutes.ts:604 | POST | `/api/admin/state-admin/health-check` | guard na řádku/router.use |
| stateRoutes.ts:623 | GET | `/api/admin/state-admin/audits` | guard na řádku/router.use |
## Doplnění 20. 12. 2026 (audit 16)

- `router.route(...)` řetězení v `src/routes/*.ts`: 0 výskytů (ověřeno
  grepem i regresním testem). Test
  `tests/microsoft-oauth-podpis-inventura-route.test.ts` parser pro
  `router.route` obsahuje a hlídá, že budoucí admin cesta touto formou
  bez guardu test shodí; stejně hlídá dynamické (proměnné) cesty
  v admin souborech.
- Čísla 184/172/12 zůstávají STATIC DOCUMENTED, ne živý důkaz;
  E2E s reálnými účty dál NOT_VERIFIED.
- Dynamické cesty: 1 definice `statusRoute(path, ...)` v
  `agentAdminRoutes.ts` s guardem `requireAgent('moderation:write')`
  a 2 konkrétní volání (`PUT /agent/pracovnici/:id/status`,
  `PUT /agent/reviews/:id/status`), která původní řádkový parser
  nepočítal. Po započtení: admin cest 186, z toho 174 s guardem
  a 12 na allowlistu. Test hlídá, že dynamická admin cesta bez
  guardu na řádku shodí regresi.
