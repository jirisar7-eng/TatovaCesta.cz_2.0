import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  generateCareEvents,
  generateScheduledHandovers,
} from '../src/services/care/careEventsFromJudgment';
import { applyJudgmentSetupToSpace } from '../src/services/coparent/judgmentSetup';

// Naplánovaná předání z rozvrhu (19. 12. 2026): dřív import zakládal
// předání na „dnes + 3 dny“ v čase importu, takže v deníku viselo
// nesmyslné datum. Nově jen z rozvrhu, do budoucna, bez duplicit.

const read = (p: string) => fs.readFileSync(p, 'utf8');

// Pondělí 21. 12. 2026 je lichý týden (ISO týden 52? ověří generátor sám);
// testy proto kontrolují vlastnosti, ne konkrétní paritu.
const FROM = new Date(2026, 11, 19, 12, 0, 0); // sobota 19. 12. 2026 poledne

const data = (over: any = {}) => ({
  childName: 'Jan Novák',
  custodyType: 'JOINT',
  scheduleType: 'EVEN_ODD_WEEKS',
  evenWeek: { summary: 'od pondělí 8:45 do úterý 15:30' },
  oddWeek: { summary: 'v pondělí, středu a pátek vždy od 8:45 do 15:30' },
  handoverLocation: 'U školy',
  handoverTime: '08:45',
  ...over,
});

test('předání vznikají ze začátků a konců intervalů, jen budoucí', () => {
  const handovers = generateScheduledHandovers(data(), FROM, 28);
  assert.ok(handovers.length >= 8, `málo předání: ${handovers.length}`);
  for (const h of handovers) {
    assert.ok(h.scheduledAt > FROM, `minulé předání ${h.scheduledAt}`);
    assert.ok(
      ['08:45', '15:30'].includes(
        `${String(h.scheduledAt.getHours()).padStart(2, '0')}:${String(h.scheduledAt.getMinutes()).padStart(2, '0')}`,
      ),
      `čas mimo rozvrh: ${h.scheduledAt}`,
    );
    assert.strictEqual(h.location, 'U školy');
    assert.match(h.notes, /^Předání podle rozvrhu z rozsudku\/dohody: (začátek|konec) péče \((sudý|lichý) týden\)\./);
  }
  const times = handovers.map((h) => h.scheduledAt.getTime());
  assert.strictEqual(new Set(times).size, times.length, 'duplicitní předání');
  assert.deepStrictEqual(times, [...times].sort((a, b) => a - b), 'nejsou seřazená');
});

test('bez rozvrhu se datum předání nevymýšlí', () => {
  assert.deepStrictEqual(
    generateScheduledHandovers({ childName: 'Jan Novák', custodyType: 'JOINT' }, FROM),
    [],
  );
  assert.deepStrictEqual(
    generateScheduledHandovers(data({ evenWeek: null, oddWeek: null, handoverDay: null }), FROM),
    [],
  );
});

test('týdenní předání z dne a času výroku', () => {
  const handovers = generateScheduledHandovers(
    { handoverDay: 'pátek', handoverTime: '16:00', handoverLocation: 'U školy' },
    FROM,
    21,
  );
  assert.strictEqual(handovers.length, 3);
  for (const h of handovers) {
    assert.strictEqual(h.scheduledAt.getDay(), 5, 'není pátek');
    assert.strictEqual(h.scheduledAt.getHours(), 16);
    assert.ok(h.scheduledAt > FROM);
  }
});

test('dnešní už začalý interval nevytvoří minulou událost ani předání', () => {
  const mondayMorning = new Date(2026, 11, 21, 10, 0, 0); // pondělí 10:00
  const events = generateCareEvents(data(), mondayMorning, 14);
  for (const e of events) assert.ok(e.startDate > mondayMorning, `minulá událost ${e.startDate}`);
  const handovers = generateScheduledHandovers(data(), mondayMorning, 14);
  for (const h of handovers) assert.ok(h.scheduledAt > mondayMorning);
});

test('duplicitní intervaly z extrakce se slijí', () => {
  const dup = data({
    evenWeek: {
      intervals: [
        { startDay: 'MON', startTime: '08:45', endDay: 'TUE', endTime: '15:30' },
        { startDay: 'MON', startTime: '08:45', endDay: 'TUE', endTime: '15:30' },
      ],
    },
    oddWeek: { intervals: [] },
  });
  const events = generateCareEvents(dup, FROM, 28);
  const keys = events.map((e) => `${e.startDate.getTime()}|${e.endDate.getTime()}`);
  assert.strictEqual(new Set(keys).size, keys.length);
});

// --- Import: budoucí generovaná předání se nahradí, ruční zůstanou ---
function fakeClient(seedHandovers: any[]) {
  const store: Record<string, any[]> = {
    coParentChild: [], coParentHandover: [...seedHandovers], coParentExpense: [],
    coParentAgreement: [], coParentEvent: [],
  };
  let seq = 100;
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
    create: async ({ data: d }: any) => { const r = { id: `id-${++seq}`, ...d }; rows.push(r); return r; },
    update: async ({ where, data: d }: any) => { const r = rows.find((x) => x.id === where.id); Object.assign(r, d); return r; },
    updateMany: async ({ where, data: d }: any) => { let c = 0; for (const r of rows) if (match(r, where)) { Object.assign(r, d); c++; } return { count: c }; },
    deleteMany: async ({ where }: any) => { let c = 0; for (let i = rows.length - 1; i >= 0; i--) if (match(rows[i], where)) { rows.splice(i, 1); c++; } return { count: c }; },
  });
  const client: any = {};
  for (const key of Object.keys(store)) client[key] = delegate(store[key]);
  return { client, store };
}

test('nový import nahradí budoucí generovaná předání, ruční a minulá nechá', async () => {
  const future = new Date(Date.now() + 5 * 86400000);
  const past = new Date(Date.now() - 5 * 86400000);
  const { client, store } = fakeClient([
    { id: 'legacy-future', spaceId: 's1', scheduledAt: future, status: 'SCHEDULED', confirmedByFather: false, confirmedByMother: false, notes: 'Čas předání dle rozsudku: 08:45 (Pravidelný rozvrh)', location: 'U školy' },
    { id: 'legacy-past', spaceId: 's1', scheduledAt: past, status: 'SCHEDULED', confirmedByFather: false, confirmedByMother: false, notes: 'Čas předání dle rozsudku: 08:45', location: 'U školy' },
    { id: 'manual-future', spaceId: 's1', scheduledAt: future, status: 'SCHEDULED', confirmedByFather: false, confirmedByMother: false, notes: 'Domluveno navíc', location: 'U babičky' },
  ]);
  await applyJudgmentSetupToSpace(client, 's1', 'u1', data());
  const ids = store.coParentHandover.map((h) => h.id);
  assert.ok(!ids.includes('legacy-future'), 'staré generované budoucí předání zůstalo');
  assert.ok(ids.includes('legacy-past'), 'minulost se nesmí mazat');
  assert.ok(ids.includes('manual-future'), 'ruční předání se nesmí mazat');
  const generated = store.coParentHandover.filter((h) => String(h.notes).startsWith('Předání podle rozvrhu'));
  assert.ok(generated.length >= 8);
  for (const h of generated) assert.ok(new Date(h.scheduledAt) > new Date());

  // Opakovaný import stejného rozsudku předání neduplikuje.
  const count = store.coParentHandover.length;
  await applyJudgmentSetupToSpace(client, 's1', 'u1', data());
  assert.strictEqual(store.coParentHandover.length, count);
});

test('v kódu už není vymyšlené předání dnes + 3 dny a deník označuje uplynulé', () => {
  for (const f of ['src/services/coparent/judgmentSetup.ts', 'src/services/clientCase/judgment.ts']) {
    assert.ok(!read(f).includes('3 * 24 * 60 * 60 * 1000'), f);
  }
  const ui = read('src/pages/portal/coparent/HandoversSection.tsx');
  assert.match(ui, /Termín uplynul \(nepotvrzeno\)/);
  assert.ok(!ui.includes('text-xs') && !ui.includes('text-[11px]'), 'text deníku musí být min. 14 px');
  assert.match(read('src/config/userManual.ts'), /bez rozvrhu se žádné datum předání nevymýšlí/);
});
