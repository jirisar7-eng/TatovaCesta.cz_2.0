import { resolve4, resolve6, resolveCname, resolveMx, resolveNs, resolveTxt } from 'node:dns/promises';

const VERCEL_API_URL = 'https://api.vercel.com/v2/domains';
const REQUEST_TIMEOUT_MS = 8000;

export type DnsErrorCategory =
  | 'not-configured'
  | 'auth'
  | 'domain-not-found'
  | 'rate-limit'
  | 'provider-error'
  | 'timeout'
  | 'network';

export interface DnsDiagnostic {
  /** Poskytovatel, u kterého aplikace DNS spravuje. */
  provider: string;
  domain: string;
  category: DnsErrorCategory | 'ok';
  httpStatus: number | null;
  /** Pravdivé vysvětlení pro admina, bez tajemství a interních adres. */
  hint: string;
  /** Jmenné servery domény z veřejného DNS (kdo DNS skutečně obsluhuje). */
  nameservers: string[];
}

export interface PublicDnsRecord {
  name: string;
  type: string;
  value: string;
}

export interface DnsRecordsResult {
  records: any[];
  error: string | null;
  configured: boolean;
  diagnostic: DnsDiagnostic;
  /** Záznamy z veřejného DNS, jen ke čtení; prázdné, když se nepodařilo zjistit. */
  publicRecords: PublicDnsRecord[];
}

function dnsConfig() {
  return {
    token: process.env.VERCEL_API_TOKEN,
    domain: process.env.VERCEL_DOMAIN || 'tatovacesta.cz',
    teamId: process.env.VERCEL_TEAM_ID,
  };
}

function providerUrl(domain: string, teamId?: string, suffix = ''): string {
  const url = `${VERCEL_API_URL}/${encodeURIComponent(domain)}/records${suffix}`;
  return teamId ? `${url}?teamId=${encodeURIComponent(teamId)}` : url;
}

async function providerFetch(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

export function categorizeProviderStatus(status: number): { category: DnsErrorCategory; hint: string } {
  if (status === 401 || status === 403) {
    return {
      category: 'auth',
      hint: 'Poskytovatel odmítl přístup (neplatný nebo nedostatečný přístupový klíč, případně doména patří jinému účtu/týmu).',
    };
  }
  if (status === 404) {
    return {
      category: 'domain-not-found',
      hint: 'Doména u tohoto poskytovatele neexistuje. DNS domény nejspíš obsluhuje jiný poskytovatel (viz jmenné servery níže), takže tady záznamy spravovat nejde.',
    };
  }
  if (status === 429) {
    return { category: 'rate-limit', hint: 'Poskytovatel dočasně omezil počet požadavků. Zkuste to prosím za chvíli.' };
  }
  return { category: 'provider-error', hint: 'Poskytovatel DNS vrátil chybu. Zkuste to prosím později.' };
}

/** Veřejný DNS náhled (jen čtení) — pravdivý stav i bez přístupu k poskytovateli. */
export async function getPublicDnsPreview(domain: string): Promise<{ nameservers: string[]; records: PublicDnsRecord[] }> {
  const records: PublicDnsRecord[] = [];
  const push = (type: string, values: string[]) => values.forEach((value) => records.push({ name: domain, type, value }));
  const [ns, a, aaaa, mx, txt, cname] = await Promise.allSettled([
    resolveNs(domain),
    resolve4(domain),
    resolve6(domain),
    resolveMx(domain),
    resolveTxt(domain),
    resolveCname(domain),
  ]);
  const nameservers = ns.status === 'fulfilled' ? ns.value : [];
  push('NS', nameservers);
  if (a.status === 'fulfilled') push('A', a.value);
  if (aaaa.status === 'fulfilled') push('AAAA', aaaa.value);
  if (mx.status === 'fulfilled') push('MX', mx.value.map((m) => `${m.priority} ${m.exchange}`));
  if (txt.status === 'fulfilled') push('TXT', txt.value.map((parts) => parts.join('')));
  if (cname.status === 'fulfilled') push('CNAME', cname.value);
  return { nameservers, records };
}

export async function getDnsRecords(): Promise<DnsRecordsResult> {
  const { token, domain, teamId } = dnsConfig();
  const preview = await getPublicDnsPreview(domain).catch(() => ({ nameservers: [] as string[], records: [] as PublicDnsRecord[] }));
  const base: Omit<DnsDiagnostic, 'category' | 'httpStatus' | 'hint'> = {
    provider: 'Vercel',
    domain,
    nameservers: preview.nameservers,
  };

  if (!token) {
    console.warn('[DNS] Přístup k DNS poskytovateli není na serveru nastavený.');
    return {
      records: [],
      error: 'Správa DNS není na serveru nastavená.',
      configured: false,
      diagnostic: {
        ...base,
        category: 'not-configured',
        httpStatus: null,
        hint: 'Na serveru chybí přístup k poskytovateli DNS. Níže je aspoň veřejný náhled záznamů (jen ke čtení).',
      },
      publicRecords: preview.records,
    };
  }

  try {
    const response = await providerFetch(providerUrl(domain, teamId), token);
    if (!response.ok) {
      const { category, hint } = categorizeProviderStatus(response.status);
      console.error(`[DNS] Poskytovatel vrátil HTTP ${response.status} (${category}) pro doménu ${domain}.`);
      return {
        records: [],
        error: 'DNS záznamy se nepodařilo načíst od poskytovatele.',
        configured: true,
        diagnostic: { ...base, category, httpStatus: response.status, hint },
        publicRecords: preview.records,
      };
    }
    const data = (await response.json()) as any;
    const records = Array.isArray(data) ? data : Array.isArray(data?.records) ? data.records : [];
    return {
      records,
      error: null,
      configured: true,
      diagnostic: { ...base, category: 'ok', httpStatus: response.status, hint: 'Spojení s poskytovatelem DNS funguje.' },
      publicRecords: preview.records,
    };
  } catch (err: any) {
    const isTimeout = err?.name === 'TimeoutError' || err?.name === 'AbortError';
    console.error('[DNS] Načtení záznamů selhalo:', err?.message);
    return {
      records: [],
      error: 'DNS záznamy se nepodařilo načíst od poskytovatele.',
      configured: true,
      diagnostic: {
        ...base,
        category: isTimeout ? 'timeout' : 'network',
        httpStatus: null,
        hint: isTimeout
          ? 'Poskytovatel DNS neodpověděl včas. Zkuste to prosím znovu.'
          : 'Nepodařilo se spojit s poskytovatelem DNS. Zkuste to prosím později.',
      },
      publicRecords: preview.records,
    };
  }
}

export async function addDnsRecord(domain: string, token: string, record: any) {
  const { teamId } = dnsConfig();
  const response = await providerFetch(providerUrl(domain, teamId), token, {
    method: 'POST',
    body: JSON.stringify(record),
  });
  if (!response.ok) {
    const { hint } = categorizeProviderStatus(response.status);
    console.error(`[DNS] Přidání záznamu selhalo: HTTP ${response.status}.`);
    throw new Error(`DNS záznam se nepodařilo přidat. ${hint}`);
  }
  return response.json();
}

export async function deleteDnsRecord(domain: string, token: string, recordId: string) {
  const { teamId } = dnsConfig();
  const response = await providerFetch(providerUrl(domain, teamId, `/${encodeURIComponent(recordId)}`), token, {
    method: 'DELETE',
  });
  if (!response.ok) {
    const { hint } = categorizeProviderStatus(response.status);
    console.error(`[DNS] Smazání záznamu selhalo: HTTP ${response.status}.`);
    throw new Error(`DNS záznam se nepodařilo smazat. ${hint}`);
  }
  return response.json();
}
