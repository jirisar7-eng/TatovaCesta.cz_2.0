// EUR-Lex přes veřejný CELLAR SPARQL endpoint Úřadu pro publikace EU.
// Bez klíče a zdarma (ověřeno živě 19. 12. 2026: nařízení 2019/1111
// vrátilo český název, CELEX i datum). Samotné eur-lex.europa.eu
// strojové dotazy odmítá (202/prázdná odpověď), proto se metadata berou
// z CELLARu a odkaz míří na originál v EUR-Lexu. Dotazy musí být
// ohraničené typem a datem, jinak SPARQL endpoint neodpovídá.
import {
  ConnectorHealth, ConnectorStatus, ExternalResult, FetchFn, TtlCache,
  fetchWithTimeout, normalizeText, sanitizeQuery,
} from './connectorCommon';

export interface EurLexItem {
  celex: string;
  title: string;
  titleLang: 'cs' | 'en';
  date: string;
  url: string;
  sourceLabel: string;
}

const SPARQL = 'https://publications.europa.eu/webapi/rdf/sparql';
const LABEL = 'EUR-Lex / Úřad pro publikace EU (externí zdroj)';

// Klíčové předpisy rodinného práva EU; rok ohraničuje SPARQL dotaz.
export const EURLEX_CURATED: Array<{ celex: string; year: number; topic: string }> = [
  { celex: '32019R1111', year: 2019, topic: 'Rodičovská odpovědnost, manželské věci a mezinárodní únosy dětí (Brusel IIb)' },
  { celex: '32003R2201', year: 2003, topic: 'Rodičovská odpovědnost a manželské věci (Brusel IIa, nahrazeno)' },
  { celex: '32009R0004', year: 2008, topic: 'Vyživovací povinnosti' },
  { celex: '32010R1259', year: 2010, topic: 'Rozvod a rozluka (Řím III)' },
  { celex: '32016R1103', year: 2016, topic: 'Majetkové poměry manželů' },
  { celex: '32016R1104', year: 2016, topic: 'Majetkové důsledky registrovaného partnerství' },
  { celex: '32012R0650', year: 2012, topic: 'Dědictví' },
];

// České téma -> anglický výraz v názvech předpisů (hledá se v názvech).
const TOPIC_TERMS: Array<[RegExp, string]> = [
  [/rodicovsk|opatrovn|pece o dite|unes|unos/, 'parental responsibility'],
  [/vyzivn|aliment/, 'maintenance obligations'],
  [/rozvod|rozluka/, 'divorce'],
  [/manzel|majetkov/, 'matrimonial'],
  [/dedictv|dedic/, 'succession'],
  [/dite|deti|dets/, 'children'],
];

export function eurLexSearchTerm(query: string): string {
  const normalized = normalizeText(query);
  for (const [pattern, term] of TOPIC_TERMS) if (pattern.test(normalized)) return term;
  return sanitizeQuery(query).toLowerCase();
}

const PREFIX = 'PREFIX cdm: <http://publications.europa.eu/ontology/cdm#> ';
const LANG = (code: string) => `<http://publications.europa.eu/resource/authority/language/${code}>`;

export function buildCuratedSparql(): string {
  const values = EURLEX_CURATED.map((c) => `("${c.celex}" ${c.year})`).join(' ');
  return PREFIX + `SELECT ?celex ?title ?date WHERE {
    VALUES (?wanted ?year) { ${values} }
    ?work cdm:work_has_resource-type <http://publications.europa.eu/resource/authority/resource-type/REG> ;
          cdm:work_date_document ?date ; cdm:resource_legal_id_celex ?celex .
    FILTER(STR(?celex) = ?wanted && YEAR(?date) = ?year)
    ?exp cdm:expression_belongs_to_work ?work; cdm:expression_title ?title;
         cdm:expression_uses_language ${LANG('CES')} .
  } LIMIT 30`;
}

export function buildSearchSparql(term: string): string {
  const safe = term.replace(/["\\]/g, ' ').trim().slice(0, 80);
  return PREFIX + `SELECT DISTINCT ?celex ?titleCs ?titleEn ?date WHERE {
    ?work cdm:work_has_resource-type <http://publications.europa.eu/resource/authority/resource-type/REG> ;
          cdm:work_date_document ?date ; cdm:resource_legal_id_celex ?celex .
    FILTER(?date >= "2000-01-01"^^<http://www.w3.org/2001/XMLSchema#date>)
    ?expEn cdm:expression_belongs_to_work ?work; cdm:expression_title ?titleEn;
           cdm:expression_uses_language ${LANG('ENG')} .
    FILTER(CONTAINS(LCASE(?titleEn), "${safe}"))
    OPTIONAL {
      ?expCs cdm:expression_belongs_to_work ?work; cdm:expression_title ?titleCs;
             cdm:expression_uses_language ${LANG('CES')} .
    }
  } ORDER BY DESC(?date) LIMIT 25`;
}

export function parseEurLexBindings(json: any): EurLexItem[] {
  const bindings = json?.results?.bindings;
  if (!Array.isArray(bindings)) return [];
  const byCelex = new Map<string, EurLexItem>();
  for (const b of bindings) {
    const celex = String(b?.celex?.value || '');
    // Opravy (corrigenda) mají CELEX s R(01) apod. — do výsledků nepatří.
    if (!celex || celex.includes('(') || byCelex.has(celex)) continue;
    const titleCs = String(b?.titleCs?.value || b?.title?.value || '');
    const titleEn = String(b?.titleEn?.value || '');
    const title = titleCs || titleEn;
    if (!title) continue;
    byCelex.set(celex, {
      celex, title, titleLang: titleCs ? 'cs' : 'en',
      date: String(b?.date?.value || ''),
      url: `https://eur-lex.europa.eu/legal-content/CS/TXT/?uri=CELEX:${encodeURIComponent(celex)}`,
      sourceLabel: LABEL,
    });
  }
  return [...byCelex.values()];
}

export class EurLexConnector {
  private cache = new TtlCache<EurLexItem[]>(24 * 60 * 60 * 1000);
  private health = new ConnectorHealth();
  constructor(private fetchFn: FetchFn = fetch as any) {}

  private async sparql(query: string, timeoutMs = 20000): Promise<EurLexItem[]> {
    // CELLAR SPARQL občas spojení zavře; jeden opakovaný pokus stačí,
    // další by jen zatěžoval veřejný endpoint.
    let lastError: any = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetchWithTimeout(this.fetchFn,
          `${SPARQL}?query=${encodeURIComponent(query)}`,
          { headers: { Accept: 'application/sparql-results+json' } }, timeoutMs);
        if (!res.ok) throw new Error(`CELLAR SPARQL vrátil HTTP ${res.status}.`);
        return parseEurLexBindings(await res.json());
      } catch (err) { lastError = err; }
    }
    throw lastError;
  }

  private async cached(key: string, load: () => Promise<EurLexItem[]>): Promise<ExternalResult<EurLexItem>> {
    const hit = this.cache.get(key);
    if (hit?.fresh) {
      return { success: true, source: 'EURLEX', sourceLabel: LABEL, fetchedAt: new Date(hit.at).toISOString(), isCached: true, data: hit.value };
    }
    try {
      const data = await load();
      this.cache.set(key, data);
      this.health.ok();
      return { success: true, source: 'EURLEX', sourceLabel: LABEL, fetchedAt: new Date().toISOString(), isCached: false, data };
    } catch (err: any) {
      this.health.fail(err?.message);
      if (hit) {
        return {
          success: true, source: 'EURLEX', sourceLabel: LABEL,
          fetchedAt: new Date(hit.at).toISOString(), isCached: true, data: hit.value,
          warning: 'EUR-Lex (CELLAR) je momentálně nedostupný. Zobrazuji poslední úspěšně načtená data.',
        };
      }
      return {
        success: false, source: 'EURLEX', sourceLabel: LABEL,
        fetchedAt: new Date().toISOString(), isCached: false, data: [],
        error: 'EUR-Lex (CELLAR) se nepodařilo načíst. Zkuste to prosím později, nebo hledejte přímo na eur-lex.europa.eu.',
      };
    }
  }

  /** Klíčové předpisy rodinného práva EU (metadata živě z CELLARu). */
  async curated(): Promise<ExternalResult<EurLexItem>> {
    return this.cached('curated', async () => {
      const items = await this.sparql(buildCuratedSparql(), 45000);
      const order = new Map(EURLEX_CURATED.map((c, i) => [c.celex, i]));
      return items.sort((a, b) => (order.get(a.celex) ?? 99) - (order.get(b.celex) ?? 99));
    });
  }

  /** Hledání v názvech nařízení EU; české téma se přeloží na anglický výraz. */
  async search(query: string): Promise<ExternalResult<EurLexItem>> {
    const term = eurLexSearchTerm(query);
    if (term.length < 3) {
      return { success: false, source: 'EURLEX', sourceLabel: LABEL, fetchedAt: new Date().toISOString(), isCached: false, data: [], error: 'Zadejte prosím téma, například „rodičovská odpovědnost“ nebo „výživné“.' };
    }
    return this.cached(`search:${term}`, () => this.sparql(buildSearchSparql(term)));
  }

  status(): ConnectorStatus {
    return {
      id: 'EURLEX', name: 'EUR-Lex (předpisy EU)', provider: 'Úřad pro publikace EU',
      endpoint: SPARQL, configured: true,
      note: 'Veřejný CELLAR SPARQL bez klíče; hledá se v názvech nařízení, český název pokud existuje. Odkaz vede na originál v EUR-Lexu.',
      lastSuccessAt: this.health.lastSuccessAt, lastErrorAt: this.health.lastErrorAt,
      lastError: this.health.lastError, cacheEntries: this.cache.size,
    };
  }
}

export const eurLexConnector = new EurLexConnector();
