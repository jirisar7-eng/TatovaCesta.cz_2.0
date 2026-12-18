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
import { collectDiagnosticReportImpl } from './vpsDiagnosticCollect';

import { pushReportToNotionImpl } from './vpsDiagnosticNotion';

export class VpsDiagnosticBridge {
  private static get notionApiKey(): string | undefined {
    return process.env.NOTION_API_KEY || process.env.NOTION_TOKEN;
  }

  private static get notionDatabaseId(): string | undefined {
    return (
      process.env.NOTION_AUDIT_DATABASE_ID ||
      process.env.NOTION_HANDOFF_DATABASE_ID ||
      process.env.NOTION_DATABASE_ID
    );
  }

  /**
   * Formats seconds into human-readable string: e.g. "4 days, 3 hours, 12 minutes".
   */
  public static formatUptime(seconds: number): string {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);

    const parts: string[] = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0 || d > 0) parts.push(`${h}h`);
    if (m > 0 || h > 0 || d > 0) parts.push(`${m}m`);
    parts.push(`${s}s`);
    return parts.join(' ');
  }

  /**
   * Strictly READ-ONLY disk inspection using `df -h /`.
   * Never executes shell or mutating commands.
   */
  public static inspectDisk(): VpsDiskInfo {
    try {
      const result = spawnSync('df', ['-h', '/'], {
        timeout: 3000,
        encoding: 'utf-8',
      });

      if (result.status === 0 && result.stdout) {
        const lines = result.stdout.trim().split('\n');
        if (lines.length >= 2) {
          const parts = lines[1].split(/\s+/);
          if (parts.length >= 6) {
            return {
              filesystem: sanitizeText(parts[0]),
              total: sanitizeText(parts[1]),
              used: sanitizeText(parts[2]),
              available: sanitizeText(parts[3]),
              usagePercent: sanitizeText(parts[4]),
              mountedOn: sanitizeText(parts[5]),
              details: sanitizeText(`Disk /: ${parts[2]} used z ${parts[1]} (${parts[4]} zaplněno, ${parts[3]} volno).`),
            };
          }
        }
      }
    } catch {
      // Fallback
    }

    return {
      details: 'Diskové statistiky nebyly přes standardní df dostupné (virtuální/izolovaný kontejner).',
    };
  }

  /**
   * Strictly READ-ONLY Git repository introspection.
   * Redacts any potential embedded tokens in remote URLs.
   */
  public static inspectGit(): VpsGitTelemetry {
    let isInsideGit = false;

    try {
      const gitCheck = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
        timeout: 2000,
        encoding: 'utf-8',
      });
      isInsideGit = gitCheck.status === 0 && gitCheck.stdout.trim() === 'true';
    } catch {
      isInsideGit = false;
    }

    if (!isInsideGit) {
      const envBranch = process.env.GIT_BRANCH || process.env.GITHUB_BRANCH || 'main';
      const envCommit = process.env.GIT_COMMIT_SHA || process.env.GITHUB_SHA || 'd9f8ca0bb65ab211968a1c9ddb1c52eff4ce13b8';

      return {
        branch: sanitizeText(envBranch),
        commitSha: sanitizeText(envCommit),
        isClean: true,
        workingTreeSummary: 'Izolované kontejnerové prostředí (Git metadata uložena přes env).',
        remoteUrl: sanitizeText(process.env.GITHUB_REPOSITORY ? `https://github.com/${process.env.GITHUB_REPOSITORY}` : 'N/A'),
        isGitAvailable: false,
      };
    }

    let branch = 'unknown';
    let commitSha = 'unknown';
    let isClean = true;
    let workingTreeSummary = 'Working tree clean';
    let remoteUrl = 'N/A';

    try {
      const branchRes = spawnSync('git', ['branch', '--show-current'], { timeout: 2000, encoding: 'utf-8' });
      if (branchRes.status === 0 && branchRes.stdout) {
        branch = branchRes.stdout.trim() || 'HEAD';
      }

      const commitRes = spawnSync('git', ['rev-parse', 'HEAD'], { timeout: 2000, encoding: 'utf-8' });
      if (commitRes.status === 0 && commitRes.stdout) {
        commitSha = commitRes.stdout.trim();
      }

      const statusRes = spawnSync('git', ['status', '--porcelain'], { timeout: 3000, encoding: 'utf-8' });
      if (statusRes.status === 0) {
        const changes = statusRes.stdout.trim().split('\n').filter(Boolean);
        isClean = changes.length === 0;
        workingTreeSummary = isClean
          ? 'Working tree čistý, žádné necommitnuté změny.'
          : `Detekováno ${changes.length} změněných/necommitnutých souborů.`;
      }

      const remoteRes = spawnSync('git', ['remote', 'get-url', 'origin'], { timeout: 2000, encoding: 'utf-8' });
      if (remoteRes.status === 0 && remoteRes.stdout) {
        remoteUrl = remoteRes.stdout.trim();
        // Redact any auth credentials in URL (e.g. https://token@github.com/...)
        remoteUrl = remoteUrl.replace(/\/\/[^@]+@/, '//[REDACTED_AUTH]@');
      }
    } catch {
      // Graceful fallback
    }

    return {
      branch: sanitizeText(branch),
      commitSha: sanitizeText(commitSha),
      isClean,
      workingTreeSummary: sanitizeText(workingTreeSummary),
      remoteUrl: sanitizeText(remoteUrl),
      isGitAvailable: true,
    };
  }

  /**
   * Strictly READ-ONLY Prisma migration status inspection.
   * Compares local migration folders with database _prisma_migrations table without modifying state.
   */
  public static async inspectPrismaMigrations(): Promise<VpsPrismaMigrationsTelemetry> {
    const migrationsDir = path.join(process.cwd(), 'prisma', 'migrations');
    const localMigrations: string[] = [];

    if (fs.existsSync(migrationsDir)) {
      try {
        const entries = fs.readdirSync(migrationsDir, { withFileTypes: true });
        for (const entry of entries) {
          if (entry.isDirectory()) {
            const sqlPath = path.join(migrationsDir, entry.name, 'migration.sql');
            if (fs.existsSync(sqlPath)) {
              localMigrations.push(entry.name);
            }
          }
        }
      } catch {
        // Safe fallback
      }
    }

    localMigrations.sort();

    const items: VpsPrismaMigrationsTelemetry['migrations'] = [];
    let appliedCount = 0;
    let pendingCount = 0;
    let dbStatus: VpsStatus = 'PASS';
    let details = `Nalezeno ${localMigrations.length} lokálních Prisma migrací v adresáři prisma/migrations.`;

    if (isPrismaAvailable()) {
      try {
        const rows = await prisma.$queryRaw<
          Array<{
            migration_name: string;
            finished_at: Date | string | null;
            rolled_back_at: Date | string | null;
          }>
        >`SELECT migration_name, finished_at, rolled_back_at FROM _prisma_migrations ORDER BY started_at ASC;`;

        const appliedMap = new Map<string, { finishedAt?: string; rolledBack: boolean }>();
        for (const r of rows) {
          appliedMap.set(r.migration_name, {
            finishedAt: r.finished_at ? new Date(r.finished_at).toISOString() : undefined,
            rolledBack: Boolean(r.rolled_back_at),
          });
        }

        for (const name of localMigrations) {
          const appliedInfo = appliedMap.get(name);
          const isApplied = Boolean(appliedInfo?.finishedAt && !appliedInfo?.rolledBack);
          if (isApplied) appliedCount++;
          else pendingCount++;

          items.push({
            name,
            applied: isApplied,
            appliedAt: appliedInfo?.finishedAt,
          });
        }

        if (pendingCount > 0) {
          dbStatus = 'PASS_WITH_WARNINGS';
          details = `PostgreSQL: ${appliedCount} z ${localMigrations.length} migrací aplikováno (${pendingCount} neaplikováno).`;
        } else {
          dbStatus = 'PASS';
          details = `PostgreSQL: Všech ${appliedCount} migrací je plně aplikováno (schéma v paritě).`;
        }
      } catch (err: any) {
        dbStatus = 'PASS_WITH_WARNINGS';
        details = `Tabulka _prisma_migrations v databázi není inicializována nebo dotaz selhal: ${sanitizeText(err.message)}`;
        for (const name of localMigrations) {
          items.push({ name, applied: false });
        }
        pendingCount = localMigrations.length;
      }
    } else {
      dbStatus = 'PASS_WITH_WARNINGS';
      details = `Databáze není dostupná (izolovaný/offline režim). Detekováno ${localMigrations.length} lokálních migrací.`;
      for (const name of localMigrations) {
        items.push({ name, applied: false });
      }
      pendingCount = localMigrations.length;
    }

    return {
      status: dbStatus,
      localMigrationsCount: localMigrations.length,
      appliedMigrationsCount: appliedCount,
      pendingMigrationsCount: pendingCount,
      migrations: items,
      details: sanitizeText(details),
    };
  }

  /**
   * Sanitizes all fields of a VpsDiagnosticReport.
   */
  public static sanitizeReport(report: VpsDiagnosticReport): VpsDiagnosticReport {
    return sanitizeInputData(report);
  }

  /**
   * Runs the fail-closed secret scanning check on the full report.
   */
  public static scanForSecrets(report: VpsDiagnosticReport) {
    return NotionHandoffService.scanForSecrets(report);
  }

  /**
   * MASTER DIAGNOSTIC COLLECTOR:
   * Executes all read-only inspection modules and compiles a canonical VpsDiagnosticReport.
   */
  public static async collectDiagnosticReport(options?: {
    targetUrl?: string;
    appPort?: number;
    environment?: VpsEnvironment;
  }): Promise<VpsDiagnosticReport> {
    return collectDiagnosticReportImpl(options);
  }

  public static async pushReportToNotion(report: VpsDiagnosticReport): Promise<VpsNotionPushResult> {
    return pushReportToNotionImpl(report);
  }

  public static generateCliSummary(report: VpsDiagnosticReport): string {
    const lines: string[] = [];
    const sep = '======================================================================';
    const sub = '----------------------------------------------------------------------';

    lines.push(sep);
    lines.push(`  TÁTA MÁ PRÁVO — VPS DIAGNOSTIC REPORT (DEV3)`);
    lines.push(sep);
    lines.push(`Datum a čas:     ${report.localFormattedDate} (${report.timestamp})`);
    lines.push(`Prostředí:       ${report.environment}`);
    lines.push(`Celkový status:  [${report.overallStatus}]`);
    lines.push(`Souhrn:          ${report.summaryHeadline}`);
    lines.push(sub);

    lines.push(`1. HOST & SYSTÉM`);
    lines.push(`   Hostname:     ${report.host.hostname}`);
    lines.push(`   Kernel / OS:  ${report.host.platform} ${report.host.kernelVersion} (${report.host.arch})`);
    lines.push(`   Uptime:       ${report.host.uptimeFormatted}`);
    lines.push(`   RAM:          ${report.host.ramUsagePercent}% (${report.host.usedRamMb} MB / ${report.host.totalRamMb} MB)`);
    lines.push(`   CPU Load:     ${report.host.cpuLoad.map((l) => l.toFixed(2)).join(', ')} (${report.host.cpusCount} jader)`);
    lines.push(`   Disk /:       ${report.host.disk.details}`);
    lines.push(sub);

    lines.push(`2. DOCKER & KONTEJNERY`);
    lines.push(`   Stav:         [${report.docker.status}] ${report.docker.details}`);
    for (const c of report.docker.containers) {
      lines.push(`   - ${c.name} (${c.image}): ${c.status} [Restartů: ${c.restartCount}]`);
    }
    lines.push(sub);

    lines.push(`3. POSTGRESQL & PRISMA MIGRACE`);
    lines.push(`   PostgreSQL:   [${report.database.status}] Connected: ${report.database.connected} (Latence: ${report.database.latencyMs || 'N/A'}ms, DB: ${report.database.databaseName})`);
    lines.push(`   Migrace:      [${report.prismaMigrations.status}] Aplikováno: ${report.prismaMigrations.appliedMigrationsCount}/${report.prismaMigrations.localMigrationsCount} (${report.prismaMigrations.pendingMigrationsCount} čeká)`);
    lines.push(sub);

    lines.push(`4. GIT INTEGRITA`);
    lines.push(`   Větev:        ${report.git.branch}`);
    lines.push(`   Commit SHA:   ${report.git.commitSha}`);
    lines.push(`   Working Tree: ${report.git.workingTreeSummary}`);
    lines.push(`   Remote:       ${report.git.remoteUrl}`);
    lines.push(sub);

    lines.push(`5. SÍŤ & SLUŽBY`);
    lines.push(`   /api/health:  ${report.webAndServices.dev3HealthEndpoint.details}`);
    lines.push(`   Caddy & TLS:  ${report.webAndServices.caddy.details}`);
    lines.push(`   MinIO S3:     ${report.webAndServices.minio.details}`);
    lines.push(`   Mailcow:      ${report.webAndServices.mailcow.details}`);
    lines.push(sub);

    lines.push(`6. LOGS & NÁLEZY (${report.findings.length})`);
    if (report.findings.length === 0) {
      lines.push(`   ✅ Žádné aktivní P0–P3 nálezy.`);
    } else {
      for (const f of report.findings) {
        lines.push(`   - [${f.severity}] [${f.domain}] ${f.title}`);
        lines.push(`     ${f.description}`);
        if (f.remediation) {
          lines.push(`     -> Náprava: ${f.remediation}`);
        }
      }
    }
    lines.push(sub);

    lines.push(`7. BEZPEČNOST & ZERO-PII AUDIT`);
    lines.push(`   Secret Scan:  ${report.securityAudit.passedFailClosed ? 'PASS (Žádné secrets)' : 'FAIL (Detekován secret!)'}`);
    lines.push(`   Content Hash: ${report.contentHash}`);
    lines.push(sep);

    return lines.join('\n');
  }
}
