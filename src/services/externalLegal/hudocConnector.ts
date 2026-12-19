// HUDOC — databáze Evropského soudu pro lidská práva (ESLP).
// Veřejné JSON rozhraní bez klíče (ověřeno živě 19. 12. 2026: článek 8
// + respondent CZE vrátil skutečné rozsudky). Výsledky jsou jen metadata
// s odkazem na originál; text rozsudku portál nekopíruje ani neshrnuje.
import {
  ConnectorHealth, ConnectorStatus, ExternalResult, FetchFn, TtlCache,
  fetchWithTimeout, normalizeText, sanitizeQuery,
} from './connectorCommon';

export interface HudocItem {
  itemId: string;
  title: string;
  appNo: string;
  date: string;
  articles: string;
  respondent: string;
  url: string;
  sourceLabel: string;
}

const BASE = 'https://hudoc.echr.coe.int/app/query/results';
const LABEL = 'HUDOC / Evropský soud pro lidská práva (externí zdroj)';

// České téma -> anglická fráze pro plnotextové hledání v HUDOCu.
const TOPIC_PHRASES: Array<[RegExp, string]> = [
  [/opatrovn|pece o dite|svereni/, 'child custody'],
  [/rodicovsk|styk s ditetem|kontakt s ditetem/, 'parental rights'],
  [/unes|unos|haagska/, 'child abduction'],
  [/rodinn|rodina/, 'family life'],
  [/vyzivn|aliment/, 'maintenance'],
  [/ospd|socialne pravni|odebrani ditete/, 'child protection'],
];

export function hudocPhrase(query: string): string {
  const normalized = normalizeText(query);
  for (const [pattern, phrase] of TOPIC_PHRASES) if (pattern.test(normalized)) return phrase;
  return sanitizeQuery(query).toLowerCase();
}

export function buildHudocQuery(phrase: string, opts: { czechOnly?: boolean; article?: string } = {}): string {
  const safePhrase = phrase.replace(/["\\]/g, ' ').trim().slice(0, 80);
  const article = /^\d{1,2}$/.test(String(opts.article || '')) ? String(opts.article) : '8';
  const parts = [
    'contentsitename:ECHR',
    '(documentcollectionid:"GRANDCHAMBER" OR documentcollectionid:"CHAMBER")',
    `((article:"${article}"))`,
  ];
  if (opts.czechOnly) parts.push('((respondent:"CZE"))');
  if (safePhrase) parts.push(`("${safePhrase}")`);
  return parts.join(' AND ');
}

export function parseHudocResults(json: any): HudocItem[] {
  const results = json?.results;
  if (!Array.isArray(results)) return [];
  const items: HudocItem[] = [];
  for (const row of results) {
    const c = row?.columns || {};
    const itemId = String(c.itemid || '');
    const title = String(c.docname || '').trim();
    if (!itemId || !title) continue;
    const rawDate = String(c.judgementdate || '');
    const m = rawDate.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    items.push({
      itemId, title,
      appNo: String(c.appno || ''),
      date: m ? `${m[3]}-${m[2]}-${m[1]}` : '',
      articles: String(c.article || ''),
      respondent: String(c.respondent || ''),
      url: `https://hudoc.echr.coe.int/eng?i=${encodeURIComponent(itemId)}`,
      sourceLabel: LABEL,
    });
  }
  return items;
}

export class HudocConnector {
  private cache = new TtlCache<HudocItem[]>(12 * 60 * 60 * 1000);
  private health = new ConnectorHealth();
  constructor(private fetchFn: FetchFn = fetch as any) {}

  async search(query: string, opts: { czechOnly?: boolean; article?: string } = {}): Promise<ExternalResult<HudocItem>> {
    const phrase = hudocPhrase(query || 'rodinný život');
    const key = `hudoc:${phrase}:${opts.czechOnly ? 'cz' : 'all'}:${opts.article || '8'}`;
    const hit = this.cache.get(key);
    if (hit?.fresh) {
      return { success: true, source: 'HUDOC', sourceLabel: LABEL, fetchedAt: new Date(hit.at).toISOString(), isCached: true, data: hit.value };
    }
    const params = new URLSearchParams({
      query: buildHudocQuery(phrase, opts),
      select: 'itemid,docname,appno,judgementdate,article,respondent',
      sort: '', start: '0', length: '10',
    });
    try {
      const res = await fetchWithTimeout(this.fetchFn, `${BASE}?${params}`, { headers: { Accept: 'application/json' } }, 15000);
      if (!res.ok) throw new Error(`HUDOC vrátil HTTP ${res.status}.`);
      const data = parseHudocResults(await res.json());
      this.cache.set(key, data);
      this.health.ok();
      return { success: true, source: 'HUDOC', sourceLabel: LABEL, fetchedAt: new Date().toISOString(), isCached: false, data };
    } catch (err: any) {
      this.health.fail(err?.message);
      if (hit) {
        return {
          success: true, source: 'HUDOC', sourceLabel: LABEL,
          fetchedAt: new Date(hit.at).toISOString(), isCached: true, data: hit.value,
          warning: 'HUDOC je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
        };
      }
      return {
        success: false, source: 'HUDOC', sourceLabel: LABEL,
        fetchedAt: new Date().toISOString(), isCached: false, data: [],
        error: 'HUDOC se nepodařilo načíst. Zkuste to prosím později, nebo hledejte přímo na hudoc.echr.coe.int.',
      };
    }
  }

  status(): ConnectorStatus {
    return {
      id: 'HUDOC', name: 'HUDOC (rozsudky ESLP)', provider: 'Evropský soud pro lidská práva',
      endpoint: BASE, configured: true,
      note: 'Veřejné JSON rozhraní bez klíče; výchozí článek 8 (rodinný život), volitelně jen ČR. Metadata s odkazem na originál.',
      lastSuccessAt: this.health.lastSuccessAt, lastErrorAt: this.health.lastErrorAt,
      lastError: this.health.lastError, cacheEntries: this.cache.size,
    };
  }
}

export const hudocConnector = new HudocConnector();
