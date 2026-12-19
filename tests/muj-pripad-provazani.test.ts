import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CASE_TABS, CASE_TAB_GROUPS, caseNextSteps, caseCompleteness, caseTabCount } from '../src/pages/myCase/caseTabs';

const read = (f: string) => fs.readFileSync(f, 'utf8');
const emptyCase: any = { id: 'c1', title: 'Spis', caseType: 'OPATROVNICKE', status: 'ACTIVE', children: [], participants: [{ id: 'p1' }], documents: [], deadlines: [], events: [], tasks: [] };

test('registr záložek: každá záložka právě jednou, ve známé skupině, s navazující funkcí', () => {
  const keys = CASE_TABS.map((t) => t.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(keys.length, 13);
  for (const t of CASE_TABS) {
    assert.ok((CASE_TAB_GROUPS as readonly string[]).includes(t.group), t.key);
    assert.ok(t.topic.length > 10, t.key);
    assert.ok(t.related.length >= 1, t.key);
    for (const r of t.related) assert.ok(r.path.startsWith('/'), r.path);
  }
});

test('další kroky a úplnost spisu', () => {
  assert.equal(caseCompleteness(emptyCase), 0);
  assert.ok(caseNextSteps(emptyCase).every((s) => !s.done));
  const full: any = { ...emptyCase, court: 'OS', caseNumber: '1 P 1/2026', currentCareType: 'STRIDAVA',
    children: [{ id: 'd1' }], participants: [{ id: 'p1' }, { id: 'p2' }], documents: [{ id: 'doc1' }], deadlines: [{ id: 'l1' }] };
  assert.equal(caseCompleteness(full), 100);
  for (const s of caseNextSteps(full)) assert.ok(CASE_TABS.some((t) => t.key === s.tab));
});

test('počty v navigaci jsou otevřené položky, ne historie', () => {
  const c: any = { ...emptyCase,
    tasks: [{ status: 'OPEN' }, { status: 'DONE' }],
    deadlines: [{ isCompleted: false }, { isCompleted: true }] };
  assert.equal(caseTabCount('tasks', c, 0), 2);
  assert.equal(caseTabCount('offline-sync', c, 3), 3);
  assert.equal(caseTabCount('overview', c, 0), undefined);
});

test('přehled neduplikuje ostatní záložky, ukazuje další kroky', () => {
  const o = read('src/components/case/CaseOverviewTab.tsx');
  assert.ok(o.includes('Další kroky'));
  assert.ok(o.includes('caseNextSteps'));
  for (const dup of ['Děti evidované ve spisu', 'Poslední přidané dokumenty', 'Účastníci řízení', 'Care & Parenting Hub'])
    assert.ok(!o.includes(dup), dup);
});

test('režimy péče nejsou mrtvá funkce, časová osa má úkoly i důkazy', () => {
  assert.ok(!read('src/pages/myCase/MyCaseTabContent.tsx').includes('onAddCareArrangement={async () => {}}'));
  assert.ok(read('src/pages/myCase/createMyCaseHandlers.ts').includes('/care-arrangements'));
  assert.ok(read('src/routes/caseRoutes.ts').includes("router.post('/:caseId/care-arrangements'"));
  const tl = read('src/components/case/CaseTimelineTab.tsx');
  assert.ok(tl.includes("type: 'TASK'") && tl.includes("type: 'EVIDENCE'"));
});

test('navazující funkce a pravdivá chybová hláška', () => {
  assert.ok(read('src/pages/myCase/MyCaseTabContent.tsx').includes('CaseRelatedLinks'));
  assert.ok(read('src/pages/MyCasePage.tsx').includes('onNavigate={onNavigate}'));
  assert.ok(!read('src/pages/MyCasePage.tsx').includes('bezpečném lokálním režimu'));
});
