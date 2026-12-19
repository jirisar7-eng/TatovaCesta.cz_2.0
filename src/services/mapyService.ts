// Mapy.cz API (klíč Jiřího, patří do trezoru jako MAPY_API_KEY) +
// fallback OpenStreetMap/Nominatim. Geokódování podle uliční adresy
// (dotaz jen na název instituce vrací u Mapy.cz prázdný seznam —
// ověřeno živě hlavním agentem 19. 12. 2026). Klíč se nikdy neloguje
// ani nevrací; chyby nesou jen HTTP stav. Cache šetří kvótu.
import { resolveSecret, markSecretVerified } from './vaultConfigService';

export interface GeoResult {
  lat: number;
  lng: number;
  name: string;
  address?: string;
  source: 'mapy' | 'nominatim';
  cached: boolean;
}

export interface GeoSuggestion { name: string; label?: string; lat?: number; lng?: number; source: 'mapy' | 'nominatim' }

type FetchFn = (url: string, init?: any) => Promise<any>;
type KeyResolver = () => Promise<{ value: string | null; source: 'vault' | 'env' | 'missing' }>;

const MAPY_BASE = 'https://api.mapy.cz/v1';
const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const GEOCODE_TTL_MS = 24 * 60 * 60 * 1000;
const SUGGEST_TTL_MS = 60 * 60 * 1000;

export function parseMapyGeocode(data: any): Omit<GeoResult, 'cached'> | null {
  const item = data?.items?.[0];
  const lat = Number(item?.position?.lat);
  const lng = Number(item?.position?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng, name: String(item.name || ''), address: item.location ? String(item.location) : undefined, source: 'mapy' };
}

export function parseNominatimGeocode(data: any): Omit<GeoResult, 'cached'> | null {
  const item = Array.isArray(data) ? data[0] : data;
  const lat = Number(item?.lat);
  const lng = Number(item?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng, name: String(item.display_name || ''), source: 'nominatim' };
}

export class MapyService {
  private cache = new Map<string, { value: any; at: number }>();
  private stats = { mapyCalls: 0, nominatimCalls: 0, cacheHits: 0, lastSuccessAt: null as string | null, lastError: null as string | null, lastErrorAt: null as string | null };
  constructor(
    private fetchFn: FetchFn = fetch as any,
    private keyResolver: KeyResolver = () => resolveSecret('MAPY_API_KEY'),
  ) {}

  private cached<T>(key: string, ttl: number): T | null {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < ttl) { this.stats.cacheHits++; return hit.value; }
    return null;
  }
  private store(key: string, value: any) { this.cache.set(key, { value, at: Date.now() }); }

  private async call(url: string, provider: 'mapy' | 'nominatim'): Promise<any> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      if (provider === 'mapy') this.stats.mapyCalls++; else this.stats.nominatimCalls++;
      const res = await this.fetchFn(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'TataMaPravo/2.0 (+https://tatovacesta.cz)', Accept: 'application/json' },
      });
      if (!res.ok) throw new Error(`${provider === 'mapy' ? 'Mapy.cz' : 'Nominatim'} vrátil HTTP ${res.status}.`);
      const data = await res.json();
      this.stats.lastSuccessAt = new Date().toISOString();
      this.stats.lastError = null;
      return data;
    } catch (err: any) {
      this.stats.lastError = String(err?.message || 'chyba sítě').slice(0, 200);
      this.stats.lastErrorAt = new Date().toISOString();
      throw err;
    } finally { clearTimeout(timer); }
  }

  /** Geokódování uliční adresy; bez klíče pravdivě fallback Nominatim. */
  async geocode(query: string): Promise<GeoResult | null> {
    const q = String(query || '').trim().slice(0, 200);
    if (!q) return null;
    const hit = this.cached<GeoResult>(`geo:${q.toLowerCase()}`, GEOCODE_TTL_MS);
    if (hit) return { ...hit, cached: true };
    const { value: apiKey } = await this.keyResolver();
    if (apiKey) {
      try {
        const data = await this.call(`${MAPY_BASE}/geocode?query=${encodeURIComponent(q)}&lang=cs&limit=3&apikey=${encodeURIComponent(apiKey)}`, 'mapy');
        const parsed = parseMapyGeocode(data);
        if (parsed) {
          markSecretVerified('MAPY_API_KEY').catch(() => {});
          const result = { ...parsed, cached: false };
          this.store(`geo:${q.toLowerCase()}`, result);
          return result;
        }
      } catch { /* fallback níže */ }
    }
    try {
      const data = await this.call(`${NOMINATIM_BASE}/search?format=json&limit=1&addressdetails=1&q=${encodeURIComponent(q)}`, 'nominatim');
      const parsed = parseNominatimGeocode(data);
      if (!parsed) return null;
      const result = { ...parsed, cached: false };
      this.store(`geo:${q.toLowerCase()}`, result);
      return result;
    } catch { return null; }
  }

  /** Reverzní geokódování pro kontrolu souřadnic registru. */
  async reverseGeocode(lat: number, lng: number): Promise<GeoResult | null> {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    const key = `rgeo:${lat.toFixed(5)},${lng.toFixed(5)}`;
    const hit = this.cached<GeoResult>(key, GEOCODE_TTL_MS);
    if (hit) return { ...hit, cached: true };
    const { value: apiKey } = await this.keyResolver();
    if (apiKey) {
      try {
        const data = await this.call(`${MAPY_BASE}/rgeocode?lon=${lng}&lat=${lat}&lang=cs&apikey=${encodeURIComponent(apiKey)}`, 'mapy');
        const parsed = parseMapyGeocode(data) || (data?.items?.[0] ? { lat, lng, name: String(data.items[0].name || ''), source: 'mapy' as const } : null);
        if (parsed) {
          const result = { ...parsed, cached: false };
          this.store(key, result);
          return result;
        }
      } catch { /* fallback níže */ }
    }
    try {
      const data = await this.call(`${NOMINATIM_BASE}/reverse?format=json&lat=${lat}&lon=${lng}`, 'nominatim');
      const parsed = parseNominatimGeocode(data);
      if (!parsed) return null;
      const result = { ...parsed, cached: false };
      this.store(key, result);
      return result;
    } catch { return null; }
  }

  /** Našeptávač míst a bodů zájmu (úřady); bez klíče Nominatim search. */
  async suggest(query: string): Promise<GeoSuggestion[]> {
    const q = String(query || '').trim().slice(0, 120);
    if (q.length < 3) return [];
    const hit = this.cached<GeoSuggestion[]>(`sug:${q.toLowerCase()}`, SUGGEST_TTL_MS);
    if (hit) return hit;
    const { value: apiKey } = await this.keyResolver();
    let items: GeoSuggestion[] = [];
    if (apiKey) {
      try {
        const data = await this.call(`${MAPY_BASE}/suggest?query=${encodeURIComponent(q)}&lang=cs&limit=5&apikey=${encodeURIComponent(apiKey)}`, 'mapy');
        items = (data?.items || []).map((item: any) => ({
          name: String(item.name || ''), label: item.label ? String(item.label) : undefined,
          lat: Number(item.position?.lat) || undefined, lng: Number(item.position?.lon) || undefined,
          source: 'mapy' as const,
        })).filter((i: GeoSuggestion) => i.name);
      } catch { items = []; }
    }
    if (!items.length) {
      try {
        const data = await this.call(`${NOMINATIM_BASE}/search?format=json&limit=5&q=${encodeURIComponent(q)}`, 'nominatim');
        items = (Array.isArray(data) ? data : []).map((item: any) => ({
          name: String(item.display_name || ''), lat: Number(item.lat) || undefined,
          lng: Number(item.lon) || undefined, source: 'nominatim' as const,
        })).filter((i: GeoSuggestion) => i.name);
      } catch { items = []; }
    }
    this.store(`sug:${q.toLowerCase()}`, items);
    return items;
  }

  async status() {
    const { source } = await this.keyResolver();
    return {
      id: 'MAPY', name: 'Mapy.cz API', provider: 'Seznam.cz / Mapy.cz',
      endpoint: MAPY_BASE,
      configured: source !== 'missing',
      keySource: source,
      note: source === 'missing'
        ? 'Klíč MAPY_API_KEY není nastavený (trezor ani .env) — používá se fallback OpenStreetMap/Nominatim.'
        : `Klíč nastavený (${source === 'vault' ? 'trezor' : '.env'}), hodnota se nikdy nezobrazuje. Fallback Nominatim, cache geokódování 24 h.`,
      lastSuccessAt: this.stats.lastSuccessAt,
      lastErrorAt: this.stats.lastErrorAt,
      lastError: this.stats.lastError,
      cacheEntries: this.cache.size,
      calls: { mapy: this.stats.mapyCalls, nominatim: this.stats.nominatimCalls, cacheHits: this.stats.cacheHits },
    };
  }
}

export const mapyService = new MapyService();
