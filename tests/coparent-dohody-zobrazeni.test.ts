import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  buildAgreementContent,
  formatAgreementContent,
} from '../src/services/coparent/agreementText';

// Dohody CoParent (19. 12. 2026): zobrazení nesmí obsahovat null,
// undefined ani anglické enumy — ani u starých uložených dohod,
// ani u nových z importu rozsudku.

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('stará dohoda ze screenshotu se zobrazí česky bez null', () => {
  const stored = [
    'Typ péče: SHARED',
    'Rozvrh: null',
    'Předání: Pondělí v 08:45',
    'Místo: v místě bydliště matky',
    'Výživné: 3000 Kč (splatné 15.)',
    'Pravidla pro prázdniny: Není určeno',
  ].join('\n');
  const shown = formatAgreementContent(stored);
  assert.ok(!/null|undefined|SHARED/.test(shown), shown);
  assert.match(shown, /Typ péče: Střídavá péče/);
  assert.ok(!shown.includes('Rozvrh:'), 'prázdný rozvrh se nezobrazuje');
  assert.match(shown, /Výživné: 3000 Kč \(splatné 15\. den v měsíci\)/);
});

test('dohoda sudý/lichý týden bez undefined a angličtiny', () => {
  const stored = [
    'Typ péče: SHARED',
    'Rozvrh: EVEN_ODD_WEEKS',
    'Předání: pondělí, úterý, středa, pátek v 8:45, 15:30',
    'Místo: Přelouč, železniční stanice',
    'Výživné: 1500 Kč (splatné 15.)',
    'Pravidla pro prázdniny: Není určeno',
    'Sudý týden: od pondělí 8:45 hod do úterý 15:30 hodin',
    'Lichý týden: v pondělí, středu a pátek vždy od 8:45 hod do 15:30 hod',
    'Čas od-do: undefined - undefined',
  ].join('\n');
  const shown = formatAgreementContent(stored);
  assert.ok(!/null|undefined|SHARED|EVEN_ODD_WEEKS/.test(shown), shown);
  assert.match(shown, /Rozvrh: Sudý \/ lichý týden/);
  assert.ok(!shown.includes('Čas od-do'), 'prázdný čas se nezobrazuje');
  assert.match(shown, /Sudý týden: od pondělí/);
});

test('nová dohoda z importu se generuje česky a jen z vyplněných údajů', () => {
  const content = buildAgreementContent({
    custodyType: 'SHARED',
    scheduleType: 'EVEN_ODD_WEEKS',
    handoverDay: 'pondělí',
    handoverTime: '08:45',
    handoverLocation: 'v místě bydliště matky',
    alimonyAmount: 3000,
    alimonyDueDate: 15,
    holidaysRule: null,
    evenWeek: { summary: 'od pondělí do úterý' },
    oddWeek: { summary: null },
    handoverStartTime: undefined,
    handoverEndTime: undefined,
  });
  assert.ok(!/null|undefined|SHARED|EVEN_ODD_WEEKS/.test(content), content);
  assert.match(content, /Typ péče: Střídavá péče/);
  assert.match(content, /Rozvrh: Sudý \/ lichý týden/);
  assert.match(content, /Předání: pondělí v 08:45/);
  assert.match(content, /Výživné: 3\s?000 Kč \(splatné 15\. den v měsíci\)/);
  assert.match(content, /Pravidla pro prázdniny: není určeno/);
  assert.ok(!content.includes('Lichý týden:'), 'prázdný lichý týden se neuvádí');
  assert.ok(!content.includes('Čas předání:'), 'prázdný čas se neuvádí');
});

test('prázdné vstupy nevyrábějí falešné údaje', () => {
  const content = buildAgreementContent({
    custodyType: null,
    scheduleType: null,
    alimonyAmount: 0,
    alimonyDueDate: undefined,
  });
  assert.ok(!/null|undefined|Výživné|Typ péče|Rozvrh/.test(content), content);
  assert.strictEqual(formatAgreementContent(null), '');
  assert.strictEqual(formatAgreementContent(''), '');
});

test('ručně psaná dohoda zůstává věcně beze změny', () => {
  const manual = 'Dítě předáváme v pátek v 17:00 u školy.\nO prázdninách se domluvíme měsíc předem.';
  assert.strictEqual(formatAgreementContent(manual), manual);
});

test('UI a generátor používají společný český model', () => {
  const ui = read('src/pages/portal/coparent/AgreementsMessagesSection.tsx');
  assert.match(ui, /formatAgreementContent\(agr\.content\)/);
  assert.ok(!ui.includes('(HIGH_CONFLICT)'), 'anglický enum v UI');
  const service = read('src/services/coparent/judgmentSetup.ts');
  assert.match(service, /buildAgreementContent\(data\)/);
  assert.ok(!service.includes('Čas od-do: ${'), 'starý generátor s undefined');
  const modal = read('src/components/coparent/JudgmentImportModal.tsx');
  assert.ok(!modal.includes('Střídavá péče (SHARED)'));
});
