// Společný základ externích právních konektorů (EUR-Lex, HUDOC, ISDS).
// Jen bezplatné veřejné zdroje bez klíče. Každé volání má timeout, cache
// a pravdivý stav; žádný obsah se nevymýšlí — při selhání zdroje se vrací
// chyba, případně označená zastaralá cache.

export interface ExternalResult<T> {
  success: boolean;
  source: string;
  sourceLabel: string;
  fetchedAt: string;
  isCached: boolean;
  warning?: string;
  error?: string;
  data: T[];
}

export interface ConnectorStatus {
  id: string;
  name: string;
  provider: string;
  endpoint: string;
  configured: boolean;
  note: string;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastError: string | null;
  cacheEntries: number;
}

export type FetchFn = (url: string, init?: any) => Promise<any>;

export class TtlCache<T> {
  private store = new Map<string, { value: T; at: number }>();
  constructor(private ttlMs: number) {}
  get(key: string, now = Date.now()): { value: T; fresh: boolean; at: number } | null {
    const hit = this.store.get(key);
    if (!hit) return null;
    return { value: hit.value, fresh: now - hit.at < this.ttlMs, at: hit.at };
  }
  set(key: string, value: T, now = Date.now()) { this.store.set(key, { value, at: now }); }
  get size() { return this.store.size; }
  clear() { this.store.clear(); }
}

export async function fetchWithTimeout(
  fetchFn: FetchFn, url: string, init: any = {}, timeoutMs = 12000,
): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      ...init,
      signal: controller.signal,
      headers: { 'User-Agent': 'TataMaPravo/2.0 (+https://tatovacesta.cz)', ...(init.headers || {}) },
    });
  } finally {
    clearTimeout(timer);
  }
}

export class ConnectorHealth {
  lastSuccessAt: string | null = null;
  lastErrorAt: string | null = null;
  lastError: string | null = null;
  ok() { this.lastSuccessAt = new Date().toISOString(); this.lastError = null; }
  fail(message: string) {
    this.lastErrorAt = new Date().toISOString();
    this.lastError = String(message || 'neznámá chyba').slice(0, 300);
  }
}

/** Bezpečný dotaz do externího vyhledávání: bez uvozovek a řídicích znaků. */
export function sanitizeQuery(raw: unknown, max = 120): string {
  return String(raw ?? '')
    .replace(/["'\\<>{}()[\];]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function normalizeText(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
