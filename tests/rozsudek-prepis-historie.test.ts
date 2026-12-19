import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { cleanChildName, displayChildName } from '../src/services/coparent/childName';
import { buildAgreementContent, formatAgreementContent } from '../src/services/coparent/agreementText';
import { applyJudgmentSetupToSpace } from '../src/services/coparent/judgmentSetup';

// Nový rozsudek přepíše aktuální údaje, původní zůstane v historii
// (19. 12. 2026). Všechna jména jsou syntetická.

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('jméno dítěte nikdy neobsahuje větu z výroku', () => {
  assert.deepStrictEqual(
    cleanChildName('Jan Novák, Jan se svěřuje do společné péče rodičů tak'),
    { firstName: 'Jan', lastName: 'Novák', fullName: 'Jan Novák' },
  );
  assert.strictEqual(cleanChildName('Jan Novák se svěřuje do společné péče rodičů').fullName, 'Jan Novák');
  assert.strictEqual(cleanChildName('Anna Marie Svobodová').fullName, 'Anna Marie Svobodová');
  assert.strictEqual(cleanChildName('Eva Dvořáková-Nováková').fullName, 'Eva Dvořáková-Nováková');
  assert.strictEqual(cleanChildName('Jan Novák nar. 1. 1. 2020').fullName, 'Jan Novák');
});

test('starší špatná data se zobrazí jen jako jména dětí', () => {
  assert.strictEqual(
    displayChildName({ firstName: 'Jan', lastName: 'Novák, Jan se svěřuje do společné péče rodičů tak' }),
    'Jan Novák',
  );
  const shown = formatAgreementContent('Dítě: Jan Novák, Jan se svěřuje do společné péče rodičů tak\nTyp péče: JOINT');
  assert.match(shown, /Dítě: Jan Novák\n/);
  assert.ok(!shown.includes('svěřuje'), shown);
  for (const ui of [
    'src/pages/portal/coparent/OverviewSection.tsx',
    'src/pages/portal/coparent/ChildrenCalendarSection.tsx',
    'src/pages/portal/coparent/SettingsSection.tsx',
    'src/pages/portal/coparent/DocumentsItemsDailySection.tsx',
  ]) {
    assert.match(read(ui), /displayChildName\(/, ui);
  }
});

test('text dohody nese čisté jméno a od kdy platí', () => {
  const content = buildAgreementContent({
    childName: 'Jan Novák, Jan se svěřuje do společné péče rodičů tak',
    custodyType: 'JOINT',
    judgmentDate: '2026-01-15',
    effectiveDate: '2026-02-01',
  });
  assert.match(content, /Dítě: Jan Novák/);
  assert.ok(!content.includes('svěřuje'), content);
  assert.match(content, /Platí od \(právní moc\): 2026-02-01/);
});

// --- In-memory náhrada Prisma delegátů pro import do prostoru ---
function fakeClient() {
  const store: Record<string, any[]> = {
    coParentChild: [], coParentHandover: [], coParentExpense: [],
    coParentAgreement: [], coParentEvent: [],
  };
  let seq = 0;
  const match = (row: any, where: any = {}): boolean => Object.entries(where).every(([k, v]: any) => {
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      if ('in' in v) return v.in.includes(row[k]);
      if ('startsWith' in v) return String(row[k] || '').startsWith(v.startsWith);
      if ('gte' in v) return new Date(row[k]) >= v.gte;
      return true;
    }
    return row[k] === v;
  });
  const delegate = (rows: any[]) => ({
    findMany: async ({ where }: any = {}) => rows.filter((r) => match(r, where)),
    create: async ({ data }: any) => { const r = { id: `id-${++seq}`, createdAt: new Date(), ...data }; rows.push(r); return r; },
    update: async ({ where, data }: any) => {
      const r = rows.find((x) => x.id === where.id); Object.assign(r, data); return r;
    },
    updateMany: async ({ where, data }: any) => {
      let count = 0;
      for (const r of rows) if (match(r, where)) { Object.assign(r, data); count++; }
      return { count };
    },
    deleteMany: async ({ where }: any) => {
      let count = 0;
      for (let i = rows.length - 1; i >= 0; i--) if (match(rows[i], where)) { rows.splice(i, 1); count++; }
      return { count };
    },
  });
  const client: any = {};
  for (const key of Object.keys(store)) client[key] = delegate(store[key]);
  return { client, store };
}

const judgment = (over: any = {}) => ({
  childName: 'Jan Novák, Jan se svěřuje do společné péče rodičů tak',
  childBirthDate: '2020-01-01',
  custodyType: 'JOINT',
  scheduleType: 'EVEN_ODD_WEEKS',
  evenWeek: { summary: 'od pondělí 8:45 do úterý 15:30' },
  oddWeek: { summary: 'od středy 8:45 do čtvrtka 15:30' },
  handoverLocation: 'U školy',
  handoverTime: '08:45',
  alimonyAmount: 3000,
  alimonyDueDate: 15,
  judgmentDate: '2025-06-01',
  ...over,
});

test('druhý import přepíše aktuální údaje a původní nechá v historii', async () => {
  const { client, store } = fakeClient();
  await applyJudgmentSetupToSpace(client, 'space-1', 'user-1', judgment());
  const firstEvents = store.coParentEvent.length;
  assert.ok(firstEvents > 0, 'události péče vznikly');

  await applyJudgmentSetupToSpace(client, 'space-1', 'user-1', judgment({
    custodyType: 'SHARED',
    alimonyAmount: 4500,
    judgmentDate: '2026-12-01',
    effectiveDate: '2026-12-10',
  }));

  // Žádné duplicitní dítě, jméno čisté, poznámka přepsaná novým režimem.
  assert.strictEqual(store.coParentChild.length, 1);
  assert.strictEqual(displayChildName(store.coParentChild[0]), 'Jan Novák');
  assert.match(store.coParentChild[0].notes, /Střídavá péče/);

  // Dohody: jedna aktuální, jedna v historii, žádná smazaná.
  assert.strictEqual(store.coParentAgreement.length, 2);
  const current = store.coParentAgreement.filter((a) => a.status === 'ACCEPTED');
  const history = store.coParentAgreement.filter((a) => a.status === 'SUPERSEDED');
  assert.strictEqual(current.length, 1);
  assert.strictEqual(history.length, 1);
  assert.match(current[0].content, /Platí od \(právní moc\): 2026-12-10/);
  assert.match(history[0].content, /Platí od \(datum rozsudku\/dohody\): 2025-06-01/);

  // Výživné: aktuální 4 500, původní 3 000 v historii.
  const alimony = store.coParentExpense.filter((e) => e.category === 'ALIMONY');
  assert.strictEqual(alimony.length, 2);
  assert.strictEqual(alimony.find((e) => e.status === 'APPROVED')?.amount, 4500);
  assert.strictEqual(alimony.find((e) => e.status === 'SUPERSEDED')?.amount, 3000);

  // Budoucí události péče se neduplikují.
  assert.strictEqual(store.coParentEvent.length, firstEvents);
});

test('import bez výživného staré výživné nemaže', async () => {
  const { client, store } = fakeClient();
  await applyJudgmentSetupToSpace(client, 'space-1', 'user-1', judgment());
  await applyJudgmentSetupToSpace(client, 'space-1', 'user-1', judgment({ alimonyAmount: null }));
  const approved = store.coParentExpense.filter((e) => e.status === 'APPROVED');
  assert.strictEqual(approved.length, 1);
  assert.strictEqual(approved[0].amount, 3000);
});

test('Můj případ i CoParent používají stejnou logiku a historii', () => {
  const judgmentCase = read('src/services/clientCase/judgment.ts');
  assert.match(judgmentCase, /applyJudgmentSetupToSpace\(tx, space\.id/);
  assert.match(judgmentCase, /tx\.judgment\.updateMany\([\s\S]*?SUPERSEDED/);
  assert.match(judgmentCase, /tx\.financialObligation\.updateMany/);
  assert.match(judgmentCase, /status: 'ARCHIVED', endDate: new Date\(\)/);
  assert.ok(!judgmentCase.includes("data: { status: 'DRAFT' }"), 'starý plán nesmí degradovat na koncept');
  const ui = read('src/pages/portal/coparent/AgreementsMessagesSection.tsx');
  assert.match(ui, /Nahrazená dohoda \(historie\)/);
  assert.match(ui, /Aktuálně platná dohoda/);
  assert.match(read('src/config/userManual.ts'), /původní rozsudky a dohody se nemaží/i);
});
