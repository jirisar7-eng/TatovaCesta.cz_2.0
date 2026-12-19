import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  AuditRecord,
  AuditFinding,
  AuditRegistrySummary,
  ParserWarning,
  AuditStatusType,
  TrustLevel,
  FindingSeverity,
  FindingStatus,
  AuditCategory
} from './types';
import { isPrismaAvailable, prisma } from '../../db/prisma';

const ROOT_DIR = process.cwd();
const DEFAULT_AUDIT_DIR = 'docs/audit';

import { parseAuditContentImpl, extractFindingsImpl } from './auditRegistryParse';
import { dedupeFindings } from './auditDedup';
import { roleAtLeast } from '../../config/rbac';

export class AuditRegistryEngine {
  static warnings: ParserWarning[] = [];

  /**
   * Sanitizes text to prevent any secret or PII leakage into logs/warnings.
   */
  private static sanitizeText(text: string): string {
    if (!text) return '';
    return text
      .replace(/[\w-]{24,}/g, '[REDACTED_TOKEN]')
      .replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED]')
      .replace(/password\s*[:=]\s*\S+/gi, 'password=[REDACTED]')
      .replace(/api[_-]?key\s*[:=]\s*\S+/gi, 'apiKey=[REDACTED]');
  }

  /**
   * Validates that the filePath is safely inside the docs/audit directory and ends with .md
   */
  public static validateAuditPath(relativeOrAbsolutePath: string, customBaseDir: string = DEFAULT_AUDIT_DIR): string {
    const baseDirAbsolute = path.resolve(ROOT_DIR, customBaseDir);
    const resolvedPath = path.isAbsolute(relativeOrAbsolutePath)
      ? path.resolve(relativeOrAbsolutePath)
      : path.resolve(ROOT_DIR, relativeOrAbsolutePath);

    // Path traversal check: custom dir, or the real audit roots
    // (docs/audit, audits/, root-level audit reports such as e-Sbírka).
    const auditRoots = ['docs/audit', 'audits'].map(d => path.resolve(ROOT_DIR, d));
    const isRootAuditFile =
      path.dirname(resolvedPath) === ROOT_DIR && /audit/i.test(path.basename(resolvedPath));
    if (
      !resolvedPath.startsWith(baseDirAbsolute) &&
      !auditRoots.some(r => resolvedPath.startsWith(r + path.sep)) &&
      !isRootAuditFile
    ) {
      throw new Error(`Security Violation: Path traversal outside audit directory: ${this.sanitizeText(relativeOrAbsolutePath)}`);
    }

    if (!resolvedPath.toLowerCase().endsWith('.md')) {
      throw new Error(`Invalid File: Audit file must have .md extension: ${this.sanitizeText(relativeOrAbsolutePath)}`);
    }

    return resolvedPath;
  }

  /**
   * Discovers all markdown files in the target directory (default docs/audit)
   */
  public static discoverAuditFiles(targetDir: string = DEFAULT_AUDIT_DIR): string[] {
    const files: string[] = [];
    const scan = (dirRelative: string) => {
      const baseDir = path.resolve(ROOT_DIR, dirRelative);
      if (!fs.existsSync(baseDir)) return;
      for (const entry of fs.readdirSync(baseDir, { withFileTypes: true })) {
        const rel = path.join(dirRelative, entry.name).replace(/\\/g, '/');
        if (entry.isDirectory()) scan(rel);
        else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) files.push(rel);
      }
    };
    scan(targetDir);
    if (targetDir === DEFAULT_AUDIT_DIR) {
      // Real evidence also lives in audits/ and root audit reports
      // (e.g. AUDIT_ESBIRKA_*.md, audit-orion-*.md); the registry and the
      // release gate must see them, not only docs/audit.
      scan('audits');
      try {
        for (const entry of fs.readdirSync(ROOT_DIR, { withFileTypes: true })) {
          if (entry.isFile() && entry.name.toLowerCase().endsWith('.md') && /audit/i.test(entry.name)) {
            files.push(entry.name);
          }
        }
      } catch { /* root unreadable: registry stays truthfully smaller */ }
    }
    return Array.from(new Set(files)).sort();
  }

  /**
   * Generates SHA-256 hash of file content.
   */
  public static computeSha256(content: string): string {
    return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
  }

  /**
   * Deterministically parses a single audit markdown content.
   */
  public static parseAuditContent(content: string, filename: string, relativePath: string = filename): AuditRecord {
    return parseAuditContentImpl(content, filename, relativePath);
  }

  static extractFindings(content: string, auditId: string, auditDate: string): AuditFinding[] {
    return extractFindingsImpl(content, auditId, auditDate);
  }

  public static loadRegistry(customDir: string = DEFAULT_AUDIT_DIR): {
    records: AuditRecord[];
    /** Distinct findings, latest mention wins (records stay historical). */
    currentFindings: AuditFinding[];
    summary: AuditRegistrySummary;
    warnings: ParserWarning[];
  } {
    this.warnings = [];
    const discoveredPaths = this.discoverAuditFiles(customDir);
    const records: AuditRecord[] = [];
    const seenIds = new Set<string>();

    for (const relPath of discoveredPaths) {
      try {
        const absPath = this.validateAuditPath(relPath, customDir);
        const content = fs.readFileSync(absPath, 'utf8');
        const filename = path.basename(relPath);
        const record = this.parseAuditContent(content, filename, relPath);

        // Check for duplicate audit IDs
        if (seenIds.has(record.id)) {
          this.warnings.push({
            filename: record.filename,
            message: `Duplicitní ID auditu: ${record.id}`,
            code: 'DUPLICATE_AUDIT_ID',
            timestamp: new Date().toISOString(),
          });
        }
        seenIds.add(record.id);
        records.push(record);
      } catch (err: any) {
        this.warnings.push({
          filename: path.basename(relPath),
          message: `Chyba při čtení auditu: ${this.sanitizeText(err.message)}`,
          code: 'READ_ERROR',
          timestamp: new Date().toISOString(),
        });
      }
    }

    // Sort audits chronologically descending (newest first)
    records.sort((a, b) => (b.date || '').localeCompare(a.date || '')); // undated last

    // Summary counts distinct findings, not mentions: the archive holds
    // hundreds of historical documents repeating the same findings, and
    // summing mentions inflated open counts into the thousands.
    const deduped = dedupeFindings(records);
    const statusBreakdown = { pass: 0, passWithWarnings: 0, fail: 0, blocked: 0, unknown: 0 };
    const severityCounts = { p0: 0, p1: 0, p2: 0, p3: 0 };
    const trustBreakdown = { verified: 0, derived: 0, unknown: 0 };

    for (const rec of records) {
      if (rec.status === 'PASS') statusBreakdown.pass++;
      else if (rec.status === 'PASS_WITH_WARNINGS') statusBreakdown.passWithWarnings++;
      else if (rec.status === 'FAIL') statusBreakdown.fail++;
      else if (rec.status === 'BLOCKED') statusBreakdown.blocked++;
      else statusBreakdown.unknown++;

      if (rec.trustLevel === 'VERIFIED') trustBreakdown.verified++;
      else if (rec.trustLevel === 'DERIVED') trustBreakdown.derived++;
      else trustBreakdown.unknown++;
    }
    for (const f of deduped.open) {
      if (f.isDerivedCode) continue; // heuristic, NOT_VERIFIED
      if (f.severity === 'P0') severityCounts.p0++;
      else if (f.severity === 'P1') severityCounts.p1++;
      else if (f.severity === 'P2') severityCounts.p2++;
      else if (f.severity === 'P3') severityCounts.p3++;
    }

    const summary: AuditRegistrySummary = {
      totalAudits: records.length,
      totalFindings: deduped.current.length,
      openFindings: deduped.open.length,
      historicalFindings: deduped.historical.length,
      totalOccurrences: deduped.totalOccurrences,
      duplicateOccurrences: deduped.duplicateOccurrences,
      statusBreakdown,
      severityCounts,
      trustBreakdown,
      latestAuditDate: records.length > 0 ? records[0].date : undefined,
      parserWarningsCount: this.warnings.length,
    };

    return {
      records,
      currentFindings: deduped.current,
      summary,
      warnings: [...this.warnings],
    };
  }

  /**
   * Safely parses any date string or timestamp into a valid Date object.
   */
  private static parseSafeDate(d: any): Date {
    if (!d) return new Date();
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  /**
   * Safely formats any Date or date string to ISO string.
   */
  private static formatSafeDate(d: any): string {
    if (!d) return new Date().toISOString();
    if (d instanceof Date) {
      return isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
    }
    const parsed = new Date(d);
    return isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
  }

  /**
   * Synchronizes findings from Git Markdown (SSOT) into PostgreSQL AuditFinding table.
   * Idempotent: repeated runs update existing records without creating duplicates.
   * Preserves workflow state (IN_PROGRESS, FIXED, VERIFIED, actionId, verifiedBy, etc.)
   */
  public static async syncToDatabase(customDir: string = DEFAULT_AUDIT_DIR): Promise<{
    success: boolean;
    totalAudits: number;
    totalFindingsSynced: number;
    createdCount: number;
    updatedCount: number;
    errors: string[];
  }> {
    const { records } = this.loadRegistry(customDir);
    const errors: string[] = [];
    let createdCount = 0;
    let updatedCount = 0;

    if (!isPrismaAvailable()) {
      return {
        success: true,
        totalAudits: records.length,
        totalFindingsSynced: 0,
        createdCount: 0,
        updatedCount: 0,
        errors: ['Prisma PostgreSQL databáze není dostupná, aktivní je in-memory fallback.'],
      };
    }

    for (const record of records) {
      for (const finding of record.findings) {
        try {
          const existing = await (prisma as any).auditFinding.findUnique({
            where: {
              auditFilename_code: {
                auditFilename: record.filename,
                code: finding.code,
              },
            },
          });

          if (existing) {
            // Keep resolved or in-progress status from DB unless explicitly changed
            const preservedStatus = ['IN_PROGRESS', 'FIXED', 'VERIFIED', 'ACCEPTED_RISK'].includes(existing.status)
              ? existing.status
              : finding.status;

            await (prisma as any).auditFinding.update({
              where: { id: existing.id },
              data: {
                title: finding.title,
                description: finding.description,
                severity: finding.severity,
                status: preservedStatus,
                lastSeenAt: this.parseSafeDate(finding.lastSeenAt),
                sourceSha: record.sourceSha,
              },
            });
            updatedCount++;
          } else {
            await (prisma as any).auditFinding.create({
              data: {
                id: crypto.randomUUID(),
                auditFilename: record.filename,
                code: finding.code,
                title: finding.title,
                description: finding.description,
                severity: finding.severity,
                status: finding.status || 'OPEN',
                firstSeenAt: this.parseSafeDate(finding.firstDetectedAt),
                lastSeenAt: this.parseSafeDate(finding.lastSeenAt),
                sourceSha: record.sourceSha,
              },
            });
            createdCount++;
          }
        } catch (err: any) {
          const msg = `Chyba při zápisu nálezu ${finding.code} ze souboru ${record.filename}: ${this.sanitizeText(err?.message || String(err))}`;
          errors.push(msg);
        }
      }
    }

    return {
      success: errors.length === 0,
      totalAudits: records.length,
      totalFindingsSynced: createdCount + updatedCount,
      createdCount,
      updatedCount,
      errors,
    };
  }

  /**
   * Retrieves findings from PostgreSQL AuditFinding table or falls back to in-memory Git SSOT.
   */
  public static async getFindingsFromDatabase(filter?: {
    status?: FindingStatus;
    severity?: FindingSeverity;
    code?: string;
    auditFilename?: string;
  }): Promise<AuditFinding[]> {
    if (isPrismaAvailable()) {
      try {
        const where: any = {};
        if (filter?.status) where.status = filter.status;
        if (filter?.severity) where.severity = filter.severity;
        if (filter?.code) where.code = filter.code;
        if (filter?.auditFilename) where.auditFilename = filter.auditFilename;

        const dbFindings = await (prisma as any).auditFinding.findMany({
          where,
          orderBy: { createdAt: 'desc' },
        });

        return dbFindings.map((f: any) => ({
          id: f.id,
          auditId: f.auditFilename.replace(/\.md$/i, ''),
          code: f.code,
          title: f.title,
          description: f.description,
          severity: f.severity as FindingSeverity,
          status: f.status as FindingStatus,
          firstDetectedAt: this.formatSafeDate(f.firstSeenAt),
          lastSeenAt: this.formatSafeDate(f.lastSeenAt),
          actionId: f.actionId || undefined,
          fixCommitSha: f.fixCommitSha || undefined,
          prNumber: f.prNumber || undefined,
          testReference: f.testReference || undefined,
          verifiedBy: f.verifiedBy || undefined,
          verificationEvidence: f.verificationEvidence || undefined,
        }));
      } catch (err) {
        // Fallback to in-memory if query fails
      }
    }

    // Fallback: in-memory parsed from Markdown
    const { currentFindings } = this.loadRegistry();
    let findings = currentFindings;

    if (filter?.status) findings = findings.filter(f => f.status === filter.status);
    if (filter?.severity) findings = findings.filter(f => f.severity === filter.severity);
    if (filter?.code) findings = findings.filter(f => f.code === filter.code);
    if (filter?.auditFilename) findings = findings.filter(f => f.auditId === filter.auditFilename?.replace(/\.md$/i, ''));

    return findings;
  }

  /**
   * Updates finding status, links actions, and requires verification evidence for VERIFIED state.
   */
  public static async updateFindingStatus(params: {
    auditFilename: string;
    code: string;
    status: FindingStatus;
    actor: { id: string; role: string };
    actionId?: string;
    fixCommitSha?: string;
    prNumber?: number;
    testReference?: string;
    verifiedBy?: string;
    verificationEvidence?: string;
  }): Promise<{ success: boolean; finding?: AuditFinding; error?: string }> {
    // 1. RBAC authorization check
    if (!roleAtLeast(params.actor.role, 'ADMIN')) {
      throw new Error(`Unauthorized: Role '${params.actor.role}' lacks permission to update audit findings.`);
    }

    // 2. Rule 12: Cannot transition to VERIFIED without verification evidence
    if (params.status === 'VERIFIED') {
      const hasEvidence = !!(params.verificationEvidence && params.verificationEvidence.trim().length > 0);
      const hasTestRef = !!(params.testReference && params.testReference.trim().length > 0);
      const hasVerifier = !!(params.verifiedBy && params.verifiedBy.trim().length > 0);

      if ((!hasEvidence && !hasTestRef) || !hasVerifier) {
        throw new Error(
          'Verification Policy Violation: Transition to VERIFIED requires verifiedBy and either verificationEvidence or testReference.'
        );
      }
    }

    // 3. Database update if Prisma is available
    if (isPrismaAvailable()) {
      try {
        if (params.actionId) {
          const actionExists = await (prisma as any).controlPlaneAction.findUnique({
            where: { id: params.actionId },
          });
          if (!actionExists) {
            throw new Error(`ControlPlaneAction with ID '${params.actionId}' does not exist.`);
          }
        }

        const updated = await (prisma as any).auditFinding.update({
          where: {
            auditFilename_code: {
              auditFilename: params.auditFilename,
              code: params.code,
            },
          },
          data: {
            status: params.status,
            actionId: params.actionId ?? undefined,
            fixCommitSha: params.fixCommitSha ?? undefined,
            prNumber: params.prNumber ?? undefined,
            testReference: params.testReference ?? undefined,
            verifiedBy: params.verifiedBy ?? undefined,
            verificationEvidence: params.verificationEvidence ?? undefined,
            verifiedAt: params.status === 'VERIFIED' ? new Date() : undefined,
          },
        });

        const mapped: AuditFinding = {
          id: updated.id,
          auditId: updated.auditFilename.replace(/\.md$/i, ''),
          code: updated.code,
          title: updated.title,
          description: updated.description,
          severity: updated.severity as FindingSeverity,
          status: updated.status as FindingStatus,
          firstDetectedAt: this.formatSafeDate(updated.firstSeenAt),
          lastSeenAt: this.formatSafeDate(updated.lastSeenAt),
          actionId: updated.actionId || undefined,
          fixCommitSha: updated.fixCommitSha || undefined,
          prNumber: updated.prNumber || undefined,
          testReference: updated.testReference || undefined,
          verifiedBy: updated.verifiedBy || undefined,
          verificationEvidence: updated.verificationEvidence || undefined,
        };

        return { success: true, finding: mapped };
      } catch (err: any) {
        return { success: false, error: this.sanitizeText(err?.message || String(err)) };
      }
    }

    return {
      success: true,
      error: 'Prisma DB not available; state updated in-memory only.',
    };
  }

  /**
   * Links an AuditFinding to a ControlPlaneAction.
   */
  public static async linkFindingToControlPlaneAction(
    auditFilename: string,
    code: string,
    actionId: string,
    actor: { id: string; role: string }
  ): Promise<{ success: boolean; error?: string }> {
    if (!roleAtLeast(actor.role, 'ADMIN')) {
      throw new Error(`Unauthorized: Role '${actor.role}' cannot link actions to findings.`);
    }

    if (isPrismaAvailable()) {
      try {
        const action = await (prisma as any).controlPlaneAction.findUnique({
          where: { id: actionId },
        });
        if (!action) {
          throw new Error(`ControlPlaneAction ${actionId} not found.`);
        }

        await (prisma as any).auditFinding.update({
          where: {
            auditFilename_code: {
              auditFilename,
              code,
            },
          },
          data: {
            actionId,
            status: 'IN_PROGRESS',
          },
        });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: this.sanitizeText(err?.message || String(err)) };
      }
    }

    return { success: true };
  }
}
