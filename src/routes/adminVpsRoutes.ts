import { Router, Request, Response } from 'express';
import { requireAuth, requireRole, requirePermission } from '../middleware/authMiddleware';
import { AuditService } from '../services/auditService';
import https from 'https';
import http from 'http';
import { URL } from 'url';

const router = Router();

// Bezpečné řízení TLS certifikátů: v produkci vyžadujeme platný certifikát (rejectUnauthorized: true),
// ignorování certifikátu je povoleno pouze pokud je výslovně povoleno proměnnou ALLOW_INSECURE_PODMAN_TLS=true
const allowInsecureTls = process.env.ALLOW_INSECURE_PODMAN_TLS === 'true';
const httpsAgent = new https.Agent({ rejectUnauthorized: !allowInsecureTls });
const httpAgent = new http.Agent();

/**
 * Vrátí konfigurovanou URL adresu nebo socket pro REST API kontejnerového
 * runtime (Docker, případně Podman v Docker-kompatibilním režimu).
 * Bez výslovné konfigurace vrací null: žádná natvrdo zadaná interní adresa
 * a žádné tvrzení, který runtime na serveru běží — to bez odpovědi API nevíme.
 */
function getContainerApiUrl(): string | null {
  let url = (process.env.PODMAN_API_URL || process.env.DOCKER_HOST || '').trim();
  if (!url || url.toLowerCase() === 'off') return null;
  if (url.startsWith('tcp://')) {
    url = url.replace('tcp://', 'http://');
  }
  return url.replace(/\/+$/, '');
}

const NOT_CONFIGURED_MESSAGE =
  'Rozhraní pro správu kontejnerů není na serveru nakonfigurováno. Stav kontejnerů proto nelze zobrazit.';
const UNAVAILABLE_MESSAGE =
  'Rozhraní pro správu kontejnerů je momentálně nedostupné. Stav kontejnerů nelze ověřit.';

export type ContainerApiErrorCategory =
  | 'not_configured' | 'socket_missing' | 'permission' | 'dns' | 'connect' | 'timeout' | 'tls' | 'http' | 'unknown';

export function categorizeContainerApiError(err: any, httpStatus?: number): ContainerApiErrorCategory {
  if (httpStatus) return 'http';
  const code = String(err?.code || '');
  const msg = String(err?.message || err || '');
  if (msg.includes('NOT_CONFIGURED')) return 'not_configured';
  if (msg.includes('TIMEOUT') || code === 'ETIMEDOUT') return 'timeout';
  if (code === 'ENOENT') return 'socket_missing';
  if (code === 'EACCES' || code === 'EPERM') return 'permission';
  if (code === 'ENOTFOUND' || code === 'EAI_AGAIN') return 'dns';
  if (code === 'ECONNREFUSED' || code === 'ECONNRESET' || code === 'EPIPE') return 'connect';
  if (/CERT|TLS|SSL/i.test(code + msg)) return 'tls';
  return 'unknown';
}

const CATEGORY_HINTS: Record<ContainerApiErrorCategory, string> = {
  not_configured: 'Na serveru není nastavené připojení k runtime (DOCKER_HOST/PODMAN_API_URL). Bezpečná cesta je omezená socket-proxy jen pro seznam, logy a restart.',
  socket_missing: 'Nakonfigurovaný socket v kontejneru aplikace neexistuje (není připojený). Docker socket se do aplikace přímo nepřipojuje; použijte omezenou socket-proxy.',
  permission: 'Runtime odmítl přístup kvůli oprávnění. Zkontrolujte oprávnění socket-proxy, ne rozšiřování práv aplikace.',
  dns: 'Název služby runtime se v interní síti nepřeložil. Zkontrolujte, že proxy běží na stejné interní síti jako aplikace.',
  connect: 'Spojeni k runtime bylo odmítnuté nebo přerušené. Zkontrolujte, že proxy běží a poslouchá na interní síti.',
  timeout: 'Runtime neodpověděl v časovém limitu.',
  tls: 'Ověření TLS certifikátu runtime selhalo.',
  http: 'Runtime odpověděl chybovým HTTP kódem.',
  unknown: 'Neznámá chyba spojení s runtime.',
};

/** Diagnostika bez interní adresy, cesty socketu i tajemství. */
export function containerApiDiagnostics(category?: ContainerApiErrorCategory, httpStatus?: number, latencyMs?: number) {
  const url = getContainerApiUrl();
  const transport = !url ? 'none' : url.startsWith('unix://') ? 'socket' : url.startsWith('https://') ? 'https' : 'http';
  return {
    configured: Boolean(url),
    transport,
    ...(category ? { category, hint: CATEGORY_HINTS[category] } : {}),
    ...(httpStatus ? { httpStatus } : {}),
    ...(latencyMs !== undefined ? { latencyMs } : {}),
  };
}

/**
 * Sanitizuje identifikátor kontejneru pro zamezení path traversal / injection
 */
function sanitizeContainerId(input: string | null | undefined): string | null {
  if (!input) return null;
  const clean = String(input).trim();
  if (/^[a-zA-Z0-9_.-]{1,128}$/.test(clean)) {
    return clean;
  }
  return null;
}

/**
 * Pomocná funkce pro odeslání HTTP/HTTPS požadavku na REST API kontejnerového runtime
 */
async function callContainerApi(
  path: string,
  method: string = 'GET',
  body: any = null,
  timeoutMs: number = 7000
): Promise<{ status: number; data: any; raw: string }> {
  const baseUrl = getContainerApiUrl();
  if (!baseUrl) throw new Error('CONTAINER_API_NOT_CONFIGURED');
  const token = process.env.PODMAN_API_TOKEN || process.env.DOCKER_API_TOKEN;

  // Podpora Unix domain socket (např. unix:///var/run/docker.sock)
  if (baseUrl.startsWith('unix://')) {
    const socketPath = baseUrl.replace('unix://', '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;

    return new Promise((resolve, reject) => {
      const reqOptions: http.RequestOptions = {
        socketPath,
        path: cleanPath,
        method,
        headers: {
          'Accept': 'application/json, text/plain, */*',
          'Host': 'localhost',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        timeout: timeoutMs,
      };

      const req = http.request(reqOptions, (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const buffer = Buffer.concat(chunks);
          const raw = buffer.toString('binary');
          let parsed: any = null;
          try {
            parsed = JSON.parse(buffer.toString('utf-8'));
          } catch {
            parsed = buffer.toString('utf-8');
          }
          resolve({
            status: res.statusCode || 500,
            data: parsed,
            raw,
          });
        });
      });

      req.on('error', (err) => reject(err));
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('CONTAINER_API_TIMEOUT'));
      });

      if (body) {
        const payload = typeof body === 'string' ? body : JSON.stringify(body);
        req.setHeader('Content-Type', 'application/json');
        req.setHeader('Content-Length', Buffer.byteLength(payload));
        req.write(payload);
      }
      req.end();
    });
  }

  const targetUrl = new URL(path.startsWith('/') ? path : `/${path}`, baseUrl);
  const isHttps = targetUrl.protocol === 'https:';
  const transport = isHttps ? https : http;

  return new Promise((resolve, reject) => {
    const reqOptions: http.RequestOptions = {
      hostname: targetUrl.hostname,
      port: targetUrl.port || (isHttps ? 443 : 80),
      path: targetUrl.pathname + targetUrl.search,
      method,
      agent: isHttps ? httpsAgent : httpAgent,
      headers: {
        'Accept': 'application/json, text/plain, */*',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      timeout: timeoutMs,
    };

    const req = transport.request(reqOptions, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk) => chunks.push(chunk));

      res.on('end', () => {
        const buffer = Buffer.concat(chunks);
        const raw = buffer.toString('binary');
        let parsed: any = null;
        try {
          parsed = JSON.parse(buffer.toString('utf-8'));
        } catch {
          parsed = buffer.toString('utf-8');
        }

        resolve({
          status: res.statusCode || 500,
          data: parsed,
          raw,
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('CONTAINER_API_TIMEOUT'));
    });

    if (body) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      req.setHeader('Content-Type', 'application/json');
      req.setHeader('Content-Length', Buffer.byteLength(payload));
      req.write(payload);
    }

    req.end();
  });
}

/**
 * Odstraní 8-bytové hlavičky multiplexovaného log streamu runtime
 */
function cleanDockerLogsStream(rawBin: string): string {
  if (!rawBin) return '';
  const buf = Buffer.from(rawBin, 'binary');
  // Pokud stream obsahuje Docker log header (bajt 0 je 1 pro stdout nebo 2 pro stderr, bajty 1-3 jsou 0)
  if (buf.length >= 8 && (buf[0] === 1 || buf[0] === 2) && buf[1] === 0 && buf[2] === 0 && buf[3] === 0) {
    let result = '';
    let offset = 0;
    while (offset < buf.length) {
      if (
        offset + 8 <= buf.length &&
        (buf[offset] === 1 || buf[offset] === 2) &&
        buf[offset + 1] === 0 &&
        buf[offset + 2] === 0 &&
        buf[offset + 3] === 0
      ) {
        const frameSize = buf.readUInt32BE(offset + 4);
        const frameEnd = Math.min(offset + 8 + frameSize, buf.length);
        result += buf.toString('utf-8', offset + 8, frameEnd);
        offset = offset + 8 + frameSize;
      } else {
        result += buf.toString('utf-8', offset, offset + 1);
        offset++;
      }
    }
    return result;
  }
  return buf.toString('utf-8');
}

/**
 * Formátuje pole kontejnerů do tabulkového výstupu ve stylu `docker ps`
 */
function formatContainersAsCliTable(containers: any[]): string {
  if (!Array.isArray(containers) || containers.length === 0) {
    return 'Žádné aktivní kontejnerové procesy nebyly nalezeny.';
  }

  const header = 'CONTAINER ID   IMAGE                          COMMAND                  CREATED         STATUS                  PORTS                   NAMES';
  const rows = containers.map((c) => {
    const rawId = c.Id || c.id || c.ID || '';
    const id = rawId.substring(0, 12).padEnd(14);
    const image = (c.Image || c.image || 'unknown').substring(0, 30).padEnd(31);
    const command = (c.Command || c.command || '').substring(0, 24).padEnd(25);

    let createdStr = '';
    if (typeof c.Created === 'number') {
      createdStr = new Date(c.Created * 1000).toLocaleTimeString('cs-CZ');
    } else if (c.Created) {
      createdStr = String(c.Created).substring(0, 15);
    }
    const created = createdStr.padEnd(16);

    const status = (c.Status || c.status || c.State || c.state || 'Running').substring(0, 22).padEnd(24);

    let portsStr = '';
    if (Array.isArray(c.Ports)) {
      portsStr = c.Ports.map((p: any) =>
        p.PublicPort ? `${p.PublicPort}:${p.PrivatePort || ''}` : p.PrivatePort ? `${p.PrivatePort}` : ''
      )
        .filter(Boolean)
        .join(', ');
    } else if (typeof c.Ports === 'string') {
      portsStr = c.Ports;
    }
    const ports = portsStr.substring(0, 22).padEnd(24);

    let namesStr = '';
    if (Array.isArray(c.Names)) {
      namesStr = c.Names.join(', ');
    } else if (c.Names || c.name) {
      namesStr = String(c.Names || c.name);
    }
    const names = namesStr.replace(/^\//, '');

    return `${id}${image}${command}${created}${status}${ports}${names}`;
  });

  return [header, ...rows].join('\n');
}

/**
 * Načte seznam kontejnerů přes REST API runtime (Docker-kompatibilní endpointy)
 */
async function fetchContainersList(): Promise<{ success: boolean; containers: any[]; errorCode?: string; diagnostics: ReturnType<typeof containerApiDiagnostics> }> {
  if (!getContainerApiUrl()) {
    return { success: false, containers: [], errorCode: 'NOT_CONFIGURED', diagnostics: containerApiDiagnostics('not_configured') };
  }
  const apiPaths = [
    '/v1.41/containers/json?all=true',
    '/containers/json?all=true',
  ];

  let lastErrorCode = 'UNAVAILABLE';
  let lastCategory: ContainerApiErrorCategory = 'unknown';
  let lastHttpStatus: number | undefined;
  const started = Date.now();

  for (const path of apiPaths) {
    try {
      const res = await callContainerApi(path, 'GET', null, 5000);
      if (res.status >= 200 && res.status < 300 && Array.isArray(res.data)) {
        return { success: true, containers: res.data, diagnostics: containerApiDiagnostics(undefined, res.status, Date.now() - started) };
      }
      lastErrorCode = `HTTP_${res.status}`;
      lastCategory = 'http';
      lastHttpStatus = res.status;
    } catch (err: any) {
      // Do odpovědi ani logu UI nepatří interní adresa/cesta socketu, jen kód.
      lastErrorCode = err?.code || err?.message || 'UNAVAILABLE';
      lastCategory = categorizeContainerApiError(err);
    }
  }

  return { success: false, containers: [], errorCode: lastErrorCode, diagnostics: containerApiDiagnostics(lastCategory, lastHttpStatus, Date.now() - started) };
}

// GET /api/admin/vps/status - Načte stav kontejnerů z REST API runtime
router.get('/status', requireAuth, requireRole('SUPER_ADMIN'), async (req: Request, res: Response) => {
  const configured = Boolean(getContainerApiUrl());
  const result = await fetchContainersList();
  if (result.success) {
    return res.json({
      success: true,
      configured,
      status: formatContainersAsCliTable(result.containers),
      containers: result.containers,
      diagnostics: result.diagnostics,
    });
  }
  const message = configured ? UNAVAILABLE_MESSAGE : NOT_CONFIGURED_MESSAGE;
  return res.status(503).json({
    success: false,
    configured,
    error: message,
    status: `[NEDOSTUPNÉ]\n${message}`,
    containers: [],
    diagnostics: result.diagnostics,
  });
});

// GET /api/admin/vps/logs - Načte logy kontejneru z REST API runtime
router.get('/logs', requireAuth, requireRole('SUPER_ADMIN'), requirePermission('system.logs'), async (req: Request, res: Response) => {
  const configured = Boolean(getContainerApiUrl());
  const rawTail = parseInt(String(req.query.tail || '150'), 10);
  const tail = Math.min(Math.max(Number.isFinite(rawTail) ? rawTail : 150, 10), 1000);
  const requestedContainer = sanitizeContainerId(req.query.container as string);

  const listResult = await fetchContainersList();
  if (!listResult.success) {
    const message = configured ? UNAVAILABLE_MESSAGE : NOT_CONFIGURED_MESSAGE;
    return res.status(503).json({
      success: false,
      configured,
      error: message,
      logs: `[NEDOSTUPNÉ]\n${message}`,
      diagnostics: listResult.diagnostics,
    });
  }
  if (!listResult.containers.length) {
    return res.json({
      success: false,
      configured,
      error: 'Runtime nevrátil žádné kontejnery.',
      logs: 'Runtime nevrátil žádné kontejnery, logy proto nelze zobrazit.',
    });
  }

  const containers = listResult.containers;
  let targetContainer: any = null;

  if (requestedContainer) {
    targetContainer = containers.find((c: any) => {
      const id = c.Id || c.id || c.ID || '';
      const names = Array.isArray(c.Names) ? c.Names.join(' ') : String(c.Names || c.name || '');
      return id.includes(requestedContainer) || names.includes(requestedContainer);
    });
  }

  if (!targetContainer) {
    targetContainer = containers.find((c: any) => {
      const names = Array.isArray(c.Names) ? c.Names.join(' ') : String(c.Names || c.name || '');
      return names.includes('app') || names.includes('dev3') || names.includes('tatovacesta');
    }) || containers[0];
  }

  const rawContainerId = targetContainer.Id || targetContainer.id || targetContainer.ID;
  const containerId = sanitizeContainerId(rawContainerId) || 'unknown';
  const containerName = Array.isArray(targetContainer.Names)
    ? targetContainer.Names[0]
    : targetContainer.Names || targetContainer.name || containerId;

  const logPaths = [
    `/v1.41/containers/${encodeURIComponent(containerId)}/logs?stdout=true&stderr=true&tail=${tail}&timestamps=true`,
    `/containers/${encodeURIComponent(containerId)}/logs?stdout=true&stderr=true&tail=${tail}&timestamps=true`,
  ];

  for (const logPath of logPaths) {
    try {
      const logRes = await callContainerApi(logPath, 'GET', null, 7000);
      if (logRes.status >= 200 && logRes.status < 300) {
        const rawLogText = typeof logRes.data === 'string' ? logRes.raw : JSON.stringify(logRes.data);
        const cleanLogs = cleanDockerLogsStream(rawLogText);
        return res.json({
          success: true,
          configured,
          logs: cleanLogs || '[Runtime nevrátil žádné řádky logů]',
          containerId,
          containerName,
        });
      }
    } catch {
      // Zkusíme další cestu; interní detaily chyby do odpovědi nepatří.
    }
  }

  return res.status(502).json({
    success: false,
    configured,
    error: `Nepodařilo se stáhnout logy pro kontejner ${containerName}.`,
    logs: `[NEDOSTUPNÉ]\nNepodařilo se získat logy pro kontejner "${containerName}".`,
  });
});

// POST /api/admin/vps/update - Restartuje kontejner přes REST API runtime
router.post('/update', requireAuth, requireRole('SUPER_ADMIN'), async (req: Request, res: Response) => {
  const configured = Boolean(getContainerApiUrl());
  if (!configured) {
    return res.status(503).json({ success: false, configured, error: NOT_CONFIGURED_MESSAGE });
  }

  const listResult = await fetchContainersList();
  if (!listResult.success || !listResult.containers.length) {
    return res.status(503).json({
      success: false,
      configured,
      error: listResult.success ? 'Runtime nevrátil žádné kontejnery.' : UNAVAILABLE_MESSAGE,
    });
  }

  const appContainer = listResult.containers.find((c: any) => {
    const names = Array.isArray(c.Names) ? c.Names.join(' ') : String(c.Names || c.name || '');
    return names.includes('app') || names.includes('dev3') || names.includes('tatovacesta');
  }) || listResult.containers[0];

  const rawContainerId = appContainer.Id || appContainer.id || appContainer.ID;
  const containerId = sanitizeContainerId(rawContainerId);
  if (!containerId) {
    return res.status(400).json({
      success: false,
      configured,
      error: 'Neplatný identifikátor kontejneru',
    });
  }

  const containerName = Array.isArray(appContainer.Names) ? appContainer.Names[0] : appContainer.name || containerId;

  // Restart je úspěšný jen tehdy, když ho runtime potvrdí (2xx). Dříve se
  // stav odpovědi ignoroval a UI hlásilo úspěch i při odmítnutí.
  let restartStatus: number | null = null;
  for (const restartPath of [
    `/v1.41/containers/${encodeURIComponent(containerId)}/restart`,
    `/containers/${encodeURIComponent(containerId)}/restart`,
  ]) {
    try {
      const restartRes = await callContainerApi(restartPath, 'POST', null, 10000);
      restartStatus = restartRes.status;
      if (restartStatus >= 200 && restartStatus < 300) break;
    } catch {
      restartStatus = null;
    }
  }

  if (restartStatus === null || restartStatus < 200 || restartStatus >= 300) {
    return res.status(502).json({
      success: false,
      configured,
      error: `Runtime restart kontejneru "${containerName}" nepotvrdil. Kontejner nebyl restartován.`,
    });
  }

  await AuditService.recordLog(
    'VPS_CONTAINER_RESTART',
    'VPS',
    `SuperAdmin restartoval kontejner ${containerName} (${containerId})`,
    (req as any).user,
    req.ip || '127.0.0.1'
  );

  return res.json({
    success: true,
    configured,
    message: `Runtime potvrdil restart kontejneru "${containerName}".`,
  });
});

export default router;
