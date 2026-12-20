import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Audit 01, 4. kolo: historický migrační řetězec není použitelný od prázdné
// DB (AuditFinding před ControlPlane, UserPreference bez migrace,
// push_udalosti před sofie_chat_queue). Čistá instalace jde přes baseline
// skript scripts/ci-clean-db.sh; tento test staticky ověří, že v jeho
// pořadí každá odkazovaná tabulka už existuje a výsledek pokrývá schéma.
const read = (f: string) => fs.readFileSync(f, 'utf8');

function cleanOrder(): string[] {
  const dec = fs.readdirSync('prisma/migrations')
    .filter((d) => d.startsWith('202612')).sort();
  const files = [
    'prisma/baselines/20260909_canonical_main/baseline.sql',
    'prisma/migrations/20260906_ai_model_registry/migration.sql',
    'prisma/migrations/20260907_add_orion_approval/migration.sql',
  ];
  for (const dir of dec) {
    if (dir === '20261219_push_udalosti') {
      files.push('prisma/migrations/20261219_sofie_chat_queue/migration.sql');
    }
    if (dir === '20261219_sofie_chat_queue') continue;
    files.push(`prisma/migrations/${dir}/migration.sql`);
  }
  return files;
}

test('čistá instalace: žádné odkazy na dosud nevytvořené tabulky', () => {
  const created = new Set<string>();
  const missing: string[] = [];
  for (const file of cleanOrder()) {
    for (const stmt of read(file).split(';')) {
      for (const m of stmt.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?"([^"]+)"/g)) {
        created.add(m[1]);
      }
      const refs = [
        ...stmt.matchAll(/ALTER TABLE (?:IF EXISTS )?(?:ONLY )?"([^"]+)"/g),
        ...stmt.matchAll(/REFERENCES "([^"]+)"/g),
        ...stmt.matchAll(/CREATE (?:UNIQUE )?INDEX (?:IF NOT EXISTS )?.*? ON "([^"]+)"/gs),
        ...stmt.matchAll(/(?:INSERT INTO|UPDATE|DELETE FROM) "([^"]+)"/g),
      ];
      for (const m of refs) {
        if (!created.has(m[1])) missing.push(`${file}: ${m[1]}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('čistá instalace pokrývá všechny modely schématu', () => {
  const schema = read('prisma/schema.prisma');
  const models = [...schema.matchAll(/^model (\w+) \{/gm)].map((m) => m[1]);
  const created = new Set<string>();
  for (const file of cleanOrder()) {
    for (const m of read(file).matchAll(/CREATE TABLE (?:IF NOT EXISTS )?"([^"]+)"/g)) {
      created.add(m[1]);
    }
  }
  assert.deepEqual(models.filter((m) => !created.has(m)), []);
});

test('skript čisté instalace má pojistku proti neprázdné DB', () => {
  const script = read('scripts/ci-clean-db.sh');
  assert.match(script, /Databáze není prázdná/);
  assert.match(script, /migrate resolve --applied/);
  assert.match(script, /migrate deploy/);
});

test('CI: souběžné testy běží v témže kroku jako čistá instalace, bez podmínky', () => {
  const ci = read('.github/workflows/ci.yml');
  assert.doesNotMatch(ci, /^\s+if:/m);
  const step = ci.slice(ci.indexOf('Cista instalace DB a soubezne testy'));
  assert.match(step, /bash scripts\/ci-clean-db\.sh/);
  assert.match(step, /node scripts\/ci-coparent-concurrency\.mjs/);
  assert.match(step, /grep -q '\^Vsechny soubezne kontroly PASS'/);
  assert.ok(fs.existsSync('scripts/ci-coparent-concurrency.mjs'));
  const script = read('scripts/ci-coparent-concurrency.mjs');
  assert.match(script, /checks !== 6/);
  assert.match(script, /pg_advisory_xact_lock\(hashtextextended/);
  assert.match(script, /souběžný výdaj přes hranici bucketu/);
  assert.match(script, /stejný výdaj po dvou minutách projde/);
});
