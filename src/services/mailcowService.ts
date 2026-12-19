import https from 'https';
import http from 'http';
import tls from 'tls';
import net from 'net';
import { URL } from 'url';

export interface MailcowConfig {
  publicUrl: string;
  internalUrl?: string;
  internalIp?: string;
  apiUrl: string;
  apiKey: string;
  effectiveHost: string;
  effectiveTargetIp?: string;
  effectivePort: number;
  internalHost?: string;
  internalPort?: number;
  internalProtocol?: 'http:' | 'https:';
  discoveryHost?: string;
  discoveryPort?: number;
  internalTlsVerify: boolean;
  internalTlsCa?: string;
  internalTlsName?: string;
}

export interface MailcowMailbox {
  username: string;
  name: string;
  active: number | boolean | string;
  quota: number;
  quota_used?: number;
  domain?: string;
  local_part?: string;
  created?: string;
  modified?: string;
  messages?: number;
}

export type MailcowTargetKind = 'internal' | 'public';
export type MailcowErrorCategory = 'timeout' | 'dns' | 'connect' | 'tls' | 'http' | 'misconfigured' | 'unknown';

export interface MailcowAttemptDiagnostic {
  target: MailcowTargetKind;
  category: MailcowErrorCategory | 'ok';
  durationMs: number;
  httpStatus?: number;
}

export interface MailcowHealthResult {
  status: 'OK' | 'UNAVAILABLE' | 'UNAUTHORIZED' | 'MISCONFIGURED' | 'TIMEOUT';
  healthy: boolean;
  httpStatus?: number;
  latencyMs?: number;
  publicUrl: string;
  dnsHostname: string;
  targetPort: number;
  targetKind: MailcowTargetKind;
  errorCategory?: MailcowErrorCategory;
  attempts: MailcowAttemptDiagnostic[];
  sniHostname: string;
  tlsValidation: boolean;
  tlsValidationNote?: string;
  apiKeyConfigured: boolean;
  mailboxesCount?: number;
  message: string;
}

export class MailcowRequestError extends Error {
  readonly category: MailcowErrorCategory;
  readonly attempts: MailcowAttemptDiagnostic[];
  constructor(message: string, category: MailcowErrorCategory, attempts: MailcowAttemptDiagnostic[] = []) {
    super(message);
    this.name = 'MailcowRequestError';
    this.category = category;
    this.attempts = attempts;
  }
}

export const translateMailcowError = (msg: string | string[]): string => {
  if (!msg) return 'Neznámá chyba Mailcow API.';
  const raw = Array.isArray(msg) ? msg.join(', ') : String(msg);
  const lowercaseMsg = raw.toLowerCase();

  if (lowercaseMsg.includes('password_complexity') || lowercaseMsg.includes('complexity') || lowercaseMsg.includes('password_too_short')) {
    return 'Heslo nesplňuje požadavky na složitost (musí obsahovat velká i malá písmena, čísla a speciální znaky, např. !@#$%^&*).';
  }
  if (lowercaseMsg.includes('invalid_quota') || lowercaseMsg.includes('quota')) {
    return 'Zadaná neplatná velikost schránky.';
  }
  if (lowercaseMsg.includes('mailbox_exists') || lowercaseMsg.includes('exists') || lowercaseMsg.includes('already exists')) {
    return 'Tato e-mailová schránka v Mailcow již existuje.';
  }
  if (lowercaseMsg.includes('authentication failed') || lowercaseMsg.includes('unauthorized') || lowercaseMsg.includes('invalid api-key')) {
    return 'Mailcow API odmítlo autorizaci (neplatný nebo odmítnutý API klíč). Zkontrolujte konfiguraci MAILCOW_API_KEY.';
  }
  if (lowercaseMsg.includes('domain_not_found') || lowercaseMsg.includes('domain does not exist')) {
    return 'Doména tatovacesta.cz není v Mailcow nakonfigurována nebo aktivována.';
  }
  if (lowercaseMsg.includes('mailbox_added') || lowercaseMsg.includes('success')) {
    return 'Operace proběhla úspěšně.';
  }
  // Neznámý text z upstreamu nepředáváme dál doslovně (může nést interní detaily).
  return 'Mailcow API vrátilo chybu. Operaci se nepodařilo dokončit.';
};

/**
 * Je cíl prokazatelně privátní (Docker služba bez tečky, *.internal/.local,
 * localhost nebo privátní/loopback IP)? Jen u takového interního cíle smí
 * být TLS ověření uvolněné, protože interní nginx Mailcow na 8443
 * prezentuje certifikát, který nesedí na veřejný hostname (v produkci
 * ověřeno: interní pokus padá na TLS za ~13 ms, veřejná cesta timeoutuje).
 * Veřejná cesta ověřuje vždy, bez výjimky.
 */
export const isPrivateMailcowHost = (host?: string): boolean => {
  if (!host) return false;
  const h = host.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return false;
  if (h === 'localhost' || h === '::1') return true;
  if (!h.includes('.') && !h.includes(':')) return true; // název Docker služby, např. nginx-mailcow
  if (h.endsWith('.internal') || h.endsWith('.local')) return true;
  const v4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
  }
  return h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:');
};

/**
 * Reads Mailcow configuration from environment variables with fallback to internal Docker bridge IP
 */
export const getMailcowConfig = (): MailcowConfig => {
  const publicUrlRaw = process.env.MAILCOW_PUBLIC_URL || process.env.MAILCOW_URL || 'https://mail.tatovacesta.cz';
  const cleanPublicUrl = publicUrlRaw.trim().replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');

  const internalUrlRaw = process.env.MAILCOW_INTERNAL_URL || '';
  const cleanInternalUrl = internalUrlRaw ? internalUrlRaw.trim().replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '') : undefined;

  const internalIp = (process.env.MAILCOW_INTERNAL_IP || process.env.MAILCOW_IP || '').trim() || undefined;

  let parsedPublic: URL;
  try {
    parsedPublic = new URL(cleanPublicUrl);
  } catch {
    parsedPublic = new URL('https://mail.tatovacesta.cz');
  }
  const effectiveHost = (process.env.MAILCOW_SNI || process.env.MAILCOW_HOST || parsedPublic.hostname || 'mail.tatovacesta.cz').trim();
  const effectivePort = parseInt(parsedPublic.port || (parsedPublic.protocol === 'http:' ? '80' : '443'), 10);
  const apiKey = (process.env.MAILCOW_API_KEY || '').trim();

  // Explicitní interní URL musí skutečně určit cíl spojení. Dřív se z ní
  // četla jen IP a hostname/port/protokol se zahodily, takže požadavek vždy
  // mířil na veřejný hostname — z kontejneru na interní Mailcow síti pak
  // visel na veřejné cestě (hairpin/firewall) až do timeoutu.
  const internalDefaultPort = (() => {
    const parsed = parseInt(process.env.MAILCOW_INTERNAL_PORT || '', 10);
    return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : 8443;
  })();
  let internalHost: string | undefined;
  let internalPort: number | undefined;
  let internalProtocol: 'http:' | 'https:' | undefined;
  let effectiveTargetIp: string | undefined = internalIp;
  if (cleanInternalUrl) {
    try {
      const parsedInternal = new URL(cleanInternalUrl);
      internalHost = parsedInternal.hostname;
      internalProtocol = parsedInternal.protocol === 'http:' ? 'http:' : 'https:';
      // Interní nginx Mailcow poslouchá na HTTPS 8443 (ověřeno v produkci:
      // 8443 vrací 200, 443 spojení odmítá). Explicitní port v URL platí.
      internalPort = parseInt(parsedInternal.port || (internalProtocol === 'http:' ? '80' : String(internalDefaultPort)), 10);
      if (/^(\d{1,3}\.){3}\d{1,3}$/.test(parsedInternal.hostname)) {
        effectiveTargetIp = parsedInternal.hostname;
      }
    } catch {
      // Neplatná interní URL se ignoruje; diagnostika pak pravdivě ukáže veřejný cíl.
    }
  } else if (internalIp) {
    internalHost = effectiveHost;
    internalProtocol = 'https:';
    internalPort = internalDefaultPort;
  }

  // Aplikace běží na sdílené Docker síti s Mailcow (viz compose), kde je
  // nginx Mailcow dostupný pod názvem služby. Bez explicitní interní adresy
  // se v produkci zkusí nejdřív tato interní cesta (TLS se dál ověřuje proti
  // veřejnému hostname) a teprve při selhání veřejná adresa.
  const discoveryDisabled = ['0', 'false', 'no'].includes((process.env.MAILCOW_INTERNAL_DISCOVERY || '').trim().toLowerCase());
  const explicitDiscoveryHost = (process.env.MAILCOW_INTERNAL_HOST || '').trim() || undefined;
  const discoveryHost = !internalHost && !discoveryDisabled
    ? explicitDiscoveryHost || (process.env.NODE_ENV === 'production' ? 'nginx-mailcow' : undefined)
    : undefined;

  // TLS interního cíle: výchozí ověření platí všude kromě prokazatelně
  // privátního interního cíle, kde certifikát interního nginx nesedí na
  // veřejné jméno. Plné ověření i interně lze zapnout dodáním interní CA
  // (MAILCOW_INTERNAL_CA, PEM) nebo MAILCOW_INTERNAL_TLS_VERIFY=true;
  // MAILCOW_INTERNAL_TLS_NAME určuje jméno, proti kterému se ověřuje.
  // Veřejný cíl tyto volby nikdy neovlivní.
  const internalTlsCaRaw = (process.env.MAILCOW_INTERNAL_CA || '').trim();
  const internalTlsCa = internalTlsCaRaw ? internalTlsCaRaw.replace(/\\n/g, '\n') : undefined;
  const internalTlsName = (process.env.MAILCOW_INTERNAL_TLS_NAME || '').trim() || undefined;
  const tlsVerifyOverride = (process.env.MAILCOW_INTERNAL_TLS_VERIFY || '').trim().toLowerCase();
  const internalTargetHost = internalHost || discoveryHost;
  const internalIsPrivate = isPrivateMailcowHost(internalTargetHost) || isPrivateMailcowHost(effectiveTargetIp);
  const internalTlsVerify = internalTlsCa
    ? true
    : tlsVerifyOverride === 'true'
      ? true
      : tlsVerifyOverride === 'false'
        ? internalIsPrivate ? false : true
        : !internalIsPrivate;

  return {
    publicUrl: cleanPublicUrl,
    internalUrl: cleanInternalUrl,
    internalIp,
    apiUrl: `${cleanPublicUrl}/api/v1`,
    apiKey,
    effectiveHost,
    effectiveTargetIp,
    effectivePort,
    internalHost,
    internalPort,
    internalProtocol,
    discoveryHost,
    discoveryPort: discoveryHost ? internalDefaultPort : undefined,
    internalTlsVerify,
    internalTlsCa,
    internalTlsName,
  };
};

export const isMailcowConfigured = (): boolean => {
  const { apiKey } = getMailcowConfig();
  return Boolean(apiKey && apiKey.length > 0);
};

export const safeLogMailcow = (
  endpoint: string,
  statusCode?: number | string,
  extra?: { mailboxesCount?: number; errorMsg?: string; durationMs?: number }
) => {
  let logLine = `[Mailcow] Request: ${endpoint} | Status: ${statusCode ?? 'N/A'}`;
  if (extra?.durationMs !== undefined) logLine += ` (${extra.durationMs}ms)`;
  if (extra?.mailboxesCount !== undefined) logLine += ` | Mailboxes loaded: ${extra.mailboxesCount}`;
  if (extra?.errorMsg) logLine += ` | Network error: ${extra.errorMsg.replace(/(\d{1,3}\.){3}\d{1,3}(:\d+)?/g, '[interní adresa]')}`;

  console.log(logLine);
};

interface HttpRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  endpoint: string; // e.g. '/api/v1/get/mailbox/all'
  body?: any;
  timeoutMs?: number;
}

interface HttpResponse {
  status: number;
  statusText: string;
  data: any;
  durationMs: number;
  targetKind: MailcowTargetKind;
  attempts: MailcowAttemptDiagnostic[];
}

interface MailcowTarget {
  kind: MailcowTargetKind;
  protocol: 'http:' | 'https:';
  hostname: string;
  port: number;
  lookupIp?: string;
  tlsVerify: boolean;
  tlsCa?: string;
  tlsName?: string;
}

const buildMailcowTargets = (config: MailcowConfig): MailcowTarget[] => {
  const targets: MailcowTarget[] = [];
  if (config.internalHost) {
    targets.push({
      kind: 'internal',
      protocol: config.internalProtocol || 'https:',
      hostname: config.internalHost,
      port: config.internalPort || 8443,
      lookupIp: config.effectiveTargetIp,
      tlsVerify: config.internalTlsVerify,
      tlsCa: config.internalTlsCa,
      tlsName: config.internalTlsName || config.effectiveHost,
    });
  } else if (config.discoveryHost) {
    targets.push({
      kind: 'internal', protocol: 'https:', hostname: config.discoveryHost, port: config.discoveryPort || 8443,
      tlsVerify: config.internalTlsVerify, tlsCa: config.internalTlsCa, tlsName: config.internalTlsName || config.effectiveHost,
    });
  }
  const publicProtocol = config.publicUrl.startsWith('http://') ? 'http:' : 'https:';
  const publicTarget: MailcowTarget = {
    kind: 'public',
    protocol: publicProtocol as 'http:' | 'https:',
    hostname: config.effectiveHost,
    port: config.effectivePort,
    // Veřejná cesta ověřuje certifikát vždy; interní volby ji nikdy neuvolní.
    tlsVerify: true,
    tlsName: config.effectiveHost,
  };
  if (!targets.some((t) => t.hostname === publicTarget.hostname && t.port === publicTarget.port && t.protocol === publicTarget.protocol && !t.lookupIp)) {
    targets.push(publicTarget);
  }
  return targets;
};

export const describeMailcowTargets = (): MailcowTargetKind[] =>
  buildMailcowTargets(getMailcowConfig()).map((t) => t.kind);

export const describeMailcowTls = (): Array<{ kind: MailcowTargetKind; tlsVerify: boolean }> =>
  buildMailcowTargets(getMailcowConfig()).map((t) => ({ kind: t.kind, tlsVerify: t.protocol === 'https:' && t.tlsVerify }));

const classifyMailcowError = (err: any): MailcowErrorCategory => {
  const code = String(err?.code || '');
  if (err?.message === 'MAILCOW_TIMEOUT' || code === 'ETIMEDOUT') return 'timeout';
  if (['ENOTFOUND', 'EAI_AGAIN', 'ENODATA'].includes(code)) return 'dns';
  if (['ECONNREFUSED', 'ECONNRESET', 'EHOSTUNREACH', 'ENETUNREACH', 'EPIPE'].includes(code)) return 'connect';
  if (code.startsWith('ERR_TLS') || code.startsWith('CERT_') || code === 'DEPTH_ZERO_SELF_SIGNED_CERT' || code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' || code === 'SELF_SIGNED_CERT_IN_CHAIN') return 'tls';
  return 'unknown';
};

const mailcowErrorMessage = (category: MailcowErrorCategory): string => {
  switch (category) {
    case 'timeout': return 'Mailcow API neodpovědělo včas (vypršel časový limit spojení).';
    case 'dns': return 'Nepodařilo se přeložit adresu Mailcow serveru (DNS). Služba je momentálně nedostupná.';
    case 'tls': return 'Nepodařilo se ověřit zabezpečené spojení s Mailcow serverem (TLS). Služba je momentálně nedostupná.';
    default: return 'Nepodařilo se připojit k Mailcow serveru. Služba je momentálně nedostupná.';
  }
};

/**
 * Creates a compliant lookup function for Node.js https/http requests that routes
 * DNS resolution directly to target IP while keeping TLS SNI and cert verification intact.
 */
export const createTargetLookup = (targetIp: string) => {
  return (hostname: string, options: any, callback: any) => {
    let cb = callback;
    let opts = options;
    if (typeof options === 'function') {
      cb = options;
      opts = {};
    }
    if (typeof cb !== 'function') return;

    if (!targetIp || typeof targetIp !== 'string' || !targetIp.trim()) {
      const err: any = new Error('MAILCOW_TARGET_IP_UNAVAILABLE');
      err.code = 'ENOTFOUND';
      return cb(err);
    }

    const cleanIp = targetIp.trim();
    const isIpv6 = cleanIp.includes(':');
    const family = isIpv6 ? 6 : 4;

    // Node.js 19+ (and autoSelectFamily) passes { all: true }
    // When options.all is true, callback MUST receive an array of objects: [{ address, family }]
    if (opts && opts.all) {
      return cb(null, [{ address: cleanIp, family }]);
    } else {
      return cb(null, cleanIp, family);
    }
  };
};

/**
 * Performs a request to Mailcow API. Interní cíl (explicitní interní URL/IP,
 * případně název služby na sdílené Docker síti) se zkouší první, veřejná
 * adresa je fallback. Veřejná cesta ověřuje TLS certifikát vždy; u
 * prokazatelně privátního interního cíle je ověření výchozí uvolněné,
 * protože certifikát interního nginx nesedí na veřejné jméno (plné ověření
 * zapne MAILCOW_INTERNAL_CA). SNI + Host dál nesou veřejné jméno.
 * Celkový časový limit
 * platí pro všechny pokusy dohromady, ne jen pro nečinnost socketu.
 */
export const makeMailcowRequest = async (opts: HttpRequestOptions): Promise<HttpResponse> => {
  const config = getMailcowConfig();
  const startTime = Date.now();

  if (!config.apiKey) {
    safeLogMailcow(opts.endpoint, 'CONFIG_MISSING', { errorMsg: 'MAILCOW_API_KEY is not defined in environment' });
    throw new MailcowRequestError('Mailcow API není nakonfigurováno (chybí MAILCOW_API_KEY v .env).', 'misconfigured');
  }

  const payload = opts.body ? JSON.stringify(opts.body) : undefined;
  const totalTimeoutMs = opts.timeoutMs || 8000;
  const deadline = startTime + totalTimeoutMs;
  const targets = buildMailcowTargets(config);
  const attempts: MailcowAttemptDiagnostic[] = [];
  let lastError: MailcowRequestError | null = null;

  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    // První (interní) pokus nesmí spotřebovat celý rozpočet, aby zbyl čas na fallback.
    const attemptTimeout = i < targets.length - 1 ? Math.min(remaining, Math.max(300, Math.floor(totalTimeoutMs / 2))) : remaining;
    const attemptStart = Date.now();
    try {
      const response = await new Promise<{ status: number; statusText: string; data: any }>((resolve, reject) => {
        const transport = target.protocol === 'https:' ? https : http;
        const reqOptions: https.RequestOptions = {
          method: opts.method,
          hostname: target.hostname,
          port: target.port,
          path: opts.endpoint,
          headers: {
            'X-API-Key': config.apiKey,
            'Accept': 'application/json',
            'Host': config.effectiveHost,
            ...(payload
              ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }
              : {}),
          },
          timeout: attemptTimeout,
        };
        if (target.protocol === 'https:') {
          const sniName = target.tlsName || config.effectiveHost;
          if (!net.isIP(sniName)) reqOptions.servername = sniName;
          reqOptions.rejectUnauthorized = target.tlsVerify;
          if (target.tlsCa) reqOptions.ca = target.tlsCa;
          if (target.tlsVerify) {
            const identity = target.tlsName || config.effectiveHost;
            reqOptions.checkServerIdentity = (_host, cert) => tls.checkServerIdentity(identity, cert);
          }
          if (target.lookupIp) reqOptions.lookup = createTargetLookup(target.lookupIp);
        }

        let settled = false;
        const fail = (err: any) => { if (!settled) { settled = true; reject(err); } };
        const req = transport.request(reqOptions, (res) => {
          const chunks: Buffer[] = [];
          let size = 0;
          res.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > 5 * 1024 * 1024) {
              req.destroy(new Error('MAILCOW_RESPONSE_TOO_LARGE'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('end', () => {
            if (settled) return;
            settled = true;
            const rawData = Buffer.concat(chunks).toString('utf-8');
            let parsedData: any = null;
            try { parsedData = rawData ? JSON.parse(rawData) : null; } catch { parsedData = rawData; }
            resolve({ status: res.statusCode || 500, statusText: res.statusMessage || '', data: parsedData });
          });
          res.on('error', fail);
        });
        // Tvrdý deadline pokusu: socket timeout sám o sobě DNS ani pomalé
        // stahování odpovědi neomezí.
        const timer = setTimeout(() => req.destroy(new Error('MAILCOW_TIMEOUT')), attemptTimeout);
        req.on('close', () => clearTimeout(timer));
        req.on('timeout', () => req.destroy(new Error('MAILCOW_TIMEOUT')));
        req.on('error', fail);
        if (payload) req.write(payload);
        req.end();
      });

      attempts.push({ target: target.kind, category: 'ok', durationMs: Date.now() - attemptStart, httpStatus: response.status });
      return { ...response, durationMs: Date.now() - startTime, targetKind: target.kind, attempts };
    } catch (err: any) {
      const category = classifyMailcowError(err);
      attempts.push({ target: target.kind, category, durationMs: Date.now() - attemptStart });
      safeLogMailcow(opts.endpoint, category.toUpperCase(), { errorMsg: `${target.kind} target failed`, durationMs: Date.now() - attemptStart });
      lastError = new MailcowRequestError(mailcowErrorMessage(category), category, [...attempts]);
      // Zápisové operace se na další cíl opakují jen tehdy, když požadavek
      // prokazatelně neodešel (DNS / odmítnuté spojení / TLS handshake). Po timeoutu mohl
      // Mailcow operaci provést a opakování by hlásilo falešnou chybu.
      const safeToRetry = opts.method === 'GET' || category === 'dns' || category === 'connect' || category === 'tls';
      if (!safeToRetry) break;
    }
  }

  if (lastError) throw lastError;
  throw new MailcowRequestError(mailcowErrorMessage('timeout'), 'timeout', attempts);
};

/**
 * Fetch all mailboxes from Mailcow API
 */
export const getMailcowMailboxes = async (): Promise<MailcowMailbox[]> => {
  const response = await makeMailcowRequest({
    method: 'GET',
    endpoint: '/api/v1/get/mailbox/all',
  });

  if (response.status === 401 || response.status === 403) {
    safeLogMailcow('/api/v1/get/mailbox/all', response.status, { errorMsg: 'Unauthorized' });
    throw new Error('Mailcow API odmítlo autorizaci (neplatný nebo odmítnutý API klíč).');
  }

  if (response.status === 404) {
    safeLogMailcow('/api/v1/get/mailbox/all', response.status, { errorMsg: 'Endpoint not found' });
    throw new Error('Mailcow API endpoint nebyl nalezen. Zkontrolujte nastavení URL.');
  }

  if (response.status >= 500) {
    safeLogMailcow('/api/v1/get/mailbox/all', response.status, { errorMsg: `Server error ${response.status}` });
    throw new Error(`Mailcow server vrátil interní chybu (${response.status}).`);
  }

  const rawData = response.data;

  // Handle single error object from Mailcow like {"type":"error","msg":"..."}
  if (rawData && typeof rawData === 'object' && !Array.isArray(rawData)) {
    if (rawData.type === 'error' || rawData.type === 'danger') {
      safeLogMailcow('/api/v1/get/mailbox/all', response.status, { errorMsg: String(rawData.msg) });
      throw new Error(translateMailcowError(rawData.msg));
    }

    // If it's a map/dictionary of mailboxes keyed by email: { "user@tatovacesta.cz": { ... } }
    const values = Object.values(rawData);
    if (values.length > 0 && typeof values[0] === 'object' && (values[0] as any)?.username) {
      const mailboxes = values as MailcowMailbox[];
      safeLogMailcow('/api/v1/get/mailbox/all', response.status, { mailboxesCount: mailboxes.length, durationMs: response.durationMs });
      return mailboxes;
    }
  }

  if (Array.isArray(rawData)) {
    if (rawData.length > 0 && rawData[0]?.type === 'danger') {
      safeLogMailcow('/api/v1/get/mailbox/all', response.status, { errorMsg: String(rawData[0].msg) });
      throw new Error(translateMailcowError(rawData[0].msg));
    }
    const mailboxes = rawData as MailcowMailbox[];
    safeLogMailcow('/api/v1/get/mailbox/all', response.status, { mailboxesCount: mailboxes.length, durationMs: response.durationMs });
    return mailboxes;
  }

  safeLogMailcow('/api/v1/get/mailbox/all', response.status, { mailboxesCount: 0, durationMs: response.durationMs });
  return [];
};

/**
 * Fetch all configured domains from Mailcow API
 */
export const getMailcowDomains = async (): Promise<any[]> => {
  const response = await makeMailcowRequest({
    method: 'GET',
    endpoint: '/api/v1/get/domain/all',
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('Mailcow API odmítlo autorizaci.');
  }

  if (!response.data) return [];
  if (Array.isArray(response.data)) return response.data;
  if (typeof response.data === 'object') return Object.values(response.data);
  return [];
};

/**
 * Create a new mailbox in Mailcow
 */
export const createMailcowMailbox = async (
  email: string,
  name: string,
  password: string,
  quota: number = 3072
): Promise<any> => {
  const [local_part, domain] = email.split('@');
  if (!local_part || !domain) {
    throw new Error('Neplatný formát e-mailu. Zadejte jméno před zavináčem.');
  }

  const formattedLocalPart = local_part.toLowerCase().trim();
  const formattedDomain = domain.toLowerCase().trim();
  const formattedQuota = parseInt(String(quota), 10) || 3072;

  const response = await makeMailcowRequest({
    method: 'POST',
    endpoint: '/api/v1/add/mailbox',
    body: {
      local_part: formattedLocalPart,
      domain: formattedDomain,
      password,
      name: name.trim(),
      active: 1,
      quota: formattedQuota,
    },
  });

  safeLogMailcow('/api/v1/add/mailbox', response.status);

  if (response.status === 401 || response.status === 403) {
    throw new Error('Mailcow API odmítlo autorizaci (neplatný API klíč).');
  }

  const data = response.data;
  if (response.status >= 400 || (data && (data.type === 'danger' || data.type === 'error'))) {
    throw new Error(translateMailcowError(data?.msg || `Chyba HTTP ${response.status}`));
  }

  if (Array.isArray(data) && data[0]?.type === 'danger') {
    throw new Error(translateMailcowError(data[0].msg));
  }

  return data;
};

/**
 * Delete a mailbox in Mailcow
 */
export const deleteMailcowMailbox = async (email: string): Promise<any> => {
  const cleanEmail = email.trim().toLowerCase();

  const response = await makeMailcowRequest({
    method: 'POST',
    endpoint: '/api/v1/delete/mailbox',
    body: { items: [cleanEmail] },
  });

  safeLogMailcow('/api/v1/delete/mailbox', response.status);

  if (response.status === 401 || response.status === 403) {
    throw new Error('Mailcow API odmítlo autorizaci (neplatný API klíč).');
  }

  const data = response.data;
  if (response.status >= 400 || (data && (data.type === 'danger' || data.type === 'error'))) {
    throw new Error(translateMailcowError(data?.msg || `Chyba HTTP ${response.status}`));
  }

  if (Array.isArray(data) && data[0]?.type === 'danger') {
    throw new Error(translateMailcowError(data[0].msg));
  }

  return data;
};

/**
 * Update mailbox password in Mailcow
 */
export const updateMailcowPassword = async (email: string, password: string): Promise<any> => {
  const cleanEmail = email.trim().toLowerCase();

  const response = await makeMailcowRequest({
    method: 'POST',
    endpoint: '/api/v1/edit/mailbox',
    body: { items: [cleanEmail], attr: { password } },
  });

  safeLogMailcow('/api/v1/edit/mailbox', response.status);

  if (response.status === 401 || response.status === 403) {
    throw new Error('Mailcow API odmítlo autorizaci (neplatný API klíč).');
  }

  const data = response.data;
  if (response.status >= 400 || (data && (data.type === 'danger' || data.type === 'error'))) {
    throw new Error(translateMailcowError(data?.msg || `Chyba HTTP ${response.status}`));
  }

  if (Array.isArray(data) && data[0]?.type === 'danger') {
    throw new Error(translateMailcowError(data[0].msg));
  }

  return data;
};

/**
 * Performs deep health check & diagnostics of Mailcow connectivity
 */
export const checkMailcowHealth = async (): Promise<MailcowHealthResult> => {
  const config = getMailcowConfig();
  const targets = buildMailcowTargets(config);
  const firstTarget = targets[0];
  const base = {
    publicUrl: config.publicUrl,
    dnsHostname: config.effectiveHost,
    targetPort: firstTarget?.port ?? config.effectivePort,
    targetKind: firstTarget?.kind ?? ('public' as MailcowTargetKind),
    sniHostname: config.effectiveHost,
    // Pravdivě podle prvního cíle: interní privátní cíl může mít ověření
    // uvolněné (certifikát interního nginx nesedí na veřejné jméno),
    // veřejná cesta ověřuje vždy.
    tlsValidation: firstTarget ? firstTarget.protocol === 'https:' && firstTarget.tlsVerify : true,
    tlsValidationNote: firstTarget && firstTarget.kind === 'internal' && firstTarget.protocol === 'https:' && !firstTarget.tlsVerify
      ? 'Interní cíl na privátní Docker síti: certifikát interního Mailcow se neověřuje proti veřejnému jménu. Veřejná cesta ověřuje vždy; plné ověření i interně zapne MAILCOW_INTERNAL_CA.'
      : undefined,
  };

  if (!config.apiKey) {
    return {
      ...base,
      status: 'MISCONFIGURED',
      healthy: false,
      errorCategory: 'misconfigured',
      attempts: [],
      apiKeyConfigured: false,
      message: 'Chybí konfigurace MAILCOW_API_KEY v proměnných prostředí.',
    };
  }

  try {
    const response = await makeMailcowRequest({
      method: 'GET',
      endpoint: '/api/v1/get/mailbox/all',
      timeoutMs: 6000,
    });
    const usedTarget = targets.find((t) => t.kind === response.targetKind);
    const common = {
      ...base,
      tlsValidation: usedTarget ? usedTarget.protocol === 'https:' && usedTarget.tlsVerify : base.tlsValidation,
      tlsValidationNote: usedTarget && usedTarget.kind === 'internal' && usedTarget.protocol === 'https:' && !usedTarget.tlsVerify
        ? base.tlsValidationNote
        : undefined,
      targetKind: response.targetKind,
      targetPort: targets.find((t) => t.kind === response.targetKind)?.port ?? base.targetPort,
      attempts: response.attempts,
      latencyMs: response.durationMs,
      apiKeyConfigured: true,
    };

    if (response.status === 401 || response.status === 403) {
      return {
        ...common,
        status: 'UNAUTHORIZED',
        healthy: false,
        httpStatus: response.status,
        errorCategory: 'http',
        message: 'Mailcow API odmítlo autorizaci (neplatný nebo odmítnutý API klíč).',
      };
    }

    if (response.status === 200) {
      let count = 0;
      if (Array.isArray(response.data)) count = response.data.length;
      else if (response.data && typeof response.data === 'object') count = Object.keys(response.data).length;
      return {
        ...common,
        status: 'OK',
        healthy: true,
        httpStatus: 200,
        mailboxesCount: count,
        message: `Mailcow API je dostupné přes ${response.targetKind === 'internal' ? 'interní síť' : 'veřejnou adresu'} (načteno ${count} schránek za ${response.durationMs}ms).`,
      };
    }

    return {
      ...common,
      status: 'UNAVAILABLE',
      healthy: false,
      httpStatus: response.status,
      errorCategory: 'http',
      message: `Mailcow API vrátilo HTTP kód ${response.status}.`,
    };
  } catch (err: any) {
    const category: MailcowErrorCategory = err instanceof MailcowRequestError ? err.category : 'unknown';
    const attempts: MailcowAttemptDiagnostic[] = err instanceof MailcowRequestError ? err.attempts : [];
    return {
      ...base,
      status: category === 'timeout' ? 'TIMEOUT' : 'UNAVAILABLE',
      healthy: false,
      errorCategory: category,
      attempts,
      latencyMs: attempts.reduce((sum, a) => sum + a.durationMs, 0) || undefined,
      apiKeyConfigured: true,
      message: err.message || 'Nepodařilo se navázat spojení s Mailcow serverem.',
    };
  }
};
