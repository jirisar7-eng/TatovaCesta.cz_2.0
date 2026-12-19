import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildFamilyCalendarFeed,
  familyCalendarToIcs,
  normalizeFamilyCalendarScope,
  parseFamilyCalendarImport,
} from '../src/services/familyCalendar/familyCalendarModel';

const read = (f: string) => fs.readFileSync(f, 'utf8');

const caseData: any = {
  id: 'spis-1',
  title: 'Opatrovnická složka',
  caseNumber: '0 P 123/2026',
  court: 'Okresní soud',
  children: [{ firstName: 'Tajné', lastName: 'Dítě', birthNumber: '123456/7890' }],
  participants: [{ name: 'Matka Tajná', email: 'tajna@example.invalid' }],
  events: [
    { id: 'e1', title: 'Předání dětí u školy', category: 'CHILD_HANDOVER', eventDate: '2026-12-23T17:00:00Z', location: 'Škola', description: 'Tajný popis předání' },
    { id: 'e2', title: 'Třídní schůzka', category: 'SCHOOL', eventDate: '2027-01-10T16:00:00Z', endDate: '2027-01-10T17:00:00Z' },
    { id: 'e3', title: 'Jednání o výhradní péči', category: 'COURT', eventDate: '2027-01-15T09:00:00Z', location: 'Soud, místnost 104', description: 'Strategie' },
    { id: 'e4', title: 'Pohovor OSPOD', category: 'OSPOD', eventDate: '2027-01-20T10:00:00Z' },
    { id: 'e5', title: 'Špatné datum', category: 'OTHER', eventDate: 'neni-datum' },
  ],
  deadlines: [
    { id: 'd1', title: 'Odvolání proti rozsudku', dueDate: '2027-02-01T12:00:00Z', isCompleted: false },
    { id: 'd2', title: 'Hotová lhůta', dueDate: '2027-02-02T12:00:00Z', isCompleted: true },
  ],
  tasks: [
    { id: 't1', title: 'Připravit důkaz proti matce', dueDate: '2027-01-25T12:00:00Z', status: 'TODO' },
    { id: 't2', title: 'Hotový úkol', dueDate: '2027-01-26T12:00:00Z', status: 'DONE' },
  ],
};

test('rozsah handovers přenese jen předávání dětí', () => {
  const feed = buildFamilyCalendarFeed(caseData, 'handovers', new Date('2026-12-19T12:00:00Z'));
  assert.equal(feed.schema, 'synthesis-family-calendar/1');
  assert.equal(feed.targetProject, 'rodinny-kalendar-a-ritualy');
  assert.deepEqual(feed.items.map((i) => i.externalId), ['tata-event-e1']);
  assert.equal(feed.items[0].location, 'Škola');
});

test('rozsah family přidá školu, ale ne soud ani OSPOD', () => {
  const feed = buildFamilyCalendarFeed(caseData, 'family');
  assert.deepEqual(feed.items.map((i) => i.category), ['CHILD_HANDOVER', 'SCHOOL']);
});

test('rozsah all má citlivé termíny jen s obecným názvem a bez místa', () => {
  const feed = buildFamilyCalendarFeed(caseData, 'all');
  const court = feed.items.find((i) => i.category === 'COURT')!;
  assert.equal(court.title, 'Důležitý termín');
  assert.equal(court.location, undefined);
  assert.equal(feed.items.find((i) => i.kind === 'deadline')!.title, 'Termín lhůty');
  assert.equal(feed.items.find((i) => i.kind === 'task')!.title, 'Úkol s termínem');
  // Hotové lhůty a úkoly se nepřenášejí, špatné datum se přeskočí.
  assert.ok(!feed.items.some((i) => i.externalId.includes('d2') || i.externalId.includes('t2')));
  assert.ok(!feed.items.some((i) => i.externalId.includes('e5')));
});

test('feed nikdy neobsahuje citlivé údaje spisu', () => {
  const text = JSON.stringify(buildFamilyCalendarFeed(caseData, 'all'));
  for (const secret of ['0 P 123/2026', 'Okresní soud', 'Tajné', '123456/7890', 'tajna@example.invalid', 'Tajný popis', 'Strategie', 'místnost 104', 'proti matce', 'Odvolání']) {
    assert.ok(!text.includes(secret), `feed nesmí obsahovat: ${secret}`);
  }
});

test('neznámý rozsah spadne na nejužší sdílení', () => {
  assert.equal(normalizeFamilyCalendarScope('vsechno'), 'handovers');
  assert.equal(normalizeFamilyCalendarScope(undefined), 'handovers');
  assert.equal(normalizeFamilyCalendarScope('all'), 'all');
});

test('iCalendar export je platný a zpětně importovatelný', () => {
  const feed = buildFamilyCalendarFeed(caseData, 'family', new Date('2026-12-19T12:00:00Z'));
  const ics = familyCalendarToIcs(feed);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
  assert.ok(ics.includes('UID:tata-event-e1@tatovacesta.cz'));
  assert.ok(ics.includes('DTSTART:20261223T170000Z'));
  assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
  const imported = parseFamilyCalendarImport(ics);
  assert.equal(imported.length, 2);
  assert.equal(imported[0].externalId, 'tata-event-e1');
  assert.equal(imported[0].category, 'CHILD_HANDOVER');
  assert.equal(imported[0].location, 'Škola');
});

test('import rituálů z JSON i ICS, neplatné položky se přeskočí', () => {
  const fromJson = parseFamilyCalendarImport({
    schema: 'synthesis-family-calendar/1',
    items: [
      { externalId: 'ritual-1', title: 'Večerní čtení pohádky', category: 'RITUAL', startsAt: '2026-12-20T18:30:00Z' },
      { externalId: 'ritual-2', title: '', startsAt: '2026-12-20T18:30:00Z' },
      { externalId: 'ritual-3', title: 'Bez data' },
      { title: 'Ranní rituál', startsAt: '2026-12-21T07:00:00Z', category: 'NEZNAMA' },
    ],
  });
  assert.equal(fromJson.length, 2);
  assert.equal(fromJson[0].category, 'RITUAL');
  assert.equal(fromJson[1].category, 'RITUAL', 'neznámá kategorie z rodinného kalendáře = rituál');

  const fromIcs = parseFamilyCalendarImport([
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT',
    'UID:ritual-ics-1@rodinny-kalendar',
    'DTSTART:20261224T170000Z',
    'SUMMARY:Štědrovečerní rituál\\, společná večeře',
    'CATEGORIES:RITUAL',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n'));
  assert.equal(fromIcs.length, 1);
  assert.equal(fromIcs[0].title, 'Štědrovečerní rituál, společná večeře');
});

test('propojení je zapojené UI -> API -> služba a jen pro majitele', () => {
  const routes = read('src/routes/caseRoutes.ts');
  assert.ok(routes.includes("router.get('/:caseId/family-calendar'"));
  assert.ok(routes.includes("router.get('/:caseId/family-calendar.ics'"));
  assert.ok(routes.includes("router.post('/:caseId/family-calendar/import'"));
  assert.ok(read('src/services/clientCaseService.ts').includes('FamilyCalendarCase'));
  const service = read('src/services/clientCase/familyCalendar.ts');
  assert.ok(service.includes('jen majitel spisu'), 'ani admin nesdílí cizí spis');
  assert.ok(service.includes('skippedDuplicates'), 'import bez duplicit');
  assert.ok(service.includes("sourceType: 'FAMILY_CALENDAR'"));
  const panel = read('src/components/case/FamilyCalendarPanel.tsx');
  assert.ok(panel.includes('Rodinný kalendář a rituály'));
  assert.ok(panel.includes('family-calendar.ics'));
  assert.ok(panel.includes('family-calendar/import'));
  assert.ok(panel.includes("useState<FamilyCalendarScope>('handovers')"), 'výchozí nejužší rozsah');
  assert.ok(read('src/components/case/CaseCalendarTab.tsx').includes('FamilyCalendarPanel'));
  assert.ok(read('src/config/ecosystemProjects.ts').includes('Propojení s osobní složkou'));
});
