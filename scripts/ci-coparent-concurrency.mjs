// Audit 01, provozní podmínky: souběžné testy proti skutečné PostgreSQL.
// Běží v CI (job db) po `prisma migrate deploy` na čisté databázi.
// Ověřuje na úrovni databáze totéž, co aplikace slibuje:
//  1. Atomický claim pozvánky (PENDING + expiresAt > now) vyhraje právě jeden
//     ze souběžných pokusů; expirovaná pozvánka nevyhraje nikdy.
//  2. Stejné ruční předání (unikátní dedupeKey) uloží právě jeden zápis,
//     druhý skončí unique violation (v aplikaci P2002 -> 409).
// Žádná produkční data ani tajemství: syntetický uživatel a prostor.
import pg from 'pg';
import { randomUUID, createHash } from 'crypto';

const url = process.env.DATABASE_URL;
if (!url) { console.error('DATABASE_URL chybí'); process.exit(1); }
const pool = new pg.Pool({ connectionString: url, max: 8 });
let failures = 0;
let checks = 0;
console.log('SOUBEZNE TESTY COPARENTU: skript spusten');
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  checks++;
  if (!ok) failures++;
};

const userId = randomUUID();
const spaceId = randomUUID();
const inviteId = randomUUID();
const expiredId = randomUUID();
const codeHash = createHash('sha256').update('ci-test-code').digest('hex');
const expiredHash = createHash('sha256').update('ci-expired-code').digest('hex');

try {
  await pool.query(
    `INSERT INTO "User" (id, email, name, "totpBackupCodes", "updatedAt")
     VALUES ($1, $2, 'CI Test', '{}', now())`,
    [userId, `ci-${userId}@example.invalid`]);
  await pool.query(
    `INSERT INTO "CoParentSpace" (id, title, "ownerId", "updatedAt")
     VALUES ($1, 'CI prostor', $2, now())`, [spaceId, userId]);
  await pool.query(
    `INSERT INTO "CoParentInvite" (id, "spaceId", "invitedBy", email, role, "codeHash", status, "expiresAt")
     VALUES ($1, $2, $3, 'pozvany@example.invalid', 'PARENT', $4, 'PENDING', now() + interval '48 hours')`,
    [inviteId, spaceId, userId, codeHash]);
  await pool.query(
    `INSERT INTO "CoParentInvite" (id, "spaceId", "invitedBy", email, role, "codeHash", status, "expiresAt")
     VALUES ($1, $2, $3, 'expirovany@example.invalid', 'PARENT', $4, 'PENDING', now() - interval '1 hour')`,
    [expiredId, spaceId, userId, expiredHash]);

  // 1) Souběžný claim téže pozvánky: přesně jeden vítěz.
  const claim = () => pool.query(
    `UPDATE "CoParentInvite" SET status = 'ACCEPTED'
     WHERE id = $1 AND status = 'PENDING' AND "expiresAt" > now()`, [inviteId]);
  const results = await Promise.all([claim(), claim(), claim(), claim()]);
  const winners = results.reduce((n, r) => n + r.rowCount, 0);
  check('souběžné přijetí pozvánky: právě jeden vítěz', winners === 1, `vítězů=${winners}`);

  // Opakované použití přijaté pozvánky nesmí projít.
  const reuse = await claim();
  check('opětovné použití přijaté pozvánky zamítnuto', reuse.rowCount === 0);

  // 2) Expirovaná pozvánka: claim uvnitř podmínky expiresAt > now.
  const expired = await pool.query(
    `UPDATE "CoParentInvite" SET status = 'ACCEPTED'
     WHERE id = $1 AND status = 'PENDING' AND "expiresAt" > now()`, [expiredId]);
  check('expirovaná pozvánka nelze přijmout', expired.rowCount === 0);

  // 3) Souběžné stejné ruční předání: unikátní dedupeKey pustí jeden zápis.
  const scheduledAt = new Date(Date.now() + 86400000).toISOString();
  const dedupeKey = createHash('sha256')
    .update(`${spaceId}|${scheduledAt}|CI místo|SCHEDULED`).digest('hex');
  const insertHandover = () => pool.query(
    `INSERT INTO "CoParentHandover" (id, "spaceId", "scheduledAt", location, status, "dedupeKey", "updatedAt")
     VALUES ($1, $2, $3, 'CI místo', 'SCHEDULED', $4, now())`,
    [randomUUID(), spaceId, scheduledAt, dedupeKey])
    .then(() => 'ok')
    .catch((e) => (e.code === '23505' ? 'unique' : `chyba:${e.code}`));
  const handovers = await Promise.all([insertHandover(), insertHandover(), insertHandover()]);
  check('souběžné stejné předání: jeden zápis, ostatní unique violation',
    handovers.filter((h) => h === 'ok').length === 1 &&
    handovers.filter((h) => h === 'unique').length === 2,
    handovers.join(','));
} finally {
  await pool.query(`DELETE FROM "CoParentSpace" WHERE id = $1`, [spaceId]).catch(() => {});
  await pool.query(`DELETE FROM "User" WHERE id = $1`, [userId]).catch(() => {});
  await pool.end();
}
if (failures) { console.error(`${failures} kontrol selhalo`); process.exit(1); }
if (checks !== 4) { console.error(`Ocekavany 4 kontroly, probehlo ${checks}`); process.exit(1); }
console.log('Vsechny soubezne kontroly PASS (4/4)');
