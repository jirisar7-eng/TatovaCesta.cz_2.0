// České popisky a úklid textu dohod CoParent.
// Starší dohody vznikaly importem rozsudku s anglickými enumy
// (SHARED, EVEN_ODD_WEEKS) a prázdnými hodnotami (null, undefined)
// přímo v uloženém textu. Zobrazení je proto vždy prochází tady,
// aby uživatel nikdy neviděl technické hodnoty; nové dohody se
// generují rovnou česky přes buildAgreementContent.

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

/** Sestaví text nové dohody z importu rozsudku — jen vyplněné údaje, česky. */
export function buildAgreementContent(data: Record<string, any>): string {
  const lines: string[] = [];
  const custody = custodyLabel(data.custodyType);
  if (custody) lines.push(`Typ péče: ${custody}`);
  const schedule = scheduleLabel(data.scheduleType);
  if (schedule) lines.push(`Rozvrh: ${schedule}`);

  const handoverDay = cleanValue(data.handoverDay);
  const handoverTime = cleanValue(data.handoverTime);
  if (handoverDay && handoverTime) lines.push(`Předání: ${handoverDay} v ${handoverTime}`);
  else if (handoverDay) lines.push(`Předání: ${handoverDay}`);
  else if (handoverTime) lines.push(`Předání: v ${handoverTime}`);

  const location = cleanValue(data.handoverLocation);
  if (location) lines.push(`Místo předání: ${location}`);

  const alimony = Number(data.alimonyAmount);
  if (Number.isFinite(alimony) && alimony > 0) {
    const due = cleanValue(data.alimonyDueDate);
    lines.push(`Výživné: ${alimony.toLocaleString('cs-CZ')} Kč${due ? ` (splatné ${due}. den v měsíci)` : ''}`);
  }

  const holidays = cleanValue(data.holidaysRule);
  lines.push(`Pravidla pro prázdniny: ${holidays ?? 'není určeno'}`);

  if (data.scheduleType === 'EVEN_ODD_WEEKS') {
    const even = cleanValue(data.evenWeek?.summary);
    const odd = cleanValue(data.oddWeek?.summary);
    if (even) lines.push(`Sudý týden: ${even}`);
    if (odd) lines.push(`Lichý týden: ${odd}`);
    const from = cleanValue(data.handoverStartTime);
    const to = cleanValue(data.handoverEndTime);
    if (from && to) lines.push(`Čas předání: od ${from} do ${to}`);
    else if (from) lines.push(`Čas předání: od ${from}`);
    else if (to) lines.push(`Čas předání: do ${to}`);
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
