// Příprava napojení na Synthesis Control (vlna H, Jiří 18. 12. 2026).
// Stejný vzor jako ostatní projekty Synthesis: tři oddělené identity
// (API klíč projektu, licence instalace, admin účet/RBAC), entitlement
// přepínače rozhoduje Control, server je vynucuje. Výchozí stav VYPNUTO:
// bez env proměnných se nic nevolá a funkce zůstávají podle lokálního
// nastavení. Žádné klíče v kódu, jen env reference.
export interface ControlEntitlements { [key: string]: boolean }

const config = () => ({
  enabled: process.env.SYNTHESIS_CONTROL_ENABLED === 'true',
  baseUrl: process.env.SYNTHESIS_CONTROL_URL || '',
  apiKey: process.env.SYNTHESIS_API_KEY || '',
  licenceKey: process.env.SYNTHESIS_LICENCE_KEY || '',
  project: process.env.SYNTHESIS_PROJECT_SLUG || 'tata-ma-pravo',
});

export function controlConfigured(): boolean {
  const c = config();
  return c.enabled && Boolean(c.baseUrl && c.apiKey);
}

let cached: { at: number; value: ControlEntitlements } | null = null;

// Entitlement přepínače z Controlu. Když Control není zapnutý nebo
// neodpoví, vrací prázdné (fail-closed pro řízené funkce, lokální
// nastavení se tím nemění).
export async function fetchEntitlements(): Promise<ControlEntitlements> {
  if (!controlConfigured()) return {};
  if (cached && Date.now() - cached.at < 5 * 60 * 1000) return cached.value;
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl.replace(/\/$/, '')}/api/projects/${encodeURIComponent(c.project)}/entitlements`, {
      headers: { Authorization: `Bearer ${c.apiKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return {};
    const data: any = await res.json();
    const value: ControlEntitlements = data?.entitlements || {};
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

// Heartbeat instalace do Controlu. Volá se jen když je Control zapnutý.
export async function sendHeartbeat(version: string): Promise<boolean> {
  if (!controlConfigured()) return false;
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl.replace(/\/$/, '')}/api/projects/${encodeURIComponent(c.project)}/heartbeat`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${c.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ version, licence: c.licenceKey ? 'present' : 'absent', at: new Date().toISOString() }),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Rozcestník projektů z Controlu (vlna N). Vrací null, když Control
// není zapnutý nebo neodpoví — volající použije statický katalog.
export interface ControlProject {
  slug: string;
  name?: string;
  description?: string;
  visible?: boolean;
  url?: string;
}

export async function fetchProjectCatalog(): Promise<ControlProject[] | null> {
  if (!controlConfigured()) return null;
  const c = config();
  try {
    const res = await fetch(`${c.baseUrl.replace(/\/$/, '')}/api/projects`, {
      headers: { Authorization: `Bearer ${c.apiKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const data: any = await res.json();
    const list = Array.isArray(data) ? data : data?.projects;
    return Array.isArray(list) ? list : null;
  } catch {
    return null;
  }
}
