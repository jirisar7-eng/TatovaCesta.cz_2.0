// Datové schránky (ISDS): ověření ID datové schránky orgánu veřejné moci
// z veřejného datového souboru Seznamu datových schránek (bez přihlášení,
// aktualizace zdroje každé 3 hodiny; ověřeno živě 19. 12. 2026, soubor
// OVM ~1,2 MB gzip XML). Webové služby ISDS (dsManage apod.) vyžadují
// přihlášení/certifikát, proto se nepoužívají. Ověřují se jen OVM
// (soudy, úřady, OSPOD); schránky fyzických osob se nehledají.
import zlib from 'zlib';
import {
  ConnectorHealth, ConnectorStatus, FetchFn, fetchWithTimeout, normalizeText,
} from './connectorCommon';

export interface IsdsBox {
  id: string;
  name: string;
  ico: string;
  city: string;
  type: string;
}

export interface IsdsVerifyResult {
  success: boolean;
  source: string;
  sourceLabel: string;
  fetchedAt: string;
  isCached: boolean;
  warning?: string;
  error?: string;
  found: boolean;
  matches: IsdsBox[];
  totalBoxes: number;
}

const DATAFILE = 'https://www.datovka.gov.cz/sds/datafile.do?format=xml&service=seznam_ds_ovm';
const LABEL = 'Seznam datových schránek / ISDS (externí zdroj)';
const TTL_MS = 12 * 60 * 60 * 1000;
const MAX_BYTES = 40 * 1024 * 1024; // XML po rozbalení ~17 MB (19 tis. OVM)

function xmlText(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}>([^<]*)</${tag}>`));
  return m ? m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : '';
}

export function parseIsdsOvmXml(xml: string): IsdsBox[] {
  const boxes: IsdsBox[] = [];
  for (const match of xml.matchAll(/<box>([\s\S]*?)<\/box>/g)) {
    const block = match[1];
    const id = xmlText(block, 'id').toLowerCase();
    const name = xmlText(block, 'tradeName');
    if (!id || !name) continue;
    boxes.push({
      id, name,
      ico: xmlText(block, 'ico'),
      city: xmlText(block, 'city'),
      type: xmlText(block, 'type') || 'OVM',
    });
  }
  return boxes;
}

export function isValidBoxId(raw: string): boolean {
  return /^[a-z0-9]{7}$/.test(String(raw || '').trim().toLowerCase());
}

export class IsdsConnector {
  private boxes: IsdsBox[] | null = null;
  private fetchedAt = 0;
  private health = new ConnectorHealth();
  constructor(private fetchFn: FetchFn = fetch as any) {}

  private async load(force = false): Promise<{ boxes: IsdsBox[]; cached: boolean; stale: boolean }> {
    const fresh = this.boxes && Date.now() - this.fetchedAt < TTL_MS;
    if (fresh && !force) return { boxes: this.boxes!, cached: true, stale: false };
    try {
      const res = await fetchWithTimeout(this.fetchFn, DATAFILE, {}, 30000);
      if (!res.ok) throw new Error(`Seznam datových schránek vrátil HTTP ${res.status}.`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_BYTES) throw new Error('Datový soubor ISDS je větší než povolený limit.');
      const xml = (buf[0] === 0x1f && buf[1] === 0x8b ? zlib.gunzipSync(buf) : buf).toString('utf8');
      const boxes = parseIsdsOvmXml(xml);
      if (!boxes.length) throw new Error('Datový soubor ISDS neobsahuje žádné záznamy OVM.');
      this.boxes = boxes;
      this.fetchedAt = Date.now();
      this.health.ok();
      return { boxes, cached: false, stale: false };
    } catch (err: any) {
      this.health.fail(err?.message);
      if (this.boxes) return { boxes: this.boxes, cached: true, stale: true };
      throw err;
    }
  }

  /** Ověření podle ID schránky, IČO, nebo části názvu instituce. */
  async verify(input: { id?: string; ico?: string; name?: string }): Promise<IsdsVerifyResult> {
    const base = { source: 'ISDS', sourceLabel: LABEL };
    try {
      const { boxes, cached, stale } = await this.load();
      let matches: IsdsBox[] = [];
      if (input.id) {
        const id = String(input.id).trim().toLowerCase();
        if (!isValidBoxId(id)) {
          return { ...base, success: false, fetchedAt: new Date(this.fetchedAt).toISOString(), isCached: cached, found: false, matches: [], totalBoxes: boxes.length, error: 'ID datové schránky má 7 znaků (písmena a číslice).' };
        }
        matches = boxes.filter((b) => b.id === id);
      } else if (input.ico) {
        const ico = String(input.ico).replace(/\D/g, '').padStart(8, '0');
        matches = boxes.filter((b) => b.ico.replace(/\D/g, '').padStart(8, '0') === ico);
      } else if (input.name) {
        const needle = normalizeText(String(input.name));
        if (needle.length < 3) {
          return { ...base, success: false, fetchedAt: new Date(this.fetchedAt).toISOString(), isCached: cached, found: false, matches: [], totalBoxes: boxes.length, error: 'Zadejte alespoň 3 znaky názvu instituce.' };
        }
        matches = boxes.filter((b) => normalizeText(b.name).includes(needle)).slice(0, 20);
      } else {
        return { ...base, success: false, fetchedAt: new Date(this.fetchedAt).toISOString(), isCached: cached, found: false, matches: [], totalBoxes: boxes.length, error: 'Zadejte ID datové schránky, IČO, nebo název instituce.' };
      }
      return {
        ...base, success: true, fetchedAt: new Date(this.fetchedAt).toISOString(),
        isCached: cached, found: matches.length > 0, matches, totalBoxes: boxes.length,
        warning: stale ? 'Seznam datových schránek se nepodařilo obnovit. Ověřuji proti poslední úspěšně stažené kopii.' : undefined,
      };
    } catch {
      return {
        ...base, success: false, fetchedAt: new Date().toISOString(), isCached: false,
        found: false, matches: [], totalBoxes: 0,
        error: 'Seznam datových schránek se nepodařilo stáhnout. ID ověřte prosím přímo na datovka.gov.cz.',
      };
    }
  }

  status(): ConnectorStatus {
    return {
      id: 'ISDS', name: 'Datové schránky (ISDS, OVM)', provider: 'Digitální a informační agentura',
      endpoint: DATAFILE, configured: true,
      note: 'Veřejný datový soubor orgánů veřejné moci bez přihlášení, cache 12 h. Služby ISDS s přihlášením se nepoužívají; fyzické osoby se neověřují.',
      lastSuccessAt: this.health.lastSuccessAt, lastErrorAt: this.health.lastErrorAt,
      lastError: this.health.lastError, cacheEntries: this.boxes ? this.boxes.length : 0,
    };
  }
}

export const isdsConnector = new IsdsConnector();
