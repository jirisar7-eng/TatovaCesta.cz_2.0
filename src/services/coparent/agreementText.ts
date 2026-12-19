// České popisky a úklid textu dohod CoParent.
// Starší dohody vznikaly importem rozsudku s anglickými enumy
// (SHARED, EVEN_ODD_WEEKS) a prázdnými hodnotami (null, undefined)
// přímo v uloženém textu. Zobrazení je proto vždy prochází tady,
// aby uživatel nikdy neviděl technické hodnoty; nové dohody se
// generují rovnou česky přes buildAgreementContent.

import { cleanChildName } from './childName';

const CUSTODY_LABELS: Record<string, string> = {
  SHARED: 'Střídavá péče',
  JOINT: 'Společná péče',
  SOLE_FATHER: 'Výhradní péče otce',
  SOLE_MOTHER: 'Výhradní péče matky',
  CUSTOM: 'Vlastní úprava',
};

const SCHEDULE_LABELS: Record<string, string> = {
  WEEK_A_B: 'Týden A / Týden B',
  EVEN_ODD_WEEKS: 'Sudý / lichý týden',
  EVERY_OTHER_WEEKEND: 'Každý druhý víkend',
  STANDARD: 'Standardní rozvrh',
  CUSTOM: 'Vlastní rozvrh',
  '7/7': 'Střídání po týdnu (7/7)',
};

const EMPTY_TOKENS = new Set(['null', 'undefined', 'n/a', 'nan', 'none', '']);

export function custodyLabel(value: unknown): string | null {
  if (typeof value !== 'string' || EMPTY_TOKENS.has(value.trim().toLowerCase())) return null;
  return CUSTODY_LABELS[value.trim()] ?? value.trim();
}

export function scheduleLabel(value: unknown): string | null {
  if (typeof value !== 'string' || EMPTY_TOKENS.has(value.trim().toLowerCase())) return null;
  return SCHEDULE_LABELS[value.trim()] ?? value.trim();
}

function cleanValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (EMPTY_TOKENS.has(text.toLowerCase())) return null;
  return text;
}

/** Sestaví text nové dohody z importu rozsudku — všechny údaje z výroku, česky. */
export function buildAgreementContent(data: Record<string, any>): string {
  const lines: string[] = [];

  const court = cleanValue(data.court);
  const caseNumbers = Array.isArray(data.caseNumbers) && data.caseNumbers.length > 0
    ? data.caseNumbers.map((c: unknown) => cleanValue(c)).filter(Boolean).join('; ')
    : cleanValue(data.caseNumber);
  if (court) lines.push(`Soud: ${court}`);
  if (caseNumbers) lines.push(`Spisová značka: ${caseNumbers}`);
  const judgmentDate = cleanValue(data.judgmentDate);
  if (judgmentDate) lines.push(`Datum rozsudku: ${judgmentDate}`);
  const judge = cleanValue(data.judge);
  if (judge) lines.push(`Soudce: ${judge}`);

  const childName = cleanChildName(cleanValue(data.childName)).fullName;
  if (childName) {
    const birth = cleanValue(data.childBirthDate);
    lines.push(`Dítě: ${childName}${birth ? ` (narozeno ${birth})` : ''}`);
  }
  // Od kdy úprava platí — historie dohod pak ukazuje, co platilo dřív.
  const effective = cleanValue(data.effectiveDate);
  if (effective) lines.push(`Platí od (právní moc): ${effective}`);
  else if (judgmentDate) lines.push(`Platí od (datum rozsudku/dohody): ${judgmentDate}`);
  const mother = cleanValue(data.motherName);
  if (mother) lines.push(`Matka: ${mother}`);
  const father = cleanValue(data.fatherName);
  if (father) lines.push(`Otec: ${father}`);
  const guardian = cleanValue(data.guardian);
  if (guardian) lines.push(`Opatrovník: ${guardian}`);

  const custody = custodyLabel(data.custodyType);
  if (custody) lines.push(`Typ péče: ${custody}`);
  const custodyDetail = cleanValue(data.custodyDetail);
  if (custodyDetail && custodyDetail.length > 12) lines.push(`Úprava péče: ${custodyDetail}`);
  const schedule = scheduleLabel(data.scheduleType);
  if (schedule) lines.push(`Rozvrh: ${schedule}`);

  if (data.scheduleType === 'EVEN_ODD_WEEKS' || data.evenWeek?.summary || data.oddWeek?.summary) {
    const even = cleanValue(data.evenWeek?.summary);
    const odd = cleanValue(data.oddWeek?.summary);
    if (even) lines.push(`Sudý týden: ${even}`);
    if (odd) lines.push(`Lichý týden: ${odd}`);
  }

  const location = cleanValue(data.handoverLocation);
  if (location) lines.push(`Místo předání: ${location}`);
  const day = cleanValue(data.handoverDay);
  const from = cleanValue(data.handoverStartTime) || cleanValue(data.handoverTime);
  const to = cleanValue(data.handoverEndTime);
  if (day && from && to && from !== to) lines.push(`Předání: ${day.toLowerCase()} od ${from} do ${to}`);
  else if (day && from) lines.push(`Předání: ${day.toLowerCase()} v ${from}`);
  else if (from && to && from !== to) lines.push(`Čas předání: od ${from} do ${to}`);
  else if (from) lines.push(`Čas předání: ${from}`);

  const alimony = Number(data.alimonyAmount);
  if (Number.isFinite(alimony) && alimony > 0) {
    const due = cleanValue(data.alimonyDueDate);
    const payer = cleanValue(data.alimonyPayer);
    const recipient = cleanValue(data.alimonyRecipient);
    const start = cleanValue(data.alimonyStart);
    const method = cleanValue(data.alimonyPaymentMethod);
    lines.push(
      `Výživné: ${alimony.toLocaleString('cs-CZ').replace(/[\u00a0\u202f]/g, ' ')} Kč` +
      `${due ? ` (splatné ${due}. den v měsíci)` : ''}, placeno měsíčně` +
      `${payer ? ` (platí ${payer})` : ''}` +
      `${recipient ? `, k rukám: ${recipient}` : ''}` +
      `${start ? `, ${start}` : ''}` +
      `${method ? `, způsob: ${method}` : ''}`,
    );
  }

  const debt = Number(data.alimonyDebtAmount);
  if (Number.isFinite(debt) && debt > 0) {
    const period = cleanValue(data.alimonyDebtPeriod);
    const debtDue = cleanValue(data.alimonyDebtDueDate);
    lines.push(
      `Dlužné výživné: ${debt.toLocaleString('cs-CZ').replace(/[\u00a0\u202f]/g, ' ')} Kč` +
      `${period ? ` za ${period}` : ''}` +
      `${debtDue ? `, splatnost: ${debtDue}` : ''}`,
    );
  }

  const infoDuty = cleanValue(data.informationDuty);
  if (infoDuty) lines.push(`Informační povinnost: ${infoDuty}`);
  const otherDuties = cleanValue(data.otherDuties);
  if (otherDuties) lines.push(`Další povinnosti: ${otherDuties}`);

  const holidays = cleanValue(data.holidaysRule);
  lines.push(`Pravidla pro prázdniny: ${holidays ?? 'není určeno'}`);
  const christmas = cleanValue(data.christmasRule);
  if (christmas) lines.push(`Vánoce: ${christmas}`);
  const easter = cleanValue(data.easterRule);
  if (easter) lines.push(`Velikonoce: ${easter}`);
  const summer = cleanValue(data.summerRule);
  if (summer) lines.push(`Letní prázdniny: ${summer}`);

  const enforceability = cleanValue(data.preliminaryEnforceability);
  if (enforceability) lines.push(`Předběžná vykonatelnost: ${enforceability}`);
  const costs = cleanValue(data.costsRule);
  if (costs) lines.push(`Náklady řízení: ${costs}`);
  const appeal = cleanValue(data.appealInfo);
  if (appeal) lines.push(`Odvolání: ${appeal}`);

  const operativePart = cleanValue(data.operativePart);
  if (operativePart) {
    lines.push('', 'Výrok rozsudku:', operativePart);
  }
  return lines.join('\n');
}

/**
 * Vyčistí už uložený text dohody pro zobrazení: přeloží enumy,
 * odstraní řádky s prázdnými hodnotami (null/undefined) a technické
 * zbytky. Věcný obsah dohod psaných ručně zůstává beze změny.
 */
export function formatAgreementContent(content: unknown): string {
  if (typeof content !== 'string') return '';
  const out: string[] = [];
  for (const rawLine of content.split('\n')) {
    let line = rawLine.trim();
    if (!line) continue;

    // Řádek ve tvaru „Popisek: hodnota“ s prázdnou hodnotou pryč,
    // kromě prázdnin, kde pravdivě řekneme „není určeno“.
    const labelledMatch = line.match(/^([^:\d]{2,40}):\s*(.*)$/);
    const labelled = labelledMatch && labelledMatch[1].trim().split(/\s+/).length <= 4 ? labelledMatch : null;
    if (labelled) {
      const label = labelled[1].trim();
      let value = labelled[2].trim();
      if (EMPTY_TOKENS.has(value.toLowerCase())) {
        if (/prázdnin/i.test(label)) out.push(`${label}: není určeno`);
        continue;
      }
      if (/^dítě$/i.test(label)) {
        // Starší importy uložily do jména větu z výroku; zobraz jen jména.
        const born = value.match(/\(narozeno[^)]*\)/i)?.[0];
        value = cleanChildName(value.replace(/\(narozeno[^)]*\)/i, '')).fullName
          + (born ? ` ${born}` : '');
      }
      if (/^typ péče$/i.test(label)) value = custodyLabel(value) ?? value;
      if (/^rozvrh$/i.test(label)) value = scheduleLabel(value) ?? value;
      // „Čas od-do: undefined - undefined“ a podobné zbytky
      value = value
        .replace(/\bundefined\b/gi, '')
        .replace(/\bnull\b/gi, '')
        .replace(/\s*-\s*$/, '')
        .replace(/^\s*-\s*/, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
      if (!value || value === '-') continue;
      // „Výživné: 3000 Kč (splatné 15.)“ → srozumitelná splatnost
      value = value.replace(/\(splatné\s+(\d+)\.\)/i, '(splatné $1. den v měsíci)');
      value = value.replace(/\(splatné\s*\.\)/i, '').trim();
      line = `${label}: ${value}`;
    } else {
      if (EMPTY_TOKENS.has(line.toLowerCase())) continue;
      line = line.replace(/\bundefined\b/gi, '').replace(/\bnull\b/gi, '').replace(/\s{2,}/g, ' ').trim();
      if (!line) continue;
    }

    // Enumy kdekoli v textu přeložit, ať angličtina nezůstane ani v poznámkách.
    for (const [token, label] of [...Object.entries(CUSTODY_LABELS), ...Object.entries(SCHEDULE_LABELS)]) {
      if (token === 'CUSTOM') continue; // překládá se podle popisku řádku výše
      line = line.replace(new RegExp(`\\b${token}\\b`, 'g'), label);
    }
    out.push(line);
  }
  return out.join('\n');
}
