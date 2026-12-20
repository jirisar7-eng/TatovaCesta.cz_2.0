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

import { VpsDiagnosticBridge } from './vpsDiagnosticBridge';

export async function pushReportToNotionImpl(report: VpsDiagnosticReport): Promise<VpsNotionPushResult> {
  const timestamp = new Date().toISOString();

  // 1. Fail-closed secret check
  const secretScan = VpsDiagnosticBridge.scanForSecrets(report);
  if (secretScan.hasSecrets) {
    return {
      success: false,
      status: 'FAILED_BLOCKED',
      message: `Zápis do Notion zablokován bezpečnostním filtrem (detekován secret: ${secretScan.detectedTypes.join(', ')}).`,
      timestamp,
    };
  }

  // 2. Check Notion Credentials
  const apiKey = VpsDiagnosticBridge.notionApiKey;
  const databaseId = VpsDiagnosticBridge.notionDatabaseId;

  if (!apiKey || !databaseId) {
    return {
      success: true,
      status: 'LOCAL_REPORT_ONLY_NOTION_UNCONFIGURED',
      message:
        'NOTION_API_KEY nebo NOTION_DATABASE_ID není v tomto prostředí nastaveno. Diagnostický report byl úspěšně vygenerován, ověřen a sanitizován lokálně (žádné odeslání do Notion ani mutace systému).',
      timestamp,
    };
  }

  // 3. Build Notion Blocks formatted specifically for AI Agent and Auditor parsing
  try {
    const statusEmoji = report.overallStatus === 'PASS' ? '🟢' : report.overallStatus === 'PASS_WITH_WARNINGS' ? '🟡' : '🔴';

    const blocks: any[] = [
      // Executive Summary Callout
      {
        object: 'block',
        type: 'callout',
        callout: {
          rich_text: [
            {
              text: {
                content: `${statusEmoji} STAV: ${report.overallStatus} | Host: ${report.host.hostname} | Uptime: ${report.host.uptimeFormatted}\nRAM: ${report.host.ramUsagePercent}% (${report.host.usedRamMb}/${report.host.totalRamMb} MB) | DB: ${report.database.connected ? `OK (${report.database.latencyMs == null ? 'latence neznámá' : `${report.database.latencyMs}ms`})` : 'OFFLINE'} | Kontejnery: ${report.docker.runningContainers}/${report.docker.containersCount} | Migrace: ${report.prismaMigrations.appliedMigrationsCount}/${report.prismaMigrations.localMigrationsCount}`,
              },
            },
          ],
          icon: { emoji: statusEmoji },
        },
      },

      // Heading 2: Machine-Readable AI Agent Payload
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: '🤖 Strojově čitelná data pro AI Agenta (JSON)' } }],
        },
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [
            {
              text: {
                content:
                  'Následující blok obsahuje kanonickou sanitizovanou strukturu diagnostiky pro přímou extrakci AI agentem:',
              },
            },
          ],
        },
      },
      {
        object: 'block',
        type: 'code',
        code: {
          language: 'json',
          rich_text: [
            {
              text: {
                content: JSON.stringify(
                  {
                    reportId: report.reportId,
                    timestamp: report.timestamp,
                    environment: report.environment,
                    overallStatus: report.overallStatus,
                    host: {
                      hostname: report.host.hostname,
                      platform: report.host.platform,
                      kernel: report.host.kernelVersion,
                      uptime: report.host.uptimeFormatted,
                      ramPercent: report.host.ramUsagePercent,
                      disk: report.host.disk.details,
                    },
                    docker: {
                      running: report.docker.runningContainers,
                      total: report.docker.containersCount,
                      containers: report.docker.containers.map((c) => ({
                        name: c.name,
                        state: c.state,
                        restarts: c.restartCount,
                      })),
                    },
                    database: {
                      connected: report.database.connected,
                      latencyMs: report.database.latencyMs,
                      dbName: report.database.databaseName,
                    },
                    prisma: {
                      applied: report.prismaMigrations.appliedMigrationsCount,
                      total: report.prismaMigrations.localMigrationsCount,
                      pending: report.prismaMigrations.pendingMigrationsCount,
                    },
                    git: {
                      branch: report.git.branch,
                      commit: report.git.commitSha.slice(0, 8),
                      clean: report.git.isClean,
                    },
                    findings: report.findings.map((f) => `[${f.severity}] ${f.title}`),
                  },
                  null,
                  2
                ).slice(0, 1950),
              },
            },
          ],
        },
      },

      // Heading 2: Host & System Telemetry
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: '🖥️ Systémové zdroje a Host (VPS)' } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `Hostname: ${report.host.hostname} (${report.environment})` } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `Kernel & OS: ${report.host.platform} ${report.host.kernelVersion} (${report.host.arch})` } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `Uptime: ${report.host.uptimeFormatted} (${report.host.uptimeSeconds}s)` } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `RAM: ${report.host.ramUsagePercent}% (${report.host.usedRamMb} MB využito / ${report.host.totalRamMb} MB celkem, ${report.host.freeRamMb} MB volno)`,
              },
            },
          ],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `CPU Load (1m, 5m, 15m): ${report.host.cpuLoad.map((l) => l.toFixed(2)).join(', ')} (Jader: ${report.host.cpusCount})`,
              },
            },
          ],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `Disk /: ${report.host.disk.details}` } }],
        },
      },

      // Heading 2: Docker Containers
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: '🐳 Docker & Kontejnery' } }],
        },
      },
      {
        object: 'block',
        type: 'paragraph',
        paragraph: {
          rich_text: [{ text: { content: report.docker.details } }],
        },
      },
      ...report.docker.containers.slice(0, 15).map((c) => ({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `${c.state === 'running' ? '🟢' : '⚪'} ${c.name} (${c.image}) — Stav: ${c.status} | Restartů: ${c.restartCount}`,
              },
            },
          ],
        },
      })),

      // Heading 2: PostgreSQL & Prisma Migrations
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: '🐘 PostgreSQL & Prisma Migrace' } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `PostgreSQL spojení: ${report.database.connected ? 'Aktivní (OK)' : 'NEDOSTUPNÉ'} | Latence: ${report.database.latencyMs || 'N/A'} ms | DB: ${report.database.databaseName}`,
              },
            },
          ],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: report.prismaMigrations.details } }],
        },
      },

      // Heading 2: Git & Version Control
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: '🔀 Git & Verze kódu' } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [
            {
              text: {
                content: `Větev: ${report.git.branch} | Commit: ${report.git.commitSha.slice(0, 8)} | Stav: ${report.git.workingTreeSummary}`,
              },
            },
          ],
        },
      },

      // Heading 2: Web & System Services
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: '🌐 Web, Caddy & Systémové služby' } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `DEV3 /api/health: ${report.webAndServices.dev3HealthEndpoint.details}` } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `Caddy & TLS: ${report.webAndServices.caddy.details}` } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `MinIO S3: ${report.webAndServices.minio.details}` } }],
        },
      },
      {
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: {
          rich_text: [{ text: { content: `Mailcow: ${report.webAndServices.mailcow.details}` } }],
        },
      },

      // Heading 2: Findings & Logs
      {
        object: 'block',
        type: 'heading_2',
        heading_2: {
          rich_text: [{ text: { content: `⚠️ Nálezy a varování (${report.findings.length})` } }],
        },
      },
      ...(report.findings.length === 0
        ? [
            {
              object: 'block',
              type: 'paragraph',
              paragraph: {
                rich_text: [{ text: { content: '✅ Žádné aktivní P0–P3 nálezy nebyly detekovány.' } }],
              },
            },
          ]
        : report.findings.slice(0, 15).map((f) => ({
            object: 'block',
            type: 'bulleted_list_item',
            bulleted_list_item: {
              rich_text: [
                {
                  text: {
                    content: `[${f.severity}] [${f.domain}] ${f.title}: ${f.description}${
                      f.remediation ? ` (Náprava: ${f.remediation})` : ''
                    }`.slice(0, 1950),
                  },
                },
              ],
            },
          }))),

      // Security Audit Status
      {
        object: 'block',
        type: 'callout',
        callout: {
          rich_text: [
            {
              text: {
                content: `🛡️ Bezpečnostní certifikace: 0-PII Sanitizace: PASS | Detekce secretů: PASS (0 nalezeno) | Hash: ${report.contentHash.slice(0, 12)}`,
              },
            },
          ],
          icon: { emoji: '🛡️' },
        },
      },
    ];

    // Detect database structure
    let titlePropertyName = 'Title';
    try {
      const dbMetaRes = await fetch(`https://api.notion.com/v1/databases/${databaseId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Notion-Version': '2022-06-28',
        },
      });
      if (dbMetaRes.ok) {
        const dbJson = await dbMetaRes.json();
        if (dbJson.properties) {
          for (const [propName, propDef] of Object.entries<any>(dbJson.properties)) {
            if (propDef.type === 'title') {
              titlePropertyName = propName;
              break;
            }
          }
        }
      }
    } catch {
      // Safe fallback to 'Title'
    }

    const pageTitle = `[VPS-DIAGNOSTIC] ${report.environment} - ${report.host.hostname} (${report.localFormattedDate})`;

    const payload = {
      parent: { database_id: databaseId },
      properties: {
        [titlePropertyName]: {
          title: [{ text: { content: pageTitle.slice(0, 200) } }],
        },
      },
      children: blocks,
    };

    const response = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const pageData = await response.json();
      return {
        success: true,
        status: 'NOTION_SAVED',
        notionPageId: pageData.id,
        notionUrl: pageData.url,
        message: `Diagnostický report úspěšně uložen do Notion (Page ID: ${pageData.id}).`,
        timestamp,
      };
    } else {
      const errText = await response.text();
      return {
        success: false,
        status: 'ERROR',
        message: `Notion API chyba (${response.status}): ${sanitizeText(errText)}`,
        timestamp,
      };
    }
  } catch (err: any) {
    return {
      success: false,
      status: 'ERROR',
      message: `Chyba při komunikaci s Notion API: ${sanitizeText(err.message)}`,
      timestamp,
    };
  }
}

/**
 * Generates a clean ANSI / ASCII CLI report for terminal display.
 */
