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

import { InfrastructureAuditServiceCore } from './infrastructureCore';

export class InfrastructureAuditServicePart1 extends InfrastructureAuditServiceCore {
  /**
   * 2. KONTEJNERY: portál nemá Docker socket ani proxy, stav se proto
   * z aplikace neověřuje. Správa běží v Cockpitu (terminál / Podman).
   */
  public static async auditDocker(): Promise<InfrastructureAuditResult['docker'] & { findings: AuditFinding[] }> {
    return {
      status: 'UNKNOWN',
      containersCount: 0,
      runningContainers: 0,
      containers: [],
      details: 'Stav kontejnerů se z portálu neověřuje; správa serveru běží v Cockpitu (cockpit.tatovacesta.cz).',
      findings: [],
    };
  }

  /**
   * 3. POSTGRESQL & PRISMA AUDIT
   */
  public static async auditPostgres(): Promise<InfrastructureAuditResult['postgresql'] & { findings: AuditFinding[] }> {
    const findings: AuditFinding[] = [];
    const startTime = Date.now();

    try {
      const prismaOk = isPrismaAvailable();
      if (!prismaOk) {
        findings.push({
          id: `infra-db-unreachable-${Date.now()}`,
          auditId: 'infra-audit-6e',
          code: 'INFRA_DB_DISCONNECTED',
          title: 'PostgreSQL databáze nedostupná',
          description: 'Prisma klient nebyl schopen navázat spojení s PostgreSQL databází.',
          severity: 'P0',
          status: 'OPEN',
          firstDetectedAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        });

        return {
          status: 'FAIL',
          connected: false,
          latencyMs: undefined,
          details: 'Prisma Client není dostupný.',
          findings,
        };
      }

      await prisma.$queryRaw`SELECT 1`;
      const latencyMs = Date.now() - startTime;

      if (latencyMs > 1000) {
        findings.push({
          id: `infra-db-latency-${Date.now()}`,
          auditId: 'infra-audit-6e',
          code: 'INFRA_DB_HIGH_LATENCY',
          title: 'Vysoká latence PostgreSQL databáze',
          description: `Testovací SQL dotaz SELECT 1 trval ${latencyMs}ms (>1000ms).`,
          severity: 'P2',
          status: 'OPEN',
          firstDetectedAt: new Date().toISOString(),
          lastSeenAt: new Date().toISOString(),
        });
      }

      return {
        status: findings.length > 0 ? 'PASS_WITH_WARNINGS' : 'PASS',
        connected: true,
        latencyMs,
        details: `PostgreSQL databáze je aktivní, odezva query SELECT 1: ${latencyMs}ms.`,
        findings,
      };
    } catch (err: any) {
      findings.push({
        id: `infra-db-error-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_DB_QUERY_FAILED',
        title: 'Chyba databázového dotazu',
        description: sanitizeText(`PostgreSQL query selhal: ${err.message}`),
        severity: 'P0',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });

      return {
        status: 'FAIL',
        connected: false,
        latencyMs: Date.now() - startTime,
        details: sanitizeText(`Chyba PostgreSQL: ${err.message}`),
        findings,
      };
    }
  }

  /**
   * 4. MINIO S3 AUDIT
   */
  public static async auditMinio(): Promise<InfrastructureAuditResult['minio'] & { findings: AuditFinding[] }> {
    const findings: AuditFinding[] = [];
    const bucket = process.env.MINIO_BUCKET || process.env.S3_BUCKET || 'tatovacesta-studies';

    try {
      const s3Client: S3Client = (MinioStorageService as any).getS3Client();
      await s3Client.send(new HeadBucketCommand({ Bucket: bucket }));

      return {
        status: 'PASS',
        accessible: true,
        bucketExists: true,
        details: sanitizeText(`MinIO S3 uložení dostupné, bucket '${bucket}' je v pořádku.`),
        findings: [],
      };
    } catch (err: any) {
      findings.push({
        id: `infra-minio-degraded-${Date.now()}`,
        auditId: 'infra-audit-6e',
        code: 'INFRA_MINIO_UNREACHABLE',
        title: 'MinIO S3 uložení nebo bucket nedostupný',
        description: sanitizeText(`S3 HeadBucket na '${bucket}' selhal: ${err.message}`),
        severity: 'P2',
        status: 'OPEN',
        firstDetectedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      });

      return {
        status: 'PASS_WITH_WARNINGS',
        accessible: false,
        bucketExists: false,
        details: sanitizeText(`MinIO probe selhala: ${err.message}. Aplikace pokračuje v záložním režimu.`),
        findings,
      };
    }
  }

}
