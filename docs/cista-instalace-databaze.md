# Čistá instalace databáze

Audit 01, 4. kolo (19. 12. 2026). CI běh 50536361661: job build PASS
celý, job DB FAIL na migracích od prázdné databáze.

## Proč historický řetězec od prázdné DB nefunguje

- `20260829_add_audit_finding_model` přidává cizí klíč na
  `ControlPlaneAction`, kterou vytváří až následující migrace
  `20260829_add_control_plane_models` (abecední pořadí).
- Tabulku `UserPreference` nevytváří žádná migrace (v produkci vznikla
  mimo migrační řetězec), prosincové migrace ji jen upravují.
- `20261219_push_udalosti` upravuje `SofieChatQuestion`, kterou vytváří
  až `20261219_sofie_chat_queue` (abecední pořadí).

Staré aplikované migrace se nemění: změna by rozbila checksumy
v produkčním ledgeru `_prisma_migrations`.

## Bezpečná cesta pro čistou databázi

`scripts/ci-clean-db.sh` (jen nad prázdnou DB, jinak se zastaví):

1. Kanonická baseline `prisma/baselines/20260909_canonical_main/baseline.sql`
   (139 tabulek, ověřená od prázdné PostgreSQL 16, viz její README).
2. Migrace, které baseline neobsahuje: `20260906_ai_model_registry`,
   `20260907_add_orion_approval`.
3. Prosincové migrace abecedně, jen `20261219_sofie_chat_queue`
   přesunutá před `20261219_push_udalosti`.
4. Všechny migrace se označí jako aplikované
   (`prisma migrate resolve --applied`) a `prisma migrate deploy`
   ověří no-op.

Produkce se tím nemění: skript se nad neprázdnou databází nespustí
a produkční nasazení dál používá `prisma migrate deploy` nad
existujícím ledgerem. Plný baseline cutover produkce (squash historie)
vyžaduje samostatné schválení a reconciliaci, viz
`docs/audit/MIGRATION_CHAIN_REPAIR_STAGE1_2026-09-09.md`.
