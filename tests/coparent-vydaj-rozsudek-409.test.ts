import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { expenseDedupeKey, EXPENSE_DEDUPE_WINDOW_MS } from '../src/services/coparent/dedupe';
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
  // Pozdější stejný výdaj (měsíční platba) má jiný klíč a projde.
  assert.notEqual(key, expenseDedupeKey('s1', 'u1', 'Boty', 900, 'CZK', nextWindow));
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

function fakeExpenseDb(createImpl: (data: any) => Promise<any>) {
  const created: any[] = [];
  const db: any = {
    coParentSpace: {
      findUnique: async () => ({ id: 'space-1', ownerId: 'owner-1' }),
    },
    coParentMember: {
      findFirst: async () => null,
      findMany: async () => [],
    },
    coParentExpense: {
      findFirst: async () => null,
      create: async ({ data }: any) => {
        const row = await createImpl(data);
        created.push(row);
        return row;
      },
    },
    coParentAuditLog: { create: async ({ data }: any) => ({ id: 'log-1', ...data }) },
  };
  return { db, created };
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
