import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  expenseContentKey, expenseDedupeKey, EXPENSE_DEDUPE_WINDOW_MS,
  isExpenseWithinDedupeWindow,
} from '../src/services/coparent/dedupe';
import { applyJudgmentSetupToSpace } from '../src/services/coparent/judgmentSetup';
import { CoParentService } from '../src/services/coparentService';
import { setPrismaClientForTest } from '../src/db/prisma';

// Mezery auditora (20. 12. 2026): souběžný import rozsudku končil
// P2002 jako 500 a duplicita výdajů stála jen na findFirst (souběh
// prošel dvakrát). Nově: import P2002 -> 409, výdaj unikátní
// dedupeKey v DB. Runtime proti živé DB NOT_VERIFIED, tady fake delegáty.

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('expenseDedupeKey: okno, normalizace a částka rozhodují', () => {
  const t0 = new Date(Math.floor(Date.now() / EXPENSE_DEDUPE_WINDOW_MS)
    * EXPENSE_DEDUPE_WINDOW_MS + 1000);
  const sameWindow = new Date(t0.getTime() + 30 * 1000);
  const nextWindow = new Date(t0.getTime() + EXPENSE_DEDUPE_WINDOW_MS);
  const key = expenseDedupeKey('s1', 'u1', 'Boty', 900, 'CZK', t0);
  assert.match(key, /^[0-9a-f]{64}$/);
  // Dvojí odeslání ve stejném okně: stejný klíč i přes jiný zápis.
  assert.equal(key, expenseDedupeKey('s1', 'u1', ' boty ', 900.0, 'czk', sameWindow));
  // Bucketový klíč se na hranici mění; právě proto o duplicitě nesmí
  // rozhodovat sám. Obsahový lock klíč je přes hranici stejný.
  assert.notEqual(key, expenseDedupeKey('s1', 'u1', 'Boty', 900, 'CZK', nextWindow));
  assert.equal(
    expenseContentKey('s1', 'u1', 'Boty', 900, 'CZK'),
    expenseContentKey('s1', 'u1', ' boty ', 900.0, 'czk'));
  // Klouzavé okno: 119999 ms je duplicita, přesně 120000 ms už ne.
  assert.equal(isExpenseWithinDedupeWindow(t0,
    new Date(t0.getTime() + EXPENSE_DEDUPE_WINDOW_MS - 1)), true);
  assert.equal(isExpenseWithinDedupeWindow(t0,
    new Date(t0.getTime() + EXPENSE_DEDUPE_WINDOW_MS)), false);
  // Jiný autor, prostor nebo částka nejsou duplicita.
  assert.notEqual(key, expenseDedupeKey('s1', 'u2', 'Boty', 900, 'CZK', t0));
  assert.notEqual(key, expenseDedupeKey('s2', 'u1', 'Boty', 900, 'CZK', t0));
  assert.notEqual(key, expenseDedupeKey('s1', 'u1', 'Boty', 901, 'CZK', t0));
});

test('schéma a migrace: CoParentExpense.dedupeKey unikátní', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /model CoParentExpense \{[^}]*dedupeKey\s+String\?\s+@unique/s);
  const migration = read(
    'prisma/migrations/20261220_coparent_vydaj_dedupe/migration.sql');
  assert.match(migration, /ALTER TABLE "CoParentExpense" ADD COLUMN "dedupeKey" TEXT/);
  assert.match(migration,
    /CREATE UNIQUE INDEX "CoParentExpense_dedupeKey_key" ON "CoParentExpense"\("dedupeKey"\)/);
  assert.doesNotMatch(migration, /DELETE|DROP TABLE/);
});

function fakeExpenseDb(
  createImpl: (data: any) => Promise<any>,
  clock: Date[] = [new Date()],
) {
  const created: any[] = [];
  const locks: string[] = [];
  let txChain: Promise<unknown> = Promise.resolve();
  const db: any = {
    coParentSpace: {
      findUnique: async () => ({ id: 'space-1', ownerId: 'owner-1' }),
    },
    coParentMember: {
      findFirst: async () => null,
      findMany: async () => [],
    },
    coParentExpense: {
      findMany: async ({ where }: any) => created.filter((row) =>
        row.spaceId === where.spaceId && row.createdBy === where.createdBy
        && row.currency === where.currency && row.status === where.status
        && row.createdAt > where.createdAt.gt),
      create: async ({ data }: any) => {
        const row = await createImpl(data);
        created.push(row);
        return row;
      },
    },
    coParentAuditLog: { create: async ({ data }: any) => ({ id: 'log-1', ...data }) },
  };
  // Fake transakce serializuje stejně jako pg_advisory_xact_lock:
  // druhý callback začne až po doběhnutí prvního.
  db.$transaction = (cb: any) => {
    const run = txChain.then(() => cb({
      ...db,
      $executeRaw: async (_strings: any, lockKey: string) => {
        locks.push(lockKey);
        return 1;
      },
      $queryRaw: async () => [{ now: clock.length > 1 ? clock.shift() : clock[0] }],
    }));
    txChain = run.catch(() => undefined);
    return run;
  };
  return { db, created, locks };
}

test('createExpense nastavuje dedupeKey', async () => {
  const fake = fakeExpenseDb(async (data) => ({ id: 'exp-1', createdAt: new Date(), ...data }));
  setPrismaClientForTest(fake.db);
  const expense: any = await CoParentService.createExpense(
    'space-1', 'owner-1', { title: 'Boty', amount: 900 });
  assert.match(expense.dedupeKey, /^[0-9a-f]{64}$/);
  assert.equal(fake.created[0].dedupeKey, expense.dedupeKey);
});

test('createExpense: souběžný duplikát P2002 je 409, ne 500', async () => {
  const fake = fakeExpenseDb(async () => {
    const e: any = new Error('Unique constraint failed');
    e.code = 'P2002';
    throw e;
  });
  setPrismaClientForTest(fake.db);
  await assert.rejects(
    () => CoParentService.createExpense('space-1', 'owner-1', { title: 'Boty', amount: 900 }),
    (e: any) => e.statusCode === 409 && /Stejný výdaj už byl právě zaznamenán/.test(e.message),
  );
});

test('createExpense: souběh přes hranici bucketu je jedna duplicita', async () => {
  const boundary = Math.ceil(Date.now() / EXPENSE_DEDUPE_WINDOW_MS)
    * EXPENSE_DEDUPE_WINDOW_MS;
  const fake = fakeExpenseDb(
    async (data) => ({ id: `exp-${fake.created.length + 1}`, ...data }),
    [new Date(boundary - 1), new Date(boundary + 1)],
  );
  setPrismaClientForTest(fake.db);
  const results = await Promise.allSettled([
    CoParentService.createExpense('space-1', 'owner-1', { title: 'Boty', amount: 900 }),
    CoParentService.createExpense('space-1', 'owner-1', { title: ' boty ', amount: 900 }),
  ]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  const rejected = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
  assert.equal(rejected.reason.statusCode, 409);
  assert.equal(fake.created.length, 1);
  assert.equal(fake.locks.length, 2);
  assert.equal(fake.locks[0], fake.locks[1]);
});

test('createExpense: přesně po dvou minutách stejný výdaj projde', async () => {
  const t0 = new Date('2026-12-20T00:00:00.000Z');
  const fake = fakeExpenseDb(
    async (data) => ({ id: `exp-${fake.created.length + 1}`, ...data }),
    [t0, new Date(t0.getTime() + EXPENSE_DEDUPE_WINDOW_MS - 1),
      new Date(t0.getTime() + EXPENSE_DEDUPE_WINDOW_MS)],
  );
  setPrismaClientForTest(fake.db);
  await CoParentService.createExpense('space-1', 'owner-1', { title: 'Boty', amount: 900 });
  await assert.rejects(
    () => CoParentService.createExpense('space-1', 'owner-1', { title: 'BOTY', amount: 900 }),
    (e: any) => e.statusCode === 409,
  );
  const later: any = await CoParentService.createExpense(
    'space-1', 'owner-1', { title: 'Boty', amount: 900 });
  assert.equal(later.id, 'exp-2');
  assert.equal(fake.created.length, 2);
});

test('createExpense: atomické klouzavé okno je v kódu, ne pevný bucket', () => {
  const service = read('src/services/coparentService.ts');
  assert.match(service, /pg_advisory_xact_lock\(hashtextextended\(\$\{contentKey\}, 0\)\)/);
  assert.match(service, /clock_timestamp\(\) AS now/);
  assert.match(service, /createdAt: \{ gt: expenseDuplicateCutoff\(now\) \}/);
  assert.doesNotMatch(service, /createdAt: \{ gte: new Date\(Date\.now\(\) - 2 \* 60 \* 1000\) \}/);
});

test('import rozsudku: P2002 ze souběhu je 409, jiná chyba projde', async () => {
  const conflictClient: any = {
    coParentChild: {
      findMany: async () => [],
      create: async () => {
        const e: any = new Error('Unique constraint failed');
        e.code = 'P2002';
        throw e;
      },
    },
  };
  await assert.rejects(
    () => applyJudgmentSetupToSpace(conflictClient, 'space-1', 'user-1',
      { childName: 'Jan Novák' }),
    (e: any) => e.statusCode === 409 && /právě importuje nebo už byl importován/.test(e.message),
  );

  const brokenClient: any = {
    coParentChild: {
      findMany: async () => { throw new Error('spojení spadlo'); },
    },
  };
  await assert.rejects(
    () => applyJudgmentSetupToSpace(brokenClient, 'space-1', 'user-1',
      { childName: 'Jan Novák' }),
    /spojení spadlo/,
  );
});
