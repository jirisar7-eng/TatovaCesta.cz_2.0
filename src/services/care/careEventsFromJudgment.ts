// Události péče z importovaného rozsudku (sudý/lichý týden).
//
// Dřív se dny z parseru (kódy MON/TUE/…) porovnávaly s českými názvy dnů,
// takže se žádná událost nikdy nevytvořila. Interval přes noc
// (pondělí 8:45 – úterý 15:30) se navíc ukládal jako dva samostatné dny.
// Tady je jediný převod intervalů na konkrétní události pro CoParent
// i pro spis, včetně ručně upraveného shrnutí rozvrhu.

import { parseCareIntervals, dayCodeFromName, CareInterval } from '../judgmentParser/judgmentOperative';

export interface GeneratedCareEvent {
  title: string;
  description: string | null;
  startDate: Date;
  endDate: Date;
  category: 'CARE';
}

const DAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']; // index = Date.getDay()
const ORDER = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export function isoWeekNumber(d: Date): number {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  const week1 = new Date(date.getFullYear(), 0, 4);
  return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
}

/** Intervaly týdne: z parseru, z upraveného shrnutí, nebo ze dnů a časů. */
export function resolveWeekIntervals(
  week: any,
  fallbackStart = '08:45',
  fallbackEnd = '15:30',
): CareInterval[] {
  if (Array.isArray(week?.intervals) && week.intervals.length > 0) {
    const intervals = week.intervals
      .map((i: any) => ({
        startDay: dayCodeFromName(i?.startDay) || '',
        startTime: String(i?.startTime || fallbackStart),
        endDay: dayCodeFromName(i?.endDay) || dayCodeFromName(i?.startDay) || '',
        endTime: String(i?.endTime || fallbackEnd),
      }))
      .filter((i: CareInterval) => i.startDay && i.endDay);
    if (intervals.length > 0) return intervals;
  }
  if (typeof week?.summary === 'string' && week.summary.trim()) {
    const fromSummary = parseCareIntervals(week.summary);
    if (fromSummary.length > 0) return fromSummary;
  }
  if (Array.isArray(week?.days)) {
    return week.days
      .map((d: unknown) => dayCodeFromName(d))
      .filter(Boolean)
      .map((code: string) => ({ startDay: code, startTime: fallbackStart, endDay: code, endTime: fallbackEnd }));
  }
  return [];
}

export function generateCareEvents(data: any, fromDate = new Date(), daysCount = 60): GeneratedCareEvent[] {
  if (!data || data.scheduleType !== 'EVEN_ODD_WEEKS') return [];
  const fallbackStart = data.handoverStartTime || data.handoverTime || '08:45';
  const fallbackEnd = data.handoverEndTime || '15:30';
  const evenIntervals = resolveWeekIntervals(data.evenWeek, fallbackStart, fallbackEnd);
  const oddIntervals = resolveWeekIntervals(data.oddWeek, fallbackStart, fallbackEnd);
  if (evenIntervals.length === 0 && oddIntervals.length === 0) return [];

  const events: GeneratedCareEvent[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < daysCount; i++) {
    // Kalendářní aritmetika, ne +24 h: přes změnu času by se hodina posunula.
    const curDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + i);
    const isEven = isoWeekNumber(curDate) % 2 === 0;
    const intervals = isEven ? evenIntervals : oddIntervals;
    const todayCode = DAY_CODES[curDate.getDay()];

    for (const interval of intervals) {
      if (interval.startDay !== todayCode) continue;
      const [sh, sm] = interval.startTime.split(':').map(Number);
      const [eh, em] = interval.endTime.split(':').map(Number);
      const startDate = new Date(curDate);
      startDate.setHours(sh || 0, sm || 0, 0, 0);
      const offset = (ORDER.indexOf(interval.endDay) - ORDER.indexOf(interval.startDay) + 7) % 7;
      const endDate = new Date(curDate.getFullYear(), curDate.getMonth(), curDate.getDate() + offset);
      endDate.setHours(eh || 0, em || 0, 0, 0);
      // Dnešní interval, který už začal, není budoucí událost; duplicitní
      // intervaly z extrakce nesmí vytvořit dvě stejné události.
      if (startDate <= fromDate || endDate <= startDate) continue;
      const key = `${startDate.getTime()}|${endDate.getTime()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      events.push({
        title: `Péče (${isEven ? 'Sudý' : 'Lichý'} týden)`,
        description: (isEven ? data.evenWeek?.summary : data.oddWeek?.summary) || null,
        startDate,
        endDate,
        category: 'CARE',
      });
    }
  }
  return events;
}

export interface GeneratedHandover {
  scheduledAt: Date;
  location: string;
  notes: string;
}

/** Poznámka generovaných předání — podle ní se při novém importu nahrazují. */
export const GENERATED_HANDOVER_NOTE_PREFIX = 'Předání podle rozvrhu z rozsudku/dohody';

const HANDOVER_DAY_RE = /(pondělí|úterý|středa|středu|čtvrtek|pátek|sobota|sobotu|neděle|neděli)/i;

function validTime(value: unknown): string | null {
  const m = String(value ?? '').trim().match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

/**
 * Naplánovaná předání z rozvrhu rozsudku/dohody.
 *
 * Dřív import zakládal jediné předání na „dnes + 3 dny“ v čase importu,
 * bez ohledu na rozvrh — v deníku pak viselo nesmyslné datum s poznámkou
 * „dle rozsudku“. Nově předání vznikají jen z rozvrhu: začátek a konec
 * každého intervalu péče (sudý/lichý týden), případně týdenní předání
 * v den a čas z výroku. Bez rozvrhu žádné předání nevymýšlíme.
 * Jen budoucí termíny, bez duplicit, v rozumném horizontu.
 */
export function generateScheduledHandovers(
  data: any,
  fromDate = new Date(),
  daysCount = 60,
): GeneratedHandover[] {
  if (!data) return [];
  const location = String(data.handoverLocation || '').trim() || 'Předávací místo dle rozsudku/dohody';
  const infoDuty = data.informationDuty ? ` Informační povinnost: ${data.informationDuty}` : '';
  const out: GeneratedHandover[] = [];
  const seen = new Set<number>();
  const push = (at: Date, detail: string) => {
    if (at <= fromDate || seen.has(at.getTime())) return;
    seen.add(at.getTime());
    out.push({
      scheduledAt: at,
      location,
      notes: `${GENERATED_HANDOVER_NOTE_PREFIX}: ${detail}.${infoDuty}`,
    });
  };

  const fallbackStart = validTime(data.handoverStartTime) || validTime(data.handoverTime) || '08:45';
  const fallbackEnd = validTime(data.handoverEndTime) || '15:30';
  const evenIntervals = resolveWeekIntervals(data.evenWeek, fallbackStart, fallbackEnd);
  const oddIntervals = resolveWeekIntervals(data.oddWeek, fallbackStart, fallbackEnd);

  if (evenIntervals.length > 0 || oddIntervals.length > 0) {
    for (const event of generateCareEvents(
      { ...data, scheduleType: 'EVEN_ODD_WEEKS' },
      fromDate,
      daysCount,
    )) {
      const week = event.title.includes('Sudý') ? 'sudý týden' : 'lichý týden';
      push(event.startDate, `začátek péče (${week})`);
      push(event.endDate, `konec péče (${week})`);
    }
    return out.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  }

  // Bez intervalů: týdenní předání jen když výrok určuje den i čas.
  const dayText = String(data.handoverDay || '').match(HANDOVER_DAY_RE)?.[1];
  const dayCode = dayText ? dayCodeFromName(dayText) : null;
  const time = validTime(data.handoverStartTime) || validTime(data.handoverTime);
  if (!dayCode || !time) return [];
  const [hh, mm] = time.split(':').map(Number);
  for (let i = 0; i < daysCount; i++) {
    const cur = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate() + i);
    if (DAY_CODES[cur.getDay()] !== dayCode) continue;
    cur.setHours(hh, mm, 0, 0);
    push(cur, `pravidelné předání (${dayText!.toLowerCase()} v ${time})`);
  }
  return out.sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
}
