import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DeterministicJudgmentParser } from '../src/services/deterministicJudgmentParser';
import { JudgmentMlFallback } from '../src/services/judgmentMlFallback';
import { generateCareEvents, resolveWeekIntervals } from '../src/services/care/careEventsFromJudgment';
import { CareOccurrenceEngine } from '../src/services/care/careOccurrenceEngine';
import { buildAgreementContent } from '../src/services/coparent/agreementText';

// Syntetický rozsudek se stejnou strukturou a pastmi jako skutečný dokument:
// odůvodnění obsahuje návrhy rodičů, dočasnou dohodu s jiným místem předání
// a výživné na staršího sourozence. Rozhodující je výrok. Žádná skutečná data.
const SYNTHETIC_JUDGMENT = `
21 Nc 34/2026 - 88
21 P a Nc 56/2026
ČESKÁ REPUBLIKA
ROZSUDEK
JMÉNEM REPUBLIKY
Okresní soud v Jihlavě rozhodl samosoudkyní JUDr. Annou Královou ve věci
nezletilého: Tomáš Dvořák, narozený dne 3. 4. 2024
bytem Polná 12, 588 13 Polná
zastoupený opatrovníkem městem Jihlava
dítěte rodičů: Lucie Dvořáková, narozená dne 5. 6. 1996
bytem Polná 12, 588 13 Polná
Petr Dvořák, narozený dne 7. 8. 1992
bytem Luka 3, 588 22 Luka
o určení výživného
o určení péče
takto:
I. Nezletilý Tomáš se svěřuje do společné péče rodičů tak, že matka je povinna a
oprávněna pečovat po celý kalendářní rok s výjimkou, kdy je povinen a oprávněn
pečovat otec.
II. Otec je povinen a oprávněn pečovat o nezletilého
- v sudém kalendářním týdnu od pondělí 8:45 hod do úterý 15:30 hodin a
v pátek od 8:45 hodin do 15:30 hodin,
- v lichém kalendářním týdnu v pondělí, středu a pátek vždy od 8:45 hod do
15:30 hod
III. K předávání nezletilého bude docházet v Jihlavě, železniční stanici.
IV. Matka a otec jsou povinni v době, kdy pečují o nezletilého 1 x denně zaslat
informativní zprávu o nezletilém druhému rodiči.
V. Otec je povinen platit výživné na nezletilého Tomáše ve výši 1 800 Kč měsíčně
vždy do 15. dne v měsíci, za nějž je výživné hrazeno, k rukám matky, a to od
právní moci výroku tohoto rozsudku.
VI. Dlužné výživné za měsíc duben 2026 ve výši 300 Kč je otec povinen uhradit
k rukám matky do 1 měsíce od právní moci výroku tohoto rozsudku.
VII. Návrh na vydání předběžného opatření se zamítá.
VIII. Vyslovuje se předběžná vykonatelnost výroku I., II. III., IV., V.
IX. Žádný z účastníků nemá právo na náhradu nákladů řízení.
Odůvodnění:
Matka tvrdila, že otec staršího syna hradí výživné 4 500 Kč. Navrhovala, aby
otci bylo uloženo výživné ve výši 5 000 Kč měsíčně a o nezletilého pečoval
každé pondělí od 10:30 do 17:00 hodin. Při prvním jednání se rodiče dohodli,
že nezletilého předá v místě bydliště matky a otec na výživném bude hradit
1 000 Kč. Otec navrhoval péči týden otec a týden matka.
Poučení:
Proti tomuto rozsudku lze podat odvolání ke Krajskému soudu v Brně
prostřednictvím Okresního soudu v Jihlavě do 15 dnů ode dne doručení.
Jihlava 12. května 2026
JUDr. Anna Králová v.r.
samosoudkyně
`;

describe('Čtení PDF rozsudku: výrok je autorita, ne odůvodnění', () => {
  const res: any = DeterministicJudgmentParser.parseText(SYNTHETIC_JUDGMENT, 'synthetic', 'PDF_PARSE');
  const ml: any = JudgmentMlFallback.enrich(res, SYNTHETIC_JUDGMENT);

  test('hlavička: soud, značky, soudce, datum rozsudku (ne narození)', () => {
    assert.equal(res.court, 'Okresní soud v Jihlavě');
    assert.equal(res.caseNumber, '21 Nc 34/2026');
    assert.deepEqual(res.caseNumbers, ['21 Nc 34/2026', '21 P a Nc 56/2026']);
    assert.match(res.judge, /Královou/);
    assert.equal(res.judgmentDate, '2026-05-12');
    assert.equal(res.effectiveDate, null);
  });

  test('dítě a rodiče včetně opatrovníka', () => {
    assert.equal(res.childName, 'Tomáš Dvořák');
    assert.equal(res.childBirthDate, '2024-04-03');
    assert.equal(res.motherName, 'Lucie Dvořáková');
    assert.equal(res.fatherName, 'Petr Dvořák');
    assert.equal(res.guardian, 'městem Jihlava');
    assert.deepEqual(res.participants, ['Lucie Dvořáková', 'Petr Dvořák']);
  });

  test('společná péče není střídavá', () => {
    assert.equal(res.custodyType, 'JOINT');
    assert.match(res.custodyDetail, /společné péče/);
    assert.equal(res.scheduleType, 'EVEN_ODD_WEEKS');
  });

  test('rozvrh sudý/lichý s intervaly přes noc', () => {
    assert.equal(res.evenWeek.summary, 'Po 08:45 – Út 15:30, Pá 08:45–15:30');
    assert.deepEqual(res.evenWeek.days, ['MON', 'TUE', 'FRI']);
    assert.deepEqual(res.evenWeek.intervals[0], {
      startDay: 'MON', startTime: '08:45', endDay: 'TUE', endTime: '15:30',
    });
    assert.equal(res.oddWeek.summary, 'Po, St, Pá 08:45–15:30');
    assert.deepEqual(res.oddWeek.days, ['MON', 'WED', 'FRI']);
    assert.equal(res.handoverStartTime, '08:45');
    assert.equal(res.handoverEndTime, '15:30');
  });

  test('místo předání z výroku, ne z dočasné dohody v odůvodnění', () => {
    assert.match(res.handoverLocation, /Jihlavě, železniční stanici/);
    assert.doesNotMatch(res.handoverLocation, /bydliště matky/);
  });

  test('výživné z výroku, ne na sourozence ani návrh matky', () => {
    assert.equal(res.alimonyAmount, 1800);
    assert.equal(res.alimonyDueDate, 15);
    assert.equal(res.alimonyPayer, 'otec');
    assert.equal(res.alimonyRecipient, 'matka');
    assert.match(res.alimonyStart, /právní moci/);
    // Způsob placení rozsudek neuvádí — nevymýšlet bankovní převod.
    assert.equal(res.alimonyPaymentMethod, null);
  });

  test('dlužné výživné s obdobím a lhůtou', () => {
    assert.equal(res.alimonyDebtAmount, 300);
    assert.equal(res.alimonyDebtPeriod, 'duben 2026');
    assert.match(res.alimonyDebtDueDate, /do 1 měsíce od právní moci/);
  });

  test('informační povinnost a zbývající výroky', () => {
    assert.match(res.informationDuty, /1 x denně zaslat informativní zprávu/);
    assert.match(res.preliminaryEnforceability, /předběžná vykonatelnost/);
    assert.match(res.costsRule, /náhradu nákladů/);
    assert.match(res.appealInfo, /odvolání ke Krajskému soudu v Brně/);
    assert.equal(res.operativeItems.length, 9);
    assert.match(res.operativePart, /VI\. Dlužné výživné/);
    assert.equal(res.holidaysRule, null);
  });

  test('ML fallback nic nepřepíše ani nedoplní z odůvodnění', () => {
    assert.deepEqual(ml.mlFallbackFields, []);
    assert.equal(ml.alimonyAmount, 1800);
    assert.equal(ml.custodyType, 'JOINT');
  });

  test('události péče: interval přes noc je jedna událost Po–Út', () => {
    // Pondělí 2026-05-11 je lichý týden (20? ověřeno přes ISO), najdeme
    // nejbližší sudé pondělí programově.
    const events = generateCareEvents(res, new Date(2026, 4, 11), 28);
    assert.ok(events.length > 0);
    const overnight = events.find((e) => e.startDate.getDay() === 1 && e.endDate.getDay() === 2);
    assert.ok(overnight, 'chybí událost pondělí–úterý');
    assert.equal(overnight!.startDate.getHours(), 8);
    assert.equal(overnight!.startDate.getMinutes(), 45);
    assert.equal(overnight!.endDate.getHours(), 15);
    assert.equal(overnight!.endDate.getMinutes(), 30);
    // Lichý týden: Po, St, Pá jako samostatné dny.
    const oddMonday = events.find((e) => e.title.includes('Lichý') && e.startDate.getDay() === 1);
    assert.ok(oddMonday);
    assert.equal(oddMonday!.endDate.getDay(), 1);
  });

  test('upravené shrnutí rozvrhu se znovu přečte na intervaly', () => {
    const intervals = resolveWeekIntervals({ summary: 'Po 9:00 - Út 16:00, Čt 9:00 - 16:00' });
    assert.deepEqual(intervals, [
      { startDay: 'MON', startTime: '09:00', endDay: 'TUE', endTime: '16:00' },
      { startDay: 'THU', startTime: '09:00', endDay: 'THU', endTime: '16:00' },
    ]);
  });

  test('kalendář péče ve spisu: úterý po přespání patří otci', () => {
    const rules = CareOccurrenceEngine.parseJudgmentToCareRules(res);
    const evenRule = rules.find((r) => r.parity === 'EVEN');
    assert.ok(evenRule);
    assert.equal(evenRule!.intervals[0].endDayOffset, 1);
    const generated = CareOccurrenceEngine.generateOccurrencesAndDays({
      caseId: 'test', startDate: new Date(2026, 4, 11), daysCount: 28, rules,
      children: [{ id: 'c1', name: 'Tomáš' }],
    });
    assert.ok(generated.occurrences.length > 0);
    const tuesdayAfterOvernight = generated.days.find(
      (d) => d.dayOfWeek === 2 && d.isEvenWeek,
    );
    assert.ok(tuesdayAfterOvernight);
    assert.equal(tuesdayAfterOvernight!.assignedParent, 'PARENT_A');
  });

  test('text dohody nese všechny údaje z výroku česky', () => {
    const content = buildAgreementContent(res);
    assert.match(content, /Typ péče: Společná péče/);
    assert.match(content, /Sudý týden: Po 08:45 – Út 15:30/);
    assert.match(content, /Místo předání: v Jihlavě, železniční stanici/);
    assert.match(content, /Výživné: 1 800 Kč \(splatné 15\. den v měsíci\), placeno měsíčně/);
    assert.match(content, /Dlužné výživné: 300 Kč za duben 2026/);
    assert.match(content, /Informační povinnost:/);
    assert.match(content, /Výrok rozsudku:/);
    assert.doesNotMatch(content, /SHARED|EVEN_ODD_WEEKS|null|undefined/);
  });

  test('UI nabízí společnou péči a nevymýšlí výchozí hodnoty', () => {
    const coparent = readFileSync('src/components/coparent/JudgmentImportModal.tsx', 'utf8');
    const care = readFileSync('src/components/case/care/CareJudgmentImportModal.tsx', 'utf8');
    for (const ui of [coparent, care]) {
      assert.match(ui, /value="JOINT">Společná péče/);
      assert.doesNotMatch(ui, /custodyType \|\| 'SHARED'/);
      assert.doesNotMatch(ui, /alimonyAmount \|\| 0/);
      assert.match(ui, /Výrok rozsudku \(uloží se celý\)/);
    }
    assert.doesNotMatch(coparent, /alimonyDueDate \|\| 15/);
  });
});
