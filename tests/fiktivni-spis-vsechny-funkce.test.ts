import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fictionalCaseData, FICTIONAL_CASE_TITLE } from '../src/services/clientCase/fictional';
import { CASE_TABS, caseCompleteness, caseNextSteps, caseTabCount } from '../src/pages/myCase/caseTabs';

const read = (f: string) => fs.readFileSync(f, 'utf8');
const data: any = fictionalCaseData('user-test', new Date('2026-12-19T12:00:00Z'));
// Tvar, jaký vrací API po vytvoření (nested create -> pole záznamů).
const activeCase: any = {
  id: 'fiktivni-1', ownerId: 'user-test', title: data.title, caseNumber: data.caseNumber,
  court: data.court, caseType: data.caseType, status: data.status,
  currentCareType: data.currentCareType, createdAt: '2026-12-19', updatedAt: '2026-12-19',
  participants: data.participants.create, children: data.children.create,
  events: data.events.create, deadlines: data.deadlines.create, tasks: data.tasks.create,
  notes: data.notes.create, evidence: data.evidence.create,
  communications: data.communications.create, careArrangements: data.careArrangements.create,
  documents: [],
};

test('fiktivní spis je jasně označený a bez skutečných údajů', () => {
  assert.ok(FICTIONAL_CASE_TITLE.includes('FIKTIVNÍ'));
  assert.ok(data.caseNumber.includes('fiktivní'));
  const text = JSON.stringify(data);
  assert.ok(!/@(?!example\.invalid)/.test(text.replaceAll('@example.invalid', '')), 'žádný skutečný e-mail');
  assert.ok(!/\d{6}\/\d{3,4}/.test(text), 'žádné rodné číslo');
  assert.ok(!data.documents, 'žádný falešný dokument bez souboru');
});

test('fiktivní spis naplní všechny záložky Mého případu', () => {
  assert.equal(CASE_TABS.length, 13);
  assert.ok(activeCase.children.length >= 2);
  assert.ok(activeCase.participants.length >= 4);
  assert.ok(activeCase.events.some((e: any) => new Date(e.eventDate) > new Date('2026-12-19')), 'budoucí termín kalendáře');
  assert.ok(activeCase.events.some((e: any) => new Date(e.eventDate) < new Date('2026-12-19')), 'minulá událost deníku/osy');
  assert.ok(activeCase.deadlines.some((d: any) => !d.isCompleted));
  assert.ok(activeCase.tasks.some((t: any) => t.status === 'TODO'));
  assert.ok(activeCase.notes.length && activeCase.evidence.length && activeCase.communications.length);
  assert.ok(activeCase.careArrangements.length);
  // Počty v navigaci sedí s daty.
  assert.equal(caseTabCount('children', activeCase, 0), 2);
  assert.equal(caseTabCount('participants' as any, activeCase, 0), undefined);
  assert.equal(caseTabCount('proceedings', activeCase, 0), 4);
  assert.equal(caseTabCount('tasks', activeCase, 0), 2); // 1 otevřený úkol + 1 otevřená lhůta
  assert.equal(caseTabCount('evidence', activeCase, 0), 1);
  // Úplnost: chybí jen skutečný dokument, zbytek checklistu splněný.
  const steps = caseNextSteps(activeCase);
  assert.deepEqual(steps.filter((s) => !s.done).map((s) => s.id), ['documents']);
  assert.equal(caseCompleteness(activeCase), 83);
});

test('vytvoření i smazání spisu je zapojené UI -> API -> služba', () => {
  assert.ok(read('src/routes/caseRoutes.ts').includes("router.post('/fictional'"));
  assert.ok(read('src/routes/caseRoutes.ts').includes("router.delete('/:caseId'"));
  assert.ok(read('src/services/clientCaseService.ts').includes('FictionalCase'));
  assert.ok(read('src/services/clientCase/core.ts').includes('deleteCase'));
  assert.ok(read('src/services/clientCase/core.ts').includes('SUPER_ADMIN_OWNER'), 'majitel je admin i pro spisy');
  const header = read('src/pages/myCase/MyCaseHeader.tsx');
  assert.ok(header.includes('Fiktivní spis') && header.includes('Smazat spis'));
  assert.ok(read('src/pages/myCase/useMyCasePage.ts').includes('/api/cases/fictional'));
  // Každá záložka má v obsahu svou komponentu.
  const content = read('src/pages/myCase/MyCaseTabContent.tsx');
  for (const tab of CASE_TABS) assert.ok(content.includes(`'${tab.key}'`), tab.key);
});
