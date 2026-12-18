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

import { InfrastructureAuditServicePart1 } from './infrastructurePart1';

export class InfrastructureAuditServicePart2 extends InfrastructureAuditServicePart1 {
  /**
   * 5. MAILCOW AUDIT (ISOLATED WITH MAX 3000ms TIMEOUT)
   */
  public static async auditMailcow(): Promise<InfrastructureAuditResult['mailcow'] & { findings: AuditFinding[] }> {
    const findings: AuditFinding[] = [];

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Mailcow health probe timeout (>3000ms)')), 3000)
    );

    try {
      const healthResult = await Promise.race([
        checkMailcowHealth(),
        timeoutPromise,
      ]);

      if (!healthResult.healthy) {
        findings.push({
          id: `infra-mailcow-degraded-${Date.now()}`,
          auditId: 'infra-audit-6e',
          code: 'INFRA_MAILCOW_DEGRADED',
          title: 'Mailcow poštovní server je ve stavu degraded/unhealthy',
          description: sanitizeText(`Mailcow status: ${healthResult.status} - ${healthResult.message}`),
          severity: 'P2',
          status: 'OPEN',
          firstDetectedAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        });
      }

      return {
        status: healthResult.healthy ? 'PASS' : 'PASS_WITH_WARNINGS',
        accessible: healthResult.healthy,
        details: sanitizeText(`Mailcow status: ${healthResult.status} (${healthResult.message})`),
        findings,
      };
    } catch (err: any) {
      findings.push({
        id: `infra-mailcow-timeout-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_MAILCOW_UNREACHABLE',
        title: 'Mailcow poštovní server nedostupný nebo vypršel časový limit',
        description: sanitizeText(`Sonda Mailcow selhala: ${err.message}`),
        severity: 'P3',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });

      return {
        status: 'PASS_WITH_WARNINGS',
        accessible: false,
        details: sanitizeText(`Mailcow sonda selhala: ${err.message}. Izolovaný režim aktivní.`),
        findings,
      };
    }
  }

  /**
   * 6. UPTIME KUMA & HEALTH ENDPOINTS AUDIT
   */
  public static async auditUptimeKumaAndHealth(appPort: number = 3000): Promise<InfrastructureAuditResult['uptimeKumaAndHealth'] & { findings: AuditFinding[] }> {
    const findings: AuditFinding[] = [];

    try {
      const res = await new Promise<{ statusCode?: number; body: string }>((resolve, reject) => {
        const req = http.get(`http://127.0.0.1:${appPort}/api/health`, { timeout: 3000 }, (r) => {
          let chunks = '';
          r.on('data', chunk => chunks += chunk);
          r.on('end', () => resolve({ statusCode: r.statusCode, body: chunks }));
        });
        req.on('error', err => reject(err));
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Health endpoint timeout (>3000ms)'));
        });
      });

      let healthJson: any = null;
      try {
        healthJson = JSON.parse(res.body);
      } catch {
        // ignore
      }

      const isOk = res.statusCode === 200 && (healthJson?.status === 'ok' || healthJson?.success === true);

      if (!isOk) {
        findings.push({
          id: `infra-health-degraded-${Date.now()}`,
          auditId: 'infra-audit-6e',
          code: 'INFRA_HEALTH_ENDPOINT_DEGRADED',
          title: 'Aplikace vrací degraded stav na /api/health',
          description: `HTTP status ${res.statusCode}, status: ${healthJson?.status || 'unknown'}.`,
          severity: 'P1',
          status: 'OPEN',
          firstDetectedAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        });
      }

      return {
        status: isOk ? 'PASS' : 'FAIL',
        healthEndpointOk: isOk,
        details: `/api/health vrací HTTP ${res.statusCode} (status: ${healthJson?.status || 'ok'}).`,
        findings,
      };
    } catch (err: any) {
      findings.push({
        id: `infra-health-down-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_HEALTH_ENDPOINT_UNREACHABLE',
        title: 'Health endpoint /api/health je nedostupný',
        description: sanitizeText(`Chyba při dotazu na /api/health: ${err.message}`),
        severity: 'P1',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });

      return {
        status: 'FAIL',
        healthEndpointOk: false,
        details: sanitizeText(`Dotaz na /api/health selhal: ${err.message}`),
        findings,
      };
    }
  }

  /**
   * 7. VPS RESOURCES AUDIT
   */
  public static async auditVpsResources(): Promise<InfrastructureAuditResult['vpsResources'] & { findings: AuditFinding[] }> {
    const findings: AuditFinding[] = [];

    const totalRamMb = Math.round(os.totalmem() / (1024 * 1024));
    const freeRamMb = Math.round(os.freemem() / (1024 * 1024));
    const usedRamMb = totalRamMb - freeRamMb;
    const ramUsagePercent = Math.round((usedRamMb / totalRamMb) * 100);

    const cpuLoad = os.loadavg();
    const cpusCount = os.cpus().length || 1;
    const uptimeSeconds = Math.round(process.uptime());

    if (ramUsagePercent > 90) {
      findings.push({
        id: `infra-vps-high-ram-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_VPS_HIGH_MEMORY_PRESSURE',
        title: 'Vysoké vytížení operační paměti RAM',
        description: `Využití RAM dosáhlo ${ramUsagePercent}% (${usedRamMb} MB / ${totalRamMb} MB).`,
        severity: 'P2',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });
    }

    if (cpuLoad[0] > cpusCount * 1.5) {
      findings.push({
        id: `infra-vps-high-cpu-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_VPS_HIGH_CPU_LOAD',
        title: 'Vysoké zátěžové průměry CPU',
        description: `1-minutový load average ${cpuLoad[0].toFixed(2)} přesahuje kapacitu ${cpusCount} CPU jader.`,
        severity: 'P2',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });
    }

    return {
      status: findings.length > 0 ? 'PASS_WITH_WARNINGS' : 'PASS',
      cpuLoad,
      totalRamMb,
      freeRamMb,
      ramUsagePercent,
      uptimeSeconds,
      details: `RAM: ${ramUsagePercent}% (${usedRamMb}/${totalRamMb} MB), CPU Load 1m: ${cpuLoad[0].toFixed(2)}, Cpus: ${cpusCount}.`,
      findings,
    };
  }

}
