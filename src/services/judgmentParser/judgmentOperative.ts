// Sekce českého rozsudku a intervaly péče.
//
// Rozhodující údaje (péče, rozvrh, předání, výživné) jsou ve výroku
// („takto: I. … II. …“). Odůvodnění obsahuje návrhy rodičů, staré dohody
// a částky pro jiné děti — číst z něj údaje o péči/výživném znamená
// uložit špatné hodnoty. Proto parser pracuje se sekcemi zvlášť:
// hlavička (soud, spisová značka, dítě, rodiče), výrok (rozhodnutí),
// odůvodnění (jen kontext) a poučení.

export interface JudgmentSections {
  header: string;
  operative: string;
  reasoning: string;
  pouceni: string;
  hasOperative: boolean;
}

export interface OperativeItem {
  label: string;
  text: string;
}

export interface CareInterval {
  startDay: string; // MON..SUN
  startTime: string; // HH:MM
  endDay: string;
  endTime: string;
}

const FOOTER_LINE = /^(shodu s prvopisem potvrzuje.*|--\s*\d+\s+of\s+\d+\s*--|\d+\s+\d+\s+(?:P|Nc|P a Nc|C|Cd|Co)\s+\d+\/\d{4}.*)$/i;

function stripFooters(text: string): string {
  return text
    .split('\n')
    .filter((line) => !FOOTER_LINE.test(line.trim()))
    .join('\n');
}

export function splitJudgmentSections(rawText: string): JudgmentSections {
  const text = stripFooters((rawText || '').replace(/\r\n/g, '\n').replace(/\t/g, ' '));

  const reasoningMatch = text.match(/\n\s*Odůvodnění\s*:/i);
  const reasoningStart = reasoningMatch?.index ?? -1;
  const pouceniMatch = text.match(/\n\s*Poučení\s*:/i);
  const pouceniStart = pouceniMatch?.index ?? -1;

  // Výrok začíná „takto:“ (i roztažené „t a k t o :“), případně prvním
  // římským výrokem I. po nadpisu ROZSUDEK/USNESENÍ.
  let operativeStart = -1;
  const taktoMatch = text.match(/(?:^|\n)\s*t\s*a\s*k\s*t\s*o\s*:/i);
  if (taktoMatch?.index !== undefined) {
    operativeStart = taktoMatch.index + taktoMatch[0].length;
  } else {
    const firstItem = text.match(/(?:^|\n)\s*I\.\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/);
    const heading = text.search(/\b(?:ROZSUDEK|USNESENÍ|PŘEDBĚŽNÉ OPATŘENÍ)\b/i);
    if (firstItem?.index !== undefined && (heading === -1 || firstItem.index > heading)) {
      operativeStart = firstItem.index;
    }
  }

  const operativeEnd = reasoningStart !== -1 ? reasoningStart : (pouceniStart !== -1 ? pouceniStart : text.length);
  const hasOperative = operativeStart !== -1 && operativeEnd > operativeStart;

  return {
    header: hasOperative ? text.slice(0, operativeStart) : text.slice(0, reasoningStart === -1 ? text.length : reasoningStart),
    operative: hasOperative ? text.slice(operativeStart, operativeEnd).trim() : '',
    reasoning: reasoningStart === -1 ? '' : text.slice(reasoningStart, pouceniStart === -1 ? text.length : pouceniStart),
    pouceni: pouceniStart === -1 ? '' : text.slice(pouceniStart),
    hasOperative,
  };
}

/** Jednotlivé výroky I., II., III. … jako čistý text (bez zalamování). */
export function parseOperativeItems(operative: string): OperativeItem[] {
  if (!operative.trim()) return [];
  const parts = operative.split(/(?:^|\n)\s*(?=(?:I{1,3}|IV|V|VI{1,3}|IX|X{1,3}|XI{1,3})\.\s)/);
  const items: OperativeItem[] = [];
  for (const part of parts) {
    const m = part.trim().match(/^(I{1,3}|IV|V|VI{1,3}|IX|X{1,3}|XI{1,3})\.\s+([\s\S]+)$/);
    if (!m) continue;
    const text = m[2].replace(/\s+/g, ' ').trim();
    if (text) items.push({ label: m[1], text });
  }
  return items;
}

const DAY_FORMS: Array<{ code: string; short: string; forms: string[] }> = [
  { code: 'MON', short: 'Po', forms: ['pondělí', 'pondělím', 'po'] },
  { code: 'TUE', short: 'Út', forms: ['úterý', 'úterým', 'út', 'ut'] },
  { code: 'WED', short: 'St', forms: ['středa', 'středu', 'středou', 'st'] },
  { code: 'THU', short: 'Čt', forms: ['čtvrtek', 'čtvrtka', 'čtvrtkem', 'čt'] },
  { code: 'FRI', short: 'Pá', forms: ['pátek', 'pátku', 'pátkem', 'pá'] },
  { code: 'SAT', short: 'So', forms: ['sobota', 'sobotu', 'sobotou', 'so'] },
  { code: 'SUN', short: 'Ne', forms: ['neděle', 'neděli', 'nedělí', 'ne'] },
];

const DAY_PATTERN = DAY_FORMS.flatMap((d) => d.forms)
  .sort((a, b) => b.length - a.length)
  .join('|');

export function dayCodeFromName(name: unknown): string | null {
  if (typeof name !== 'string') return null;
  const n = name.trim().toLowerCase();
  if (/^(mon|tue|wed|thu|fri|sat|sun)$/.test(n)) return n.toUpperCase();
  for (const d of DAY_FORMS) {
    if (d.forms.includes(n) || d.short.toLowerCase() === n) return d.code;
  }
  return null;
}

function normTime(raw: string): string {
  const [h, m] = raw.replace('.', ':').split(':');
  return `${h.padStart(2, '0')}:${(m || '00').padStart(2, '0')}`;
}

const TIME = String.raw`(\d{1,2}[:.]\d{2})(?:\s*(?:hodin|hod\.?|h))?`;

/**
 * Intervaly péče z úseku výroku nebo z ručně upraveného shrnutí.
 * Zvládá „od pondělí 8:45 do úterý 15:30“ (přes noc),
 * „v pondělí, středu a pátek vždy od 8:45 do 15:30“,
 * „v pátek od 8:45 do 15:30“ i shrnutí „Po 8:45 - Út 15:30, Pá 8:45 - 15:30“.
 */
export function parseCareIntervals(segment: string): CareInterval[] {
  const text = ` ${(segment || '').replace(/\s+/g, ' ')} `;
  const intervals: CareInterval[] = [];
  const consumed: Array<[number, number]> = [];
  const overlaps = (start: number, end: number) =>
    consumed.some(([s, e]) => start < e && end > s);
  const push = (startDay: string, startTime: string, endDay: string, endTime: string, start: number, end: number) => {
    if (overlaps(start, end)) return;
    consumed.push([start, end]);
    intervals.push({ startDay, startTime: normTime(startTime), endDay, endTime: normTime(endTime) });
  };

  // 1) od DAY TIME do DAY TIME (i přes noc / více dnů)
  const crossDay = new RegExp(String.raw`\bod\s+(${DAY_PATTERN})\s+${TIME}\s+do\s+(${DAY_PATTERN})\s+${TIME}`, 'gi');
  for (const m of text.matchAll(crossDay)) {
    const startDay = dayCodeFromName(m[1]);
    const endDay = dayCodeFromName(m[3]);
    if (startDay && endDay) push(startDay, m[2], endDay, m[4], m.index, m.index + m[0].length);
  }

  // 2) seznam dnů se společným časem: v pondělí, středu a pátek vždy od TIME do TIME
  const dayList = new RegExp(
    String.raw`\b(?:v|ve|každé|každou|každý)?\s*((?:${DAY_PATTERN})(?:\s*,\s*(?:${DAY_PATTERN}))*(?:\s+a\s+(?:${DAY_PATTERN}))?)\s+(?:vždy\s+)?od\s+${TIME}\s+do\s+${TIME}`,
    'gi',
  );
  for (const m of text.matchAll(dayList)) {
    const days = m[1].split(/\s*,\s*|\s+a\s+/).map((d) => dayCodeFromName(d.trim())).filter(Boolean) as string[];
    if (days.length === 0) continue;
    const start = m.index;
    const end = m.index + m[0].length;
    if (overlaps(start, end)) continue;
    consumed.push([start, end]);
    for (const day of days) {
      intervals.push({ startDay: day, startTime: normTime(m[2]), endDay: day, endTime: normTime(m[3]) });
    }
  }

  // 3) shrnutí: Po 8:45 - Út 15:30 / Pá 8:45 - 15:30 / Po, St, Pá 8:45–15:30
  const summaryCross = new RegExp(String.raw`(?<![A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž0-9])(${DAY_PATTERN})\s+${TIME}\s*[-–]\s*(${DAY_PATTERN})\s+${TIME}`, 'gi');
  for (const m of text.matchAll(summaryCross)) {
    const startDay = dayCodeFromName(m[1]);
    const endDay = dayCodeFromName(m[3]);
    if (startDay && endDay) push(startDay, m[2], endDay, m[4], m.index, m.index + m[0].length);
  }
  const summaryList = new RegExp(
    String.raw`(?<![A-Za-zÁČĎÉĚÍŇÓŘŠŤÚŮÝŽáčďéěíňóřšťúůýž0-9])((?:${DAY_PATTERN})(?:\s*,\s*(?:${DAY_PATTERN}))*(?:\s+a\s+(?:${DAY_PATTERN}))?)\s+${TIME}\s*[-–]\s*${TIME}`,
    'gi',
  );
  for (const m of text.matchAll(summaryList)) {
    const days = m[1].split(/\s*,\s*|\s+a\s+/).map((d) => dayCodeFromName(d.trim())).filter(Boolean) as string[];
    if (days.length === 0) continue;
    const start = m.index;
    const end = m.index + m[0].length;
    if (overlaps(start, end)) continue;
    consumed.push([start, end]);
    for (const day of days) {
      intervals.push({ startDay: day, startTime: normTime(m[2]), endDay: day, endTime: normTime(m[3]) });
    }
  }

  const order = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  return intervals.sort((a, b) =>
    order.indexOf(a.startDay) - order.indexOf(b.startDay) || a.startTime.localeCompare(b.startTime));
}

/** Dny, kterých se péče dotýká (včetně dne konce intervalu přes noc). */
export function daysFromIntervals(intervals: CareInterval[]): string[] {
  const order = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const days = new Set<string>();
  for (const interval of intervals) {
    let i = order.indexOf(interval.startDay);
    const end = order.indexOf(interval.endDay);
    if (i === -1 || end === -1) continue;
    for (let guard = 0; guard < 7; guard++) {
      days.add(order[i]);
      if (i === end) break;
      i = (i + 1) % 7;
    }
  }
  return order.filter((d) => days.has(d));
}

/** Lidské shrnutí: „Po 08:45 – Út 15:30, Pá 08:45–15:30“ / „Po, St, Pá 08:45–15:30“. */
export function summarizeIntervals(intervals: CareInterval[]): string {
  const short = (code: string) => DAY_FORMS.find((d) => d.code === code)?.short || code;
  const parts: string[] = [];
  let i = 0;
  while (i < intervals.length) {
    const current = intervals[i];
    if (current.startDay === current.endDay) {
      // Seskupit po sobě jdoucí stejné časy téhož dne do seznamu dnů.
      const group = [current];
      while (
        i + group.length < intervals.length &&
        intervals[i + group.length].startDay === intervals[i + group.length].endDay &&
        intervals[i + group.length].startTime === current.startTime &&
        intervals[i + group.length].endTime === current.endTime
      ) {
        group.push(intervals[i + group.length]);
      }
      parts.push(`${group.map((g) => short(g.startDay)).join(', ')} ${current.startTime}–${current.endTime}`);
      i += group.length;
    } else {
      parts.push(`${short(current.startDay)} ${current.startTime} – ${short(current.endDay)} ${current.endTime}`);
      i++;
    }
  }
  return parts.join(', ');
}
