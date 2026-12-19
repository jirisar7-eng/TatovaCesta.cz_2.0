// Overeni nove migrace na ciste DB (Audit 01, 5. kolo). Synteticka data,
// po testu uklid. Kazda kontrola tiskne PASS, selhani shodi CI.
import pg from 'pg';

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
let checks = 0;
function pass(name) { checks += 1; console.log(`PASS ${name}`); }
function assert(cond, name) { if (!cond) throw new Error(`FAIL ${name}`); pass(name); }

try {
  const { rows: mig } = await pool.query(
    `SELECT finished_at FROM "_prisma_migrations" WHERE migration_name = $1`,
    ['20261219_db_p0_antivir_dohody_decimal']);
  assert(mig.length === 1 && mig[0].finished_at, 'nova migrace vykonana pres migrate deploy (ledger finished_at)');

  const { rows: defs } = await pool.query(
    `SELECT table_name, column_default FROM information_schema.columns
     WHERE table_schema='public' AND column_name='scanStatus'
       AND table_name IN ('CaseDocument','Judgment') ORDER BY table_name`);
  assert(defs.length === 2 && defs.every(r => String(r.column_default).includes('NOT_SCANNED')),
    'scanStatus default NOT_SCANNED na CaseDocument i Judgment');

  const { rows: cons } = await pool.query(
    `SELECT conname FROM pg_constraint WHERE conname IN
     ('CoParentAgreement_supersedesId_fkey','CoParentAgreement_version_positive')`);
  assert(cons.length === 2, 'FK supersedesId a CHECK version>=1 existuji');
  const { rows: idx } = await pool.query(
    `SELECT indexname FROM pg_indexes WHERE indexname IN
     ('CoParentAgreement_supersedesId_key','CoParentAgreement_spaceId_title_version_key')`);
  assert(idx.length === 2, 'unikatni indexy supersedesId a (spaceId,title,version) existuji');

  // Historicka ACCEPTED dohoda bez acceptedAt: migrace ho nesmi vymyslet.
  await pool.query(
    `INSERT INTO "CoParentAgreement" (id,title,content,status,version,"createdAt","updatedAt")
     VALUES ('ci-hist','CI dohoda','obsah','ACCEPTED',1,now(),now())`);
  const { rows: hist } = await pool.query(
    `SELECT "acceptedAt" FROM "CoParentAgreement" WHERE id='ci-hist'`);
  assert(hist[0].acceptedAt === null, 'historicky acceptedAt zustava NULL');

  // FK: revize na neexistujici dohodu musi selhat.
  let fkFailed = false;
  try {
    await pool.query(
      `INSERT INTO "CoParentAgreement" (id,title,content,status,version,"supersedesId","createdAt","updatedAt")
       VALUES ('ci-bad','CI dohoda','obsah2','PROPOSED',2,'neexistuje',now(),now())`);
  } catch { fkFailed = true; }
  assert(fkFailed, 'FK odmitne supersedesId na neexistujici dohodu');

  await pool.query(
    `INSERT INTO "CoParentAgreement" (id,title,content,status,version,"supersedesId","createdAt","updatedAt")
     VALUES ('ci-rev','CI dohoda','obsah2','PROPOSED',2,'ci-hist',now(),now())`);
  let uniqFailed = false;
  try {
    await pool.query(
      `INSERT INTO "CoParentAgreement" (id,title,content,status,version,"supersedesId","createdAt","updatedAt")
       VALUES ('ci-rev2','CI dohoda','obsah3','PROPOSED',2,'ci-hist',now(),now())`);
  } catch { uniqFailed = true; }
  assert(uniqFailed, 'unikatni supersedesId odmitne druhou revizi teze dohody');

  await pool.query(`DELETE FROM "CoParentAgreement" WHERE id IN ('ci-rev','ci-hist')`);
  console.log(`Vsechny kontroly nove migrace PASS (${checks}/${checks}).`);
} finally {
  await pool.end();
}
