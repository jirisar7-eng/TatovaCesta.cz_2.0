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
  for (let i = 0; i < daysCount; i++) {
    const curDate = new Date(fromDate.getTime() + i * 24 * 60 * 60 * 1000);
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
      const endDate = new Date(curDate.getTime() + offset * 24 * 60 * 60 * 1000);
      endDate.setHours(eh || 0, em || 0, 0, 0);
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
