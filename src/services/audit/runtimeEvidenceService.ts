import { execFileSync } from 'child_process';
import { prisma, isPrismaAvailable } from '../../db/prisma';
import { AuditRecord, EvidenceState, RuntimeEvidence } from './types';

/**
 * Server-side runtime evidence for the release gate.
 *
 * Evidence is never taken from the caller. A state is VERIFIED/FAILED only
 * when a real record tied to the current HEAD commit says so:
 *  1. DB audit log rows with action RELEASE_EVIDENCE whose details JSON is
 *     { commitSha, tsc, tests, build, migration, phase1Tests } with values
 *     VERIFIED|FAILED (written by CI / a verified local run), or
 *  2. an audit report in the registry whose commitSha matches HEAD and
 *     which carries explicit test counts (tests only).
 * Anything else — missing, stale (different commit), unparseable, DB
 * unavailable — stays UNKNOWN. UNKNOWN never counts as PASS.
 */

export function currentHeadSha(): string | undefined {
  try {
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: process.cwd(),
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return /^[a-f0-9]{7,40}$/i.test(sha) ? sha : undefined;
  } catch {
    return undefined;
  }
}

const asState = (v: unknown): EvidenceState =>
  v === 'VERIFIED' || v === 'FAILED' ? v : 'UNKNOWN';

const shaMatches = (recorded: unknown, head?: string): boolean =>
  !!head &&
  typeof recorded === 'string' &&
  recorded.length >= 7 &&
  (head.startsWith(recorded) || recorded.startsWith(head));

export async function deriveRuntimeEvidence(
  records: AuditRecord[],
  headSha: string | undefined = currentHeadSha()
): Promise<RuntimeEvidence> {
  const evidence: RuntimeEvidence = {
    tscStatus: 'UNKNOWN',
    testSuiteStatus: 'UNKNOWN',
    buildStatus: 'UNKNOWN',
    migrationStatus: 'UNKNOWN',
    phase1TestsStatus: 'UNKNOWN',
    timestamp: new Date().toISOString(),
    commitSha: headSha,
    source: headSha
      ? `Žádný záznam evidence pro HEAD ${headSha.slice(0, 8)} (DB audit log ani auditní zprávy) — UNKNOWN.`
      : 'HEAD commit nelze zjistit — evidence UNKNOWN.',
  };
  if (!headSha) return evidence;

  // 1) DB audit log evidence records for this exact commit (newest wins).
  if (isPrismaAvailable() && prisma) {
    try {
      const rows = await prisma.auditLog.findMany({
        where: { action: 'RELEASE_EVIDENCE' },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
      for (const row of rows) {
        let parsed: any;
        try {
          parsed = JSON.parse(row.details);
        } catch {
          continue;
        }
        if (!shaMatches(parsed?.commitSha, headSha)) continue;
        evidence.tscStatus = asState(parsed.tsc);
        evidence.testSuiteStatus = asState(parsed.tests);
        evidence.buildStatus = asState(parsed.build);
        evidence.migrationStatus = asState(parsed.migration);
        evidence.phase1TestsStatus = asState(parsed.phase1Tests);
        evidence.timestamp = row.createdAt.toISOString();
        evidence.source = `DB audit log RELEASE_EVIDENCE ${row.id} pro HEAD ${headSha.slice(0, 8)}.`;
        return evidence;
      }
    } catch {
      evidence.source = `DB audit log nedostupný a žádná jiná evidence pro HEAD ${headSha.slice(0, 8)} — UNKNOWN.`;
    }
  }

  // 2) Audit reports tied to HEAD with explicit test counts (tests only;
  //    tsc/build/migration are not inferred from prose).
  const tied = records.filter(
    (r) => shaMatches(r.commitSha, headSha) && (r.metrics.testsTotal ?? 0) > 0
  );
  if (tied.length > 0) {
    const latest = tied[0];
    evidence.testSuiteStatus =
      latest.metrics.testsFailed > 0 ? 'FAILED' : 'VERIFIED';
    evidence.testSummary = `${latest.metrics.testsPassed}/${latest.metrics.testsTotal} testů dle ${latest.source}`;
    evidence.source = `Auditní zpráva ${latest.source} vázaná na HEAD ${headSha.slice(0, 8)} (jen testy; tsc/build/migrace UNKNOWN).`;
  }
  return evidence;
}
