import os from 'os';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { spawnSync } from 'child_process';
import { isPrismaAvailable, prisma } from '../../db/prisma';
import { InfrastructureAuditService } from './infrastructureAuditService';
import { NotionHandoffService } from './notionHandoffService';
import { sanitizeText, sanitizeInputData } from '../qa/ai/sanitizer';
import {
  VpsDiagnosticReport,
  VpsEnvironment,
  VpsStatus,
  VpsDiskInfo,
  VpsHostTelemetry,
  VpsDockerTelemetry,
  VpsDatabaseTelemetry,
  VpsPrismaMigrationsTelemetry,
  VpsGitTelemetry,
  VpsWebAndServicesTelemetry,
  VpsLogsTelemetry,
  VpsDiagnosticFinding,
  VpsSecurityAudit,
  VpsNotionPushResult,
} from '../../types/vpsDiagnostic';

/**
 * VPS Diagnostic Bridge -> Notion
 * Táta má právo / Synthesis Hub / DEV3
 * Strictly READ-ONLY, Zero-Trust, 0-PII Diagnostic Service.
 */
import { VpsDiagnosticBridge } from './vpsDiagnosticBridge';

export async function collectDiagnosticReportImpl(options?: {
  targetUrl?: string;
  appPort?: number;
  environment?: VpsEnvironment;
}): Promise<VpsDiagnosticReport> {
  const timestamp = new Date().toISOString();
  const localFormattedDate = new Date().toLocaleString('cs-CZ', {
    timeZone: 'Europe/Prague',
    dateStyle: 'full',
    timeStyle: 'medium',
  });

  const env =
    options?.environment ||
    (process.env.APP_ENV === 'production'
      ? 'PRODUCTION'
      : process.env.DEV3_ENV === 'true' || os.hostname().includes('dev3')
      ? 'DEV3_VPS'
      : 'DEV3_VPS');

  // 1. Host Telemetry
  const totalRamMb = Math.round(os.totalmem() / (1024 * 1024));
  const freeRamMb = Math.round(os.freemem() / (1024 * 1024));
  const usedRamMb = totalRamMb - freeRamMb;
  const ramUsagePercent = Math.round((usedRamMb / totalRamMb) * 100);
  const uptimeSeconds = Math.round(os.uptime());
  const uptimeFormatted = VpsDiagnosticBridge.formatUptime(uptimeSeconds);
  const diskInfo = VpsDiagnosticBridge.inspectDisk();

  const hostTelemetry: VpsHostTelemetry = {
    hostname: sanitizeText(os.hostname()),
    platform: sanitizeText(os.platform()),
    release: sanitizeText(os.release()),
    kernelVersion: sanitizeText(os.version ? os.version() : os.release()),
    arch: sanitizeText(os.arch()),
    uptimeSeconds,
    uptimeFormatted,
    cpuLoad: os.loadavg(),
    cpusCount: os.cpus().length || 1,
    totalRamMb,
    freeRamMb,
    usedRamMb,
    ramUsagePercent,
    disk: diskInfo,
  };

  // 2. Parallel Diagnostics for Docker, DB, Migrations, Git, Web & Logs
  const [
    dockerRes,
    postgresRes,
    prismaRes,
    gitRes,
    caddyRes,
    minioRes,
    mailcowRes,
    healthRes,
    logsRes,
  ] = await Promise.all([
    InfrastructureAuditService.auditDocker(),
    InfrastructureAuditService.auditPostgres(),
    VpsDiagnosticBridge.inspectPrismaMigrations(),
    Promise.resolve(VpsDiagnosticBridge.inspectGit()),
    InfrastructureAuditService.auditCaddy(options?.targetUrl),
    InfrastructureAuditService.auditMinio(),
    InfrastructureAuditService.auditMailcow(),
    InfrastructureAuditService.auditUptimeKumaAndHealth(options?.appPort || 3000),
    InfrastructureAuditService.auditLogs(),
  ]);

  // Parse sanitized DB name and user
  let databaseName = 'unknown';
  let currentUser = 'unknown';
  if (process.env.DATABASE_URL) {
    try {
      const u = new URL(process.env.DATABASE_URL);
      if (u.pathname) databaseName = u.pathname.replace(/^\//, '');
      if (u.username) currentUser = u.username;
    } catch {
      const m = process.env.DATABASE_URL.match(/\/([^/?]+)/);
      if (m && m[1]) databaseName = m[1];
    }
  }

  const databaseTelemetry: VpsDatabaseTelemetry = {
    status: postgresRes.status,
    connected: postgresRes.connected,
    latencyMs: postgresRes.latencyMs,
    databaseName: sanitizeText(databaseName),
    currentUser: sanitizeText(currentUser),
    isFallbackMode: !postgresRes.connected,
    details: sanitizeText(postgresRes.details),
  };

  const dockerTelemetry: VpsDockerTelemetry = {
    status: dockerRes.status,
    socketAvailable: !dockerRes.details.includes('není přímo přístupný'),
    containersCount: dockerRes.containersCount,
    runningContainers: dockerRes.runningContainers,
    containers: dockerRes.containers.map((c) => ({
      id: c.id,
      name: sanitizeText(c.name),
      image: sanitizeText(c.image),
      status: sanitizeText(c.status),
      state: sanitizeText(c.state),
      restartCount: c.restartCount || 0,
    })),
    details: sanitizeText(dockerRes.details),
  };

  const webAndServicesTelemetry: VpsWebAndServicesTelemetry = {
    dev3HealthEndpoint: {
      status: healthRes.status === 'PASS' ? 'PASS' : 'FAIL',
      ok: healthRes.healthEndpointOk,
      details: sanitizeText(healthRes.details),
    },
    caddy: {
      status: caddyRes.status,
      httpsAvailable: caddyRes.httpsAvailable,
      statusCode: caddyRes.statusCode,
      tlsValid: caddyRes.tlsValid || false,
      securityHeaders: caddyRes.securityHeaders,
      details: sanitizeText(caddyRes.details),
    },
    minio: {
      status: minioRes.status,
      accessible: minioRes.accessible,
      bucketExists: minioRes.bucketExists,
      details: sanitizeText(minioRes.details),
    },
    mailcow: {
      status: mailcowRes.status,
      accessible: mailcowRes.accessible,
      details: sanitizeText(mailcowRes.details),
    },
  };

  const logsTelemetry: VpsLogsTelemetry = {
    analyzedEntries: logsRes.analyzedEntries,
    errorCount: logsRes.errorCount,
    warningCount: 0,
    sampleErrors: logsRes.sampleErrorSnippet ? [sanitizeText(logsRes.sampleErrorSnippet)] : [],
    details: sanitizeText(logsRes.details),
  };

  // 3. Collect and categorize findings (P0 - P3)
  const findings: VpsDiagnosticFinding[] = [];

  // Findings from Postgres
  if (!postgresRes.connected) {
    findings.push({
      id: `fnd-db-down-${Date.now()}`,
      severity: 'P0',
      domain: 'POSTGRES',
      title: 'PostgreSQL databáze je nedostupná',
      description: postgresRes.details,
      remediation: 'Zkontrolujte běh kontejneru postgres_dev3 a síť tatovacesta_app_network.',
    });
  }

  // Findings from Migrations
  if (prismaRes.pendingMigrationsCount > 0) {
    findings.push({
      id: `fnd-prisma-pending-${Date.now()}`,
      severity: 'P1',
      domain: 'PRISMA',
      title: `Detekováno ${prismaRes.pendingMigrationsCount} neaplikovaných Prisma migrací`,
      description: prismaRes.details,
      remediation: 'Spusťte deploy skript nebo "npx prisma migrate deploy" v kontejneru aplikace.',
    });
  }

  // Findings from RAM
  if (ramUsagePercent > 90) {
    findings.push({
      id: `fnd-ram-pressure-${Date.now()}`,
      severity: 'P2',
      domain: 'HOST',
      title: `Vysoké využití paměti RAM (${ramUsagePercent}%)`,
      description: `Využito ${usedRamMb} MB z ${totalRamMb} MB celkové paměti.`,
      remediation: 'Zkontrolujte paměťově náročné procesy nebo uvolněte nepotřebné buffery.',
    });
  }

  // Findings from Caddy
  if (!caddyRes.httpsAvailable) {
    findings.push({
      id: `fnd-caddy-https-${Date.now()}`,
      severity: 'P2',
      domain: 'WEB',
      title: 'Caddy HTTPS / reverzní proxy není plně dostupná',
      description: caddyRes.details,
      remediation: 'Ověřte Caddy kontejner, DNS záznam dev3.tatovacesta.cz a Let\'s Encrypt TLS certifikáty.',
    });
  }

  // Map existing Infrastructure Audit findings
  for (const f of [
    ...dockerRes.findings,
    ...postgresRes.findings,
    ...caddyRes.findings,
    ...minioRes.findings,
    ...mailcowRes.findings,
    ...healthRes.findings,
    ...logsRes.findings,
  ]) {
    findings.push({
      id: f.id,
      severity: (f.severity as any) || 'P2',
      domain: f.code.includes('DOCKER')
        ? 'DOCKER'
        : f.code.includes('DB')
        ? 'POSTGRES'
        : f.code.includes('CADDY')
        ? 'WEB'
        : f.code.includes('LOGS')
        ? 'LOGS'
        : 'HOST',
      title: sanitizeText(f.title),
      description: sanitizeText(f.description),
    });
  }

  // Determine overall status
  let overallStatus: VpsStatus = 'PASS';
  const p0Count = findings.filter((f) => f.severity === 'P0').length;
  const p1Count = findings.filter((f) => f.severity === 'P1').length;
  const p2Count = findings.filter((f) => f.severity === 'P2').length;

  const componentStatuses = [postgresRes.status, dockerRes.status, caddyRes.status, minioRes.status, mailcowRes.status, healthRes.status];
  if (p0Count > 0 || !postgresRes.connected || componentStatuses.includes('FAIL') || componentStatuses.includes('BLOCKED')) {
    overallStatus = 'FAIL';
  } else if (componentStatuses.includes('UNKNOWN')) {
    overallStatus = 'UNKNOWN'; // unverified components never add up to PASS
  } else if (p1Count > 0 || p2Count > 0 || prismaRes.pendingMigrationsCount > 0 || !caddyRes.httpsAvailable) {
    overallStatus = 'PASS_WITH_WARNINGS';
  }

  const summaryHeadline = `[${overallStatus}] DEV3 VPS Diagnostika (${localFormattedDate}) | RAM: ${ramUsagePercent}% | DB: ${
    postgresRes.connected ? `OK (${postgresRes.latencyMs == null ? 'latence neznámá' : `${postgresRes.latencyMs}ms`})` : 'OFFLINE'
  } | Kontejnery: ${dockerRes.runningContainers}/${dockerRes.containersCount} | Migrace: ${prismaRes.appliedMigrationsCount}/${prismaRes.localMigrationsCount}`;

  // Security Audit Check
  const securityAudit: VpsSecurityAudit = {
    unredactedTokensFound: false,
    scannedAt: timestamp,
    passedFailClosed: true,
    sanitizationMethod: 'CANONICAL_0_PII_AI_SANITIZER',
  };

  const reportId = `vps-${timestamp.slice(0, 10)}-${crypto.randomBytes(4).toString('hex')}`;
  const rawReport: VpsDiagnosticReport = {
    reportId,
    timestamp,
    localFormattedDate,
    environment: env,
    overallStatus,
    summaryHeadline,
    host: hostTelemetry,
    docker: dockerTelemetry,
    database: databaseTelemetry,
    prismaMigrations: prismaRes,
    git: gitRes,
    webAndServices: webAndServicesTelemetry,
    logsAndErrors: logsTelemetry,
    findings,
    securityAudit,
    contentHash: '',
  };

  // Stage 1: Text Sanitization
  const sanitized = VpsDiagnosticBridge.sanitizeReport(rawReport);

  // Stage 2: Secret Scanning (Fail-Closed)
  const secretScan = VpsDiagnosticBridge.scanForSecrets(sanitized);
  if (secretScan.hasSecrets) {
    sanitized.securityAudit.unredactedTokensFound = true;
    sanitized.securityAudit.passedFailClosed = false;
    sanitized.securityAudit.detectedSecretTypes = secretScan.detectedTypes;
    sanitized.overallStatus = 'FAIL';
    sanitized.findings.push({
      id: `fnd-security-secret-${Date.now()}`,
      severity: 'P0',
      domain: 'SECURITY',
      title: 'Detekován unredacted secret v diagnostických datech (FAIL-CLOSED)',
      description: `Bezpečnostní scanner zablokoval výstup: ${secretScan.details.join(', ')}`,
      remediation: 'Zkontrolujte vstupní data a zajistěte striktní sanitizaci.',
    });
  }

  // Compute Hash
  const canonicalStr = JSON.stringify({
    reportId: sanitized.reportId,
    timestamp: sanitized.timestamp,
    environment: sanitized.environment,
    overallStatus: sanitized.overallStatus,
    host: sanitized.host.hostname,
    git: sanitized.git.commitSha,
    dbStatus: sanitized.database.status,
  });
  sanitized.contentHash = crypto.createHash('sha256').update(canonicalStr).digest('hex');

  return sanitized;
}

/**
 * PUSHES A SANITIZED REPORT TO NOTION.
 * Reuses existing Notion infrastructure.
 * Formats the content so an AI agent can directly read and analyze it.
 */
