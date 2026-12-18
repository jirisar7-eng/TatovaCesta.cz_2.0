// Napojení na Synthesis Control (vlna H, Jiří 18. 12. 2026;
// kontrakt srovnaný s Control 1.20.22).
//
// Tři oddělené identity, nikdy se nemíchají:
//  - Synthesis API klíč projektu (SYNTHESIS_API_KEY) — jen
//    server-to-server, jen v env, posílá se výhradně jako
//    Bearer na ověřenou https adresu Controlu,
//  - licenční klíč instalace (SYNTHESIS_LICENCE_KEY) — hodnota
//    se do Controlu přes tento klient nikdy neposílá,
//  - admin účet člověka / RBAC — řeší administrace, ne klient.
//
// Výchozí stav VYPNUTO a fail-closed: bez
// SYNTHESIS_CONTROL_ENABLED=true, platné https adresy a API
// klíče se nic nevolá a přepínače z Controlu jsou prázdné
// (řízená funkce se bez potvrzení Controlu nezapne).
// Žádné klíče v kódu, jen env reference.
//
// Skutečné endpointy Controlu 1.20.22:
//  - POST /v1/project/heartbeat  (scope heartbeat)
//  - GET  /v1/project/features   (scope features:read)
//  - GET  /v1/public/projects    (veřejný rozcestník, bez klíče)
// Dřívější příprava vlny H volala /api/projects/... — takové
// cesty Control nemá, proto jsou opravené na výše uvedené.
// Hlášení auditů (reportAuditStatus) míří na navržený endpoint
// /v1/project/audit-status, který Control zatím NEMÁ
// (NOT_VERIFIED) — volá se jen ručně z administrace, nikdy
// automaticky, a neúspěch se pravdivě hlásí jako neodesláno.
import { APP_VERSION_RE, PROJECT_SLUG } from '../config/appVersion';

export interface ControlEntitlements { [key: string]: boolean }

// Whitelist schopností, který Control 1.20.22 v heartbeatu
// přijímá (PROJECT_CAPABILITIES). Jiná hodnota = celý
// heartbeat odmítnutý (400 invalid_capabilities).
export const CONTROL_CAPABILITIES = [
  'features', 'content', 'media', 'menu', 'licences', 'support', 'stats',
] as const;
export type ControlCapability = (typeof CONTROL_CAPABILITIES)[number];

// Schopnosti, které tento portál skutečně umí nabídnout
// Controlu. Licence instalace portál nevydává, proto chybí.
export const PROJECT_CAPABILITIES: ControlCapability[] = [
  'features', 'content', 'media', 'menu', 'support', 'stats',
];

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface ControlConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  project: string;
}

// Adresa Controlu musí být https bez přihlašovacích údajů
// v URL; http je přípustné jen pro lokální vývoj. Jinak by
// API klíč mohl odejít v otevřeném textu nebo cizímu serveru
// jen kvůli překlepu v env.
export function isValidControlBaseUrl(value: string): boolean {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.username || url.password) return false;
    if (url.protocol === 'https:') return url.hostname.includes('.');
    if (url.protocol === 'http:') {
      return url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    }
    return false;
  } catch {
    return false;
  }
}

const config = (): ControlConfig => ({
  enabled: process.env.SYNTHESIS_CONTROL_ENABLED === 'true',
  baseUrl: (process.env.SYNTHESIS_CONTROL_URL || '').replace(/\/$/, ''),
  apiKey: process.env.SYNTHESIS_API_KEY || '',
  project: process.env.SYNTHESIS_PROJECT_SLUG || PROJECT_SLUG,
});

/** Zapnuté a s platnou adresou (stačí pro veřejný rozcestník). */
export function controlBaseConfigured(): boolean {
  const c = config();
  return c.enabled && isValidControlBaseUrl(c.baseUrl) && SLUG_RE.test(c.project);
}

/** Plně nastavené včetně API klíče (heartbeat, přepínače, audity). */
export function controlConfigured(): boolean {
  const c = config();
  return controlBaseConfigured() && Boolean(c.apiKey);
}

export interface ControlConfigStatus {
  enabled: boolean;
  configured: boolean;
  project: string;
  /** Jen názvy chybějících/neplatných env, nikdy hodnoty. */
  missing: string[];
  identities: {
    apiKey: 'present' | 'absent';
    licenceKey: 'present' | 'absent';
    adminAccount: 'separate';
  };
}

/** Stav napojení pro administraci — bez jediné hodnoty tajemství. */
export function controlConfigStatus(): ControlConfigStatus {
  const c = config();
  const missing: string[] = [];
  if (!c.enabled) missing.push('SYNTHESIS_CONTROL_ENABLED');
  if (!isValidControlBaseUrl(c.baseUrl)) missing.push('SYNTHESIS_CONTROL_URL');
  if (!c.apiKey) missing.push('SYNTHESIS_API_KEY');
  if (!SLUG_RE.test(c.project)) missing.push('SYNTHESIS_PROJECT_SLUG');
  return {
    enabled: c.enabled,
    configured: controlConfigured(),
    project: SLUG_RE.test(c.project) ? c.project : PROJECT_SLUG,
    missing,
    identities: {
      apiKey: c.apiKey ? 'present' : 'absent',
      licenceKey: process.env.SYNTHESIS_LICENCE_KEY ? 'present' : 'absent',
      adminAccount: 'separate',
    },
  };
}

let cached: { at: number; value: ControlEntitlements } | null = null;

/** Jen pro testy: zahodí cache přepínačů. */
export function resetControlCacheForTests(): void {
  cached = null;
}

// Přepínače funkcí z Controlu (GET /v1/project/features).
// Když Control není zapnutý, projekt je prepared/archivovaný
// nebo neodpoví, vrací prázdné — fail-closed pro řízené
// funkce, lokální nastavení se tím nemění. Bere se jen
// doslovné true, cizí typy se nezapínají.
export async function fetchEntitlements(): Promise<ControlEntitlements> {
  if (!controlConfigured()) return {};
  if (cached && Date.now() - cached.at < 5 * 60 * 1000) return cached.value;
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl}/v1/project/features`, {
      headers: { Authorization: `Bearer ${c.apiKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return {};
    const data: any = await res.json();
    const features = data?.features;
    const value: ControlEntitlements = {};
    if (features && typeof features === 'object' && !Array.isArray(features)) {
      for (const [key, v] of Object.entries(features)) {
        if (v === true) value[key] = true;
      }
    }
    cached = { at: Date.now(), value };
    return value;
  } catch {
    return {};
  }
}

export async function entitlementEnabled(key: string): Promise<boolean> {
  const all = await fetchEntitlements();
  return all[key] === true;
}

// Heartbeat projektu do Controlu (POST /v1/project/heartbeat).
// Nese jen verzi a whitelist schopností — žádný licenční klíč,
// žádná data uživatelů. Volá se jen když je Control zapnutý.
export async function sendHeartbeat(version: string): Promise<boolean> {
  if (!controlConfigured()) return false;
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl}/v1/project/heartbeat`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${c.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        version: APP_VERSION_RE.test(version) ? version : null,
        capabilities: PROJECT_CAPABILITIES,
      }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Veřejný rozcestník projektů z Controlu
// (GET /v1/public/projects). Bez API klíče — klíč se na
// veřejný endpoint neposílá. Vrací null, když Control není
// zapnutý nebo neodpoví; volající použije statický katalog.
export interface ControlProject {
  slug: string;
  name?: string;
  description?: string;
  /** true jen pro aktivní kartu; prepared („připravujeme“) není běží. */
  visible?: boolean;
  url?: string;
}

export async function fetchProjectCatalog(): Promise<ControlProject[] | null> {
  if (!controlBaseConfigured()) return null;
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl}/v1/public/projects?lang=cs`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    const list = Array.isArray(data) ? data : data?.projects;
    if (!Array.isArray(list)) return null;
    return list
      .filter((p: any) => p && typeof p.slug === 'string' && SLUG_RE.test(p.slug))
      .map((p: any): ControlProject => ({
        slug: p.slug,
        name: typeof p.name === 'string' ? p.name : undefined,
        description: typeof p.description === 'string' ? p.description : undefined,
        visible: p.status === 'active',
        url: typeof p.url === 'string' ? p.url : undefined,
      }));
  } catch {
    return null;
  }
}

// --- Registrace projektu (příprava) ---
// Projekt v Controlu zakládá a aktivuje jen neomezený
// administrátor v Controlu; API klíč projekt sám nezaloží
// ani neaktivuje. Manifest je podklad pro to založení:
// stav prepared, skrytá karta, přepínače vypnuté — viditelnost
// není aktivace. Health/version cesty míří na endpointy
// tohoto portálu; absolutní adresu doplní až PUBLIC_BASE_URL.
export interface ProjectRegistrationManifest {
  manifestVersion: string;
  slug: string;
  name: { cs: string; sk: string };
  description: { cs: string; sk: string };
  status: 'prepared';
  card: { visibility: 'hidden'; publiclyVisible: false };
  version: string;
  capabilities: ControlCapability[];
  requestedScopes: string[];
  healthPath: '/api/health';
  versionPath: '/api/version';
  healthUrl: string | null;
  versionUrl: string | null;
  languages: ['cs', 'sk'];
  identities: {
    apiKey: 'server-env-only';
    licenceKey: 'separate';
    adminAccount: 'separate';
  };
}

export function buildProjectRegistrationManifest(version: string): ProjectRegistrationManifest {
  const publicBase = (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '');
  const publicBaseValid = isValidControlBaseUrl(publicBase);
  return {
    manifestVersion: '0.1.0',
    slug: controlConfigStatus().project,
    name: { cs: 'Táta má právo', sk: 'Tata má právo' },
    description: {
      cs: 'Hlavní portál Synthesis: situace, znalosti, praktická a krizová pomoc pro táty a rodiny.',
      sk: 'Hlavný portál Synthesis: situácie, znalosti, praktická a krízová pomoc pre otcov a rodiny.',
    },
    status: 'prepared',
    card: { visibility: 'hidden', publiclyVisible: false },
    version: APP_VERSION_RE.test(version) ? version : '0.0.0',
    capabilities: [...PROJECT_CAPABILITIES],
    // heartbeat + features:read běží v Controlu dnes;
    // audit:write je návrh pro hlášení auditů (NOT_VERIFIED).
    requestedScopes: ['heartbeat', 'features:read', 'audit:write'],
    healthPath: '/api/health',
    versionPath: '/api/version',
    healthUrl: publicBaseValid ? `${publicBase}/api/health` : null,
    versionUrl: publicBaseValid ? `${publicBase}/api/version` : null,
    languages: ['cs', 'sk'],
    identities: {
      apiKey: 'server-env-only',
      licenceKey: 'separate',
      adminAccount: 'separate',
    },
  };
}

// --- Hlášení stavu auditů / release gate ---
// Payload staví controlAuditReport.ts jen z agregátů a kódů
// (žádné texty nálezů, PII ani tajemství). Endpoint
// /v1/project/audit-status Control 1.20.22 zatím nemá
// (NOT_VERIFIED) — proto jen ruční odeslání z administrace
// a pravdivý výsledek, nikdy automatický interval a nikdy
// tvrzení „odesláno“ bez 2xx odpovědi.
export interface AuditStatusReport {
  project: string;
  version: string;
  evaluatedAt: string;
  verdict: string;
  isMergeable: boolean;
  summary: Record<string, number | string | null>;
  health: Record<string, string>;
  blockerCodes: string[];
  evidence: Record<string, string>;
}

export type AuditReportDelivery =
  | { sent: true; status: number }
  | { sent: false; reason: 'not_configured' | 'rejected' | 'unreachable'; status?: number };

export async function reportAuditStatus(report: AuditStatusReport): Promise<AuditReportDelivery> {
  if (!controlConfigured()) return { sent: false, reason: 'not_configured' };
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl}/v1/project/audit-status`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${c.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok
      ? { sent: true, status: res.status }
      : { sent: false, reason: 'rejected', status: res.status };
  } catch {
    return { sent: false, reason: 'unreachable' };
  }
}
