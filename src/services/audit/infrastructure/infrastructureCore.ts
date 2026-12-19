import http from 'http';
import https from 'https';
import os from 'os';
import { URL } from 'url';
import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { isPrismaAvailable, prisma } from '../../../db/prisma';
import { MinioStorageService } from '../../minioStorageService';
import { checkMailcowHealth } from '../../mailcowService';
import { sanitizeText, sanitizeInputData } from '../../qa/ai/sanitizer';
import {
  AuditFinding,
  AuditRecord,
  FindingSeverity,
  FindingStatus,
  AuditStatusType,
} from '../types';
import { AuditRegistryEngine } from '../auditRegistryEngine';

export interface InfrastructureAuditResult {
  timestamp: string;
  overallStatus: AuditStatusType;
  caddy: {
    status: AuditStatusType;
    httpsAvailable: boolean;
    statusCode?: number;
    tlsValid?: boolean;
    securityHeaders: Record<string, boolean>;
    details: string;
  };
  docker: {
    status: AuditStatusType;
    containersCount: number;
    runningContainers: number;
    containers: Array<{
      id: string;
      name: string;
      image: string;
      status: string;
      state: string;
      restartCount?: number;
    }>;
    systemStorage?: any;
    details: string;
  };
  postgresql: {
    status: AuditStatusType;
    connected: boolean;
    latencyMs?: number;
    details: string;
  };
  minio: {
    status: AuditStatusType;
    accessible: boolean;
    bucketExists: boolean;
    details: string;
  };
  mailcow: {
    status: AuditStatusType;
    accessible: boolean;
    details: string;
  };
  uptimeKumaAndHealth: {
    status: AuditStatusType;
    healthEndpointOk: boolean;
    details: string;
  };
  vpsResources: {
    status: AuditStatusType;
    cpuLoad: number[];
    totalRamMb: number;
    freeRamMb: number;
    ramUsagePercent: number;
    uptimeSeconds: number;
    details: string;
  };
  logs: {
    status: AuditStatusType;
    analyzedEntries: number;
    sanitized: boolean;
    errorCount: number;
    sampleErrorSnippet?: string;
    details: string;
  };
  findings: AuditFinding[];
}

export class InfrastructureAuditServiceCore {
  /**
   * Strips 8-byte Docker stream multiplexing headers from log output.
   */
  public static cleanDockerLogsStream(rawText: string): string {
    if (!rawText) return '';
    return rawText.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, '');
  }

  /**
   * Strict READ-ONLY Docker REST API helper.
   * Enforces GET method only.
   * Explicitly denies any mutating calls (POST, PUT, DELETE, restart, exec, prune, remove, kill, stop, etc.).
   */
  public static async callDockerApiReadOnly(
    path: string,
    timeoutMs: number = 4000
  ): Promise<{ status: number; data: any }> {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const pathLower = cleanPath.toLowerCase();

    // Explicit Denial for mutating keywords
    const mutatingKeywords = [
      'restart', 'exec', 'prune', 'remove', 'delete', 'kill',
      'stop', 'start', 'create', 'update', 'rename', 'pause', 'unpause'
    ];

    if (mutatingKeywords.some(kw => pathLower.includes(kw))) {
      throw new Error(`[SECURITY DENIAL] Mutating Docker API endpoint requested in read-only audit service: ${cleanPath}`);
    }

    const baseUrl = process.env.PODMAN_API_URL || process.env.DOCKER_HOST || '';
    if (!baseUrl || baseUrl.toLowerCase() === 'off') throw new Error('CONTAINER_API_NOT_CONFIGURED');
    const token = process.env.PODMAN_API_TOKEN || process.env.DOCKER_API_TOKEN;

    if (baseUrl.startsWith('unix://')) {
      const socketPath = baseUrl.replace('unix://', '');
      return new Promise((resolve, reject) => {
        const reqOptions: http.RequestOptions = {
          socketPath,
          path: cleanPath,
          method: 'GET', // STRIKTNĚ POUZE GET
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
            let parsed: any = null;
            try {
              parsed = JSON.parse(buffer.toString('utf-8'));
            } catch {
              parsed = buffer.toString('utf-8');
            }
            resolve({ status: res.statusCode || 500, data: parsed });
          });
        });

        req.on('error', (err) => reject(err));
        req.on('timeout', () => {
          req.destroy();
          reject(new Error(`Timeout (${timeoutMs}ms) calling Docker socket GET ${cleanPath}`));
        });
        req.end();
      });
    }

    // Standard HTTP/HTTPS
    const targetUrl = new URL(cleanPath, baseUrl.startsWith('tcp://') ? baseUrl.replace('tcp://', 'http://') : baseUrl);
    const isHttps = targetUrl.protocol === 'https:';
    const transport = isHttps ? https : http;

    return new Promise((resolve, reject) => {
      const reqOptions: http.RequestOptions = {
        hostname: targetUrl.hostname,
        port: targetUrl.port || (isHttps ? 443 : 80),
        path: targetUrl.pathname + targetUrl.search,
        method: 'GET', // STRIKTNĚ POUZE GET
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
          let parsed: any = null;
          try {
            parsed = JSON.parse(buffer.toString('utf-8'));
          } catch {
            parsed = buffer.toString('utf-8');
          }
          resolve({ status: res.statusCode || 500, data: parsed });
        });
      });

      req.on('error', (err) => reject(err));
      req.on('timeout', () => {
        req.destroy();
        reject(new Error(`Timeout (${timeoutMs}ms) calling Docker API GET ${cleanPath}`));
      });
      req.end();
    });
  }

  /**
   * 1. CADDY & HTTPS PROBE
   */
  public static async auditCaddy(targetUrlInput?: string): Promise<InfrastructureAuditResult['caddy'] & { findings: AuditFinding[] }> {
    const findings: AuditFinding[] = [];
    const targetUrl = targetUrlInput || process.env.APP_URL || 'https://dev3.tatovacesta.cz';

    let httpsAvailable = false;
    let statusCode: number | undefined;
    let tlsValid = false;
    const securityHeaders: Record<string, boolean> = {
      'x-frame-options': false,
      'strict-transport-security': false,
      'x-content-type-options': false,
      'referrer-policy': false,
      'content-security-policy': false,
    };

    try {
      const parsedUrl = new URL(targetUrl);
      const isHttps = parsedUrl.protocol === 'https:';

      const res = await new Promise<{ statusCode?: number; headers: http.IncomingHttpHeaders }>((resolve, reject) => {
        const transport = isHttps ? https : http;
        const req = transport.request(targetUrl, { method: 'HEAD', timeout: 3000 }, (res) => {
          resolve({ statusCode: res.statusCode, headers: res.headers });
        });
        req.on('error', (err) => reject(err));
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Caddy probe timeout (>3000ms)'));
        });
        req.end();
      });

      statusCode = res.statusCode;
      httpsAvailable = isHttps && !!statusCode && statusCode < 500;
      tlsValid = isHttps;

      const h = res.headers;
      if (h['x-frame-options']) securityHeaders['x-frame-options'] = true;
      if (h['strict-transport-security']) securityHeaders['strict-transport-security'] = true;
      if (h['x-content-type-options']) securityHeaders['x-content-type-options'] = true;
      if (h['referrer-policy']) securityHeaders['referrer-policy'] = true;
      if (h['content-security-policy']) securityHeaders['content-security-policy'] = true;

      const missingHeaders = Object.keys(securityHeaders).filter(k => !securityHeaders[k]);
      if (missingHeaders.length > 0 && isHttps) {
        findings.push({
          id: `infra-caddy-headers-${Date.now()}`,
          auditId: 'infra-audit-6e',
          code: 'INFRA_CADDY_SEC_HEADERS_MISSING',
          title: 'Chybějící bezpečnostní hlavičky v Caddy proxy',
          description: sanitizeText(`Na veřejném endpointu ${targetUrl} chybí bezpečnostní hlavičky: ${missingHeaders.join(', ')}`),
          severity: 'P3',
          status: 'OPEN',
          firstDetectedAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        });
      }

      return {
        status: findings.length > 0 ? 'PASS_WITH_WARNINGS' : 'PASS',
        httpsAvailable,
        statusCode,
        tlsValid,
        securityHeaders,
        details: sanitizeText(`Caddy probe na ${targetUrl} vrátila HTTP ${statusCode || 'N/A'}.`),
        findings,
      };
    } catch (err: any) {
      findings.push({
        id: `infra-caddy-down-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_CADDY_UNREACHABLE',
        title: 'Caddy proxy nebo aplikace nedostupná',
        description: sanitizeText(`Sonda na ${targetUrl} selhala: ${err.message}`),
        severity: 'P2',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });

      return {
        status: 'PASS_WITH_WARNINGS',
        httpsAvailable: false,
        statusCode: undefined,
        tlsValid: false,
        securityHeaders,
        details: sanitizeText(`Caddy probe selhala s chybou: ${err.message}`),
        findings,
      };
    }
  }

}
