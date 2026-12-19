#!/usr/bin/env bash
# Čistá instalace databáze (Audit 01, 4. kolo).
#
# Historický migrační řetězec prisma/migrations NENÍ použitelný od prázdné
# databáze: 20260829_add_audit_finding_model odkazuje na ControlPlaneAction,
# kterou vytváří až následující migrace, UserPreference nevytváří žádná
# migrace a 20261219_push_udalosti mění SofieChatQuestion před jejím
# vytvořením. Staré aplikované migrace se kvůli checksumům produkce nemění.
#
# Bezpečná cesta pro ČISTOU databázi: kanonická baseline 2026-09-09
# (prisma/baselines/20260909_canonical_main/baseline.sql, ověřená od prázdné
# PostgreSQL 16) + migrace, které baseline neobsahuje (AI registry,
# OrionApproval) + prosincové migrace v pořadí závislostí
# (sofie_chat_queue před push_udalosti). Poté se všechny migrace označí
# jako aplikované (migrate resolve --applied) a migrate deploy je no-op.
#
# POZOR: nikdy nespouštět nad existující (produkční) databází. Skript se
# zastaví, pokud databáze není prázdná.
set -euo pipefail

node -e "
import('pg').then(async ({ default: pg }) => {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const { rows } = await pool.query(
    \"SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'\");
  await pool.end();
  if (rows[0].n !== 0) {
    console.error('Databáze není prázdná (' + rows[0].n + ' tabulek), čistá instalace se nespouští.');
    process.exit(1);
  }
});"

apply() {
  echo "== $1"
  npx prisma db execute --file "$1"
}

apply prisma/baselines/20260909_canonical_main/baseline.sql
apply prisma/migrations/20260906_ai_model_registry/migration.sql
apply prisma/migrations/20260907_add_orion_approval/migration.sql

# Prosincové migrace abecedně, jen sofie_chat_queue přesunutá před
# push_udalosti (push mění SofieChatQuestion, kterou queue vytváří).
# Nova migrace 5. kola se NEaplikuje rucne ani jen resolve --applied:
# vykona ji az prisma migrate deploy nize, jako v produkci.
NEW_MIGRATION="20261219_db_p0_antivir_dohody_decimal"
test -f "prisma/migrations/$NEW_MIGRATION/migration.sql"
for dir in $(ls prisma/migrations | grep '^202612' | sort); do
  if [ "$dir" = "$NEW_MIGRATION" ]; then
    continue
  fi
  if [ "$dir" = "20261219_push_udalosti" ]; then
    apply prisma/migrations/20261219_sofie_chat_queue/migration.sql
  fi
  if [ "$dir" = "20261219_sofie_chat_queue" ]; then
    continue
  fi
  apply "prisma/migrations/$dir/migration.sql"
done

# Ledger: všechny migrace v adresáři jsou po čisté instalaci fyzicky
# přítomné, označí se jako aplikované a deploy ověří no-op.
for dir in $(ls prisma/migrations | grep -E '^[0-9]' | sort); do
  if [ "$dir" = "$NEW_MIGRATION" ]; then
    continue
  fi
  npx prisma migrate resolve --applied "$dir"
done
echo "== migrate deploy vykona novou migraci $NEW_MIGRATION =="
npx prisma migrate deploy
node scripts/ci-verify-db-p0.mjs
