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
// Dvě úrovně napojení (Jiří 19. 12. 2026: napojit Táta na
// Control i Control/Muse):
//  - veřejná úroveň bez klíče: rozcestník projektů z Controlu
//    (GET /v1/public/projects) jede na kanonické adrese
//    control.tatovacesta.cz, dokud ho správce výslovně nevypne
//    SYNTHESIS_CONTROL_ENABLED=false; při výpadku Controlu se
//    použije statický katalog, nikdy vymyšlená data,
//  - autentizovaná úroveň fail-closed: heartbeat, přepínače
//    a hlášení auditů se volají jen se
//    SYNTHESIS_CONTROL_ENABLED=true a API klíčem projektu;
//    bez nich jsou přepínače prázdné (řízená funkce se bez
//    potvrzení Controlu nezapne).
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

// Kanonické veřejné adresy ekosystému. Nejsou to tajemství;
// env je smí přepsat (jiné prostředí), neplatná env hodnota
// napojení raději vypne, než aby klíč odešel jinam.
export const DEFAULT_CONTROL_BASE_URL = 'https://control.tatovacesta.cz';
export const DEFAULT_PUBLIC_BASE_URL = 'https://tatovacesta.cz';

interface ControlConfig {
  /** Autentizovaná úroveň výslovně zapnutá správcem. */
  enabled: boolean;
  /** Veřejný rozcestník povolený (nevypnutý výslovně). */
  publicCatalogEnabled: boolean;
  baseUrl: string;
  baseUrlFromEnv: boolean;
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

const config = (): ControlConfig => {
  const envUrl = (process.env.SYNTHESIS_CONTROL_URL || '').replace(/\/$/, '');
  return {
    enabled: process.env.SYNTHESIS_CONTROL_ENABLED === 'true',
    publicCatalogEnabled: process.env.SYNTHESIS_CONTROL_ENABLED !== 'false',
    baseUrl: envUrl || DEFAULT_CONTROL_BASE_URL,
    baseUrlFromEnv: Boolean(envUrl),
    apiKey: process.env.SYNTHESIS_API_KEY || '',
    project: process.env.SYNTHESIS_PROJECT_SLUG || PROJECT_SLUG,
  };
};

/**
 * Veřejný rozcestník smí jet: nevypnutý výslovně, platná
 * adresa (kanonická, nebo env) a platný slug. Bez klíče.
 */
export function controlBaseConfigured(): boolean {
  const c = config();
  return c.publicCatalogEnabled && isValidControlBaseUrl(c.baseUrl) && SLUG_RE.test(c.project);
}

/** Plně nastavené včetně API klíče (heartbeat, přepínače, audity). */
export function controlConfigured(): boolean {
  const c = config();
  return c.enabled && isValidControlBaseUrl(c.baseUrl)
    && SLUG_RE.test(c.project) && Boolean(c.apiKey);
}

export interface ControlConfigStatus {
  /** Autentizovaná úroveň (heartbeat/přepínače) zapnutá env. */
  enabled: boolean;
  configured: boolean;
  /** Veřejný rozcestník z Controlu povolený (bez klíče). */
  publicCatalog: 'enabled' | 'disabled';
  /** Veřejná adresa Controlu (není tajemství). */
  baseUrl: string;
  /** Vstup pro Muse dobrovolníka v Controlu. */
  muse: { pageUrl: string; manifestUrl: string; guideUrl: string };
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
  if (c.baseUrlFromEnv && !isValidControlBaseUrl(c.baseUrl)) {
    missing.push('SYNTHESIS_CONTROL_URL');
  }
  if (!c.apiKey) missing.push('SYNTHESIS_API_KEY');
  if (!SLUG_RE.test(c.project)) missing.push('SYNTHESIS_PROJECT_SLUG');
  const baseUrl = isValidControlBaseUrl(c.baseUrl) ? c.baseUrl : DEFAULT_CONTROL_BASE_URL;
  return {
    enabled: c.enabled,
    configured: controlConfigured(),
    publicCatalog: controlBaseConfigured() ? 'enabled' : 'disabled',
    baseUrl,
    muse: {
      pageUrl: `${baseUrl}/muse`,
      manifestUrl: `${baseUrl}/muse/connector.json`,
      guideUrl: `${baseUrl}/muse/navod`,
    },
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
let catalogCached: { at: number; value: ControlProject[] } | null = null;

/** Jen pro testy: zahodí cache přepínačů i rozcestníku. */
export function resetControlCacheForTests(): void {
  cached = null;
  catalogCached = null;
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
// veřejný endpoint neposílá. Cache 5 minut, při výpadku
// Controlu poslední známá verze; bez ní null a volající
// použije statický katalog. Vypnout jde výslovně
// SYNTHESIS_CONTROL_ENABLED=false.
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
  if (catalogCached && Date.now() - catalogCached.at < 5 * 60 * 1000) {
    return catalogCached.value;
  }
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl}/v1/public/projects?lang=cs`, {
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return catalogCached?.value ?? null;
    const data: any = await res.json();
    const list = Array.isArray(data) ? data : data?.projects;
    if (!Array.isArray(list)) return catalogCached?.value ?? null;
    const value = list
      .filter((p: any) => p && typeof p.slug === 'string' && SLUG_RE.test(p.slug))
      .map((p: any): ControlProject => ({
        slug: p.slug,
        name: typeof p.name === 'string' ? p.name : undefined,
        description: typeof p.description === 'string' ? p.description : undefined,
        visible: p.status === 'active',
        url: typeof p.url === 'string' ? p.url : undefined,
      }));
    catalogCached = { at: Date.now(), value };
    return value;
  } catch {
    return catalogCached?.value ?? null;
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
  healthUrl: string;
  versionUrl: string;
  languages: ['cs', 'sk'];
  identities: {
    apiKey: 'server-env-only';
    licenceKey: 'separate';
    adminAccount: 'separate';
  };
  /** Karta do veřejného rozcestníku Controlu (tvar /v1/public/projects). */
  directory: {
    slug: string;
    name: string;
    description: string;
    url: string;
    category: string;
    icon: string;
    accent: string;
    sortOrder: number;
    healthUrl: string;
    versionUrl: string;
  };
  /** Napojení na Control a vstup Muse dobrovolníka. */
  control: {
    baseUrl: string;
    publicProjectsUrl: string;
    musePageUrl: string;
    museManifestUrl: string;
    museGuideUrl: string;
    /**
     * Dobrovolnický Muse token v Controlu zatím platí jen pro
     * Bezpečně se Samem; pro Táta má právo je projekt připravený
     * tímto manifestem a zapnutí v Controlu dělá neomezený
     * administrátor. Nikdy netvrdit, že už běží.
     */
    museVolunteerProject: 'prepared-not-enabled-in-control';
    agentCapabilitiesPath: '/api/agent/capabilities';
    sofieProfilePath: '/sofie';
  };
}

export function buildProjectRegistrationManifest(version: string): ProjectRegistrationManifest {
  const envPublicBase = (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '');
  const publicBase = isValidControlBaseUrl(envPublicBase)
    ? envPublicBase
    : DEFAULT_PUBLIC_BASE_URL;
  const slug = controlConfigStatus().project;
  const controlBase = controlConfigStatus().baseUrl;
  return {
    manifestVersion: '0.2.0',
    slug,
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
    healthUrl: `${publicBase}/api/health`,
    versionUrl: `${publicBase}/api/version`,
    languages: ['cs', 'sk'],
    identities: {
      apiKey: 'server-env-only',
      licenceKey: 'separate',
      adminAccount: 'separate',
    },
    directory: {
      slug,
      name: 'Táta má právo',
      description: 'Hlavní projekt Synthesis pro táty a rodiny: situace, znalosti, praktická a krizová pomoc.',
      url: `${publicBase}/`,
      category: 'Web',
      icon: '⚖️',
      accent: '#5b4a8a',
      sortOrder: 10,
      healthUrl: `${publicBase}/api/health`,
      versionUrl: `${publicBase}/api/version`,
    },
    control: {
      baseUrl: controlBase,
      publicProjectsUrl: `${controlBase}/v1/public/projects?lang=cs`,
      musePageUrl: `${controlBase}/muse`,
      museManifestUrl: `${controlBase}/muse/connector.json`,
      museGuideUrl: `${controlBase}/muse/navod`,
      museVolunteerProject: 'prepared-not-enabled-in-control',
      agentCapabilitiesPath: '/api/agent/capabilities',
      sofieProfilePath: '/sofie',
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
