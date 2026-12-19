/**
 * Propojení osobní složky (Můj případ) s projektem Rodinný kalendář a rituály.
 *
 * Čistý model bez databáze: převádí termíny spisu na neutrální kalendářní
 * položky a zpět. Soukromí je výchozí stav:
 * - přenáší se jen to, co si uživatel výslovně zvolí rozsahem (scope),
 * - nikdy se nepřenáší popis události, spisová značka, soud, účastníci
 *   ani údaje dětí,
 * - citlivé termíny (soud, OSPOD, komunikace, lhůty, úkoly) mají
 *   v rodinném kalendáři obecný název a žádné místo konání.
 */

export const FAMILY_CALENDAR_SCHEMA = 'synthesis-family-calendar/1';
export const FAMILY_CALENDAR_PROJECT = 'rodinny-kalendar-a-ritualy';
export const FAMILY_CALENDAR_MAX_ITEMS = 500;

export type FamilyCalendarScope = 'handovers' | 'family' | 'all';

export const FAMILY_CALENDAR_SCOPES: { key: FamilyCalendarScope; label: string; hint: string }[] = [
  { key: 'handovers', label: 'Jen předávání dětí', hint: 'Pouze termíny předání dítěte do péče.' },
  { key: 'family', label: 'Rodinné termíny', hint: 'Předávání, škola, lékař a ostatní rodinné události.' },
  { key: 'all', label: 'Všechny termíny', hint: 'Navíc soud, OSPOD, komunikace, lhůty a úkoly — jen s obecným názvem, bez detailů.' },
];

export const normalizeFamilyCalendarScope = (value: unknown): FamilyCalendarScope =>
  value === 'family' || value === 'all' ? value : 'handovers';

export interface FamilyCalendarItem {
  externalId: string;
  kind: 'event' | 'deadline' | 'task';
  category: string;
  title: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
}

export interface FamilyCalendarFeed {
  schema: typeof FAMILY_CALENDAR_SCHEMA;
  sourceProject: 'tata-ma-pravo';
  targetProject: typeof FAMILY_CALENDAR_PROJECT;
  scope: FamilyCalendarScope;
  generatedAt: string;
  items: FamilyCalendarItem[];
}

interface CaseLike {
  events?: { id: string; title?: string; category?: string; eventDate?: string; endDate?: string; location?: string }[];
  deadlines?: { id: string; title?: string; dueDate?: string; isCompleted?: boolean }[];
  tasks?: { id: string; title?: string; dueDate?: string; status?: string }[];
}

const FAMILY_CATEGORIES = new Set(['CHILD_HANDOVER', 'SCHOOL', 'MEDICAL', 'OTHER', 'RITUAL']);
const SENSITIVE_TITLES: Record<string, string> = {
  COURT: 'Důležitý termín',
  OSPOD: 'Důležitý termín',
  COMMUNICATION: 'Důležitý termín',
};

const validDate = (value?: string): Date | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const buildFamilyCalendarFeed = (
  caseData: CaseLike,
  scope: FamilyCalendarScope,
  now: Date = new Date(),
): FamilyCalendarFeed => {
  const items: FamilyCalendarItem[] = [];

  for (const event of caseData.events || []) {
    const category = (event.category || 'OTHER').toUpperCase();
    const isFamily = FAMILY_CATEGORIES.has(category);
    if (scope === 'handovers' && category !== 'CHILD_HANDOVER') continue;
    if (scope === 'family' && !isFamily) continue;
    const start = validDate(event.eventDate);
    if (!start) continue;
    const end = validDate(event.endDate);
    const sensitive = !isFamily;
    items.push({
      externalId: `tata-event-${event.id}`,
      kind: 'event',
      category,
      title: sensitive ? (SENSITIVE_TITLES[category] || 'Důležitý termín') : (event.title?.trim() || 'Rodinný termín'),
      startsAt: start.toISOString(),
      ...(end && end > start ? { endsAt: end.toISOString() } : {}),
      ...(!sensitive && event.location?.trim() ? { location: event.location.trim() } : {}),
    });
  }

  if (scope === 'all') {
    for (const deadline of caseData.deadlines || []) {
      if (deadline.isCompleted) continue;
      const start = validDate(deadline.dueDate);
      if (!start) continue;
      items.push({
        externalId: `tata-deadline-${deadline.id}`,
        kind: 'deadline',
        category: 'DEADLINE',
        title: 'Termín lhůty',
        startsAt: start.toISOString(),
      });
    }
    for (const task of caseData.tasks || []) {
      if (task.status === 'DONE' || task.status === 'CANCELLED') continue;
      const start = validDate(task.dueDate);
      if (!start) continue;
      items.push({
        externalId: `tata-task-${task.id}`,
        kind: 'task',
        category: 'TASK',
        title: 'Úkol s termínem',
        startsAt: start.toISOString(),
      });
    }
  }

  items.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  return {
    schema: FAMILY_CALENDAR_SCHEMA,
    sourceProject: 'tata-ma-pravo',
    targetProject: FAMILY_CALENDAR_PROJECT,
    scope,
    generatedAt: now.toISOString(),
    items: items.slice(0, FAMILY_CALENDAR_MAX_ITEMS),
  };
};

// ------------------------------------------------------------------
// iCalendar (RFC 5545) — stejný formát umí Rodinný kalendář i běžné
// kalendářové aplikace, takže propojení funguje i bez přímého API.
// ------------------------------------------------------------------

const icsEscape = (value: string): string =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

const icsDate = (iso: string): string =>
  new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Skládání řádků na max. 75 oktetů podle RFC 5545. */
const icsFold = (line: string): string => {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const len = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + len > limit) {
      parts.push(current);
      current = '';
      bytes = 0;
    }
    current += ch;
    bytes += len;
  }
  if (current) parts.push(current);
  return parts.join('\r\n ');
};

export const familyCalendarToIcs = (feed: FamilyCalendarFeed): string => {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Synthesis//Tata ma pravo//CS',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Rodinný kalendář — termíny ze spisu',
    `X-SYNTHESIS-SOURCE:${feed.sourceProject}`,
    `X-SYNTHESIS-TARGET:${feed.targetProject}`,
    `X-SYNTHESIS-SCOPE:${feed.scope}`,
  ];
  for (const item of feed.items) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.externalId}@tatovacesta.cz`,
      `DTSTAMP:${icsDate(feed.generatedAt)}`,
      `DTSTART:${icsDate(item.startsAt)}`,
      ...(item.endsAt ? [`DTEND:${icsDate(item.endsAt)}`] : []),
      `SUMMARY:${icsEscape(item.title)}`,
      ...(item.location ? [`LOCATION:${icsEscape(item.location)}`] : []),
      `CATEGORIES:${icsEscape(item.category)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(icsFold).join('\r\n') + '\r\n';
};

// ------------------------------------------------------------------
// Import z Rodinného kalendáře zpět do osobní složky.
// ------------------------------------------------------------------

export interface FamilyCalendarImportItem {
  externalId: string;
  title: string;
  category: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
}

const IMPORT_CATEGORIES = new Set([
  'CHILD_HANDOVER', 'SCHOOL', 'MEDICAL', 'OTHER', 'RITUAL',
  'COURT', 'OSPOD', 'COMMUNICATION',
]);

const normalizeImportItem = (raw: any, index: number): FamilyCalendarImportItem | null => {
  const title = typeof raw?.title === 'string' ? raw.title.trim().slice(0, 300) : '';
  const start = validDate(raw?.startsAt || raw?.eventDate || raw?.start);
  if (!title || !start) return null;
  const end = validDate(raw?.endsAt || raw?.endDate || raw?.end);
  const categoryRaw = String(raw?.category || 'RITUAL').toUpperCase();
  const externalId = String(raw?.externalId || raw?.uid || `import-${index}-${start.getTime()}`)
    .replace(/@tatovacesta\.cz$/, '')
    .slice(0, 200);
  return {
    externalId,
    title,
    category: IMPORT_CATEGORIES.has(categoryRaw) ? categoryRaw : 'RITUAL',
    startsAt: start.toISOString(),
    ...(end && end > start ? { endsAt: end.toISOString() } : {}),
    ...(typeof raw?.location === 'string' && raw.location.trim()
      ? { location: raw.location.trim().slice(0, 300) }
      : {}),
  };
};

const icsUnescape = (value: string): string =>
  value.replace(/\\n/gi, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');

const parseIcsDate = (value: string): Date | null => {
  const v = value.trim();
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return validDate(v);
  const [, y, mo, d, h = '0', mi = '0', s = '0', z] = m;
  const date = z
    ? new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s))
    : new Date(+y, +mo - 1, +d, +h, +mi, +s);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const parseIcsImport = (content: string): FamilyCalendarImportItem[] => {
  const unfolded = content.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const blocks = unfolded.split(/BEGIN:VEVENT/i).slice(1);
  const items: FamilyCalendarImportItem[] = [];
  blocks.forEach((block, index) => {
    const body = block.split(/END:VEVENT/i)[0];
    const get = (name: string): string | undefined => {
      const match = body.match(new RegExp(`^${name}(?:;[^:\\r\\n]*)?:(.*)$`, 'im'));
      return match ? match[1].trim() : undefined;
    };
    const start = get('DTSTART') ? parseIcsDate(get('DTSTART')!) : null;
    const title = get('SUMMARY') ? icsUnescape(get('SUMMARY')!).trim() : '';
    if (!start || !title) return;
    const end = get('DTEND') ? parseIcsDate(get('DTEND')!) : null;
    const item = normalizeImportItem({
      externalId: get('UID'),
      title,
      category: get('CATEGORIES')?.split(',')[0],
      startsAt: start.toISOString(),
      endsAt: end?.toISOString(),
      location: get('LOCATION') ? icsUnescape(get('LOCATION')!) : undefined,
    }, index);
    if (item) items.push(item);
  });
  return items.slice(0, FAMILY_CALENDAR_MAX_ITEMS);
};

/** Přijme JSON feed Rodinného kalendáře, pole položek, nebo text .ics. */
export const parseFamilyCalendarImport = (input: unknown): FamilyCalendarImportItem[] => {
  if (typeof input === 'string') {
    return input.includes('BEGIN:VEVENT') ? parseIcsImport(input) : [];
  }
  const rawItems = Array.isArray(input)
    ? input
    : Array.isArray((input as any)?.items)
      ? (input as any).items
      : [];
  return rawItems
    .slice(0, FAMILY_CALENDAR_MAX_ITEMS)
    .map((raw: any, index: number) => normalizeImportItem(raw, index))
    .filter((item: FamilyCalendarImportItem | null): item is FamilyCalendarImportItem => Boolean(item));
};
