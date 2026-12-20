# E2E administrace RBAC — návrh a stav (20. 12. 2026)

## Co je hotové

- `tests/admin-rbac-http.test.ts` — skutečné Express routy a skutečné
  `requireAuth`/`requireRole` přes HTTP (supertest): nepřihlášený 401,
  USER/VOLUNTEER/MODERATOR/CONTENT_MANAGER/LEGAL_EDITOR 403 na QA,
  auditech, testech i analytice, ADMIN projde, experimenty jen
  SUPER_ADMIN+, zablokovaný účet a chybějící MFA odmítnuté.
  Identita a služby jsou v testu nahrazené, produkční DB se nepoužívá.
- `e2e/admin-rbac.spec.ts` — Playwright scénáře přímých URL záložek
  (`?tab=qa`, `?tab=trezor`, `?tab=users`, `?tab=cms`) pro
  CONTENT_MANAGER a ADMIN včetně API statusu z prohlížeče.

## Co chybí k živému E2E (NOT_VERIFIED)

Dedikované testovací účty s hotovým MFA na testovacím prostředí a
proměnné `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`, `E2E_CONTENT_EMAIL`,
`E2E_CONTENT_PASSWORD`, případně `E2E_BASE_URL`. Bez nich spec testy
pravdivě přeskočí (SKIP), což není PASS. Hesla nikdy do repozitáře,
chatu ani Notionu; patří do trezoru/CI secrets.

## Placeholdery nalezené při průchodu portálem

- Admin Copilot vracel vymyšlené QA nálezy, vymyšlené rizikové skóre,
  falešný ticket #991 a simulovaný snapshot. Nově čte poslední
  skutečný QA běh, bez něj hlásí NOT_VERIFIED a ticket vytváří přes
  deduplikační `SynthesisService.createTicket`.
- Veřejná aktivita přičítala simulované návštěvníky a při nulové
  aktivitě vymýšlela počty nástrojů 12/8/6. Nově jen reálné události,
  simulace zůstává oddělená v administraci.
- Pravdivé „Připravujeme“ stavy projektů a fiktivní ukázkový spis
  označený jako vymyšlený zůstávají — nejsou to placeholdery vydávané
  za skutečnost.
