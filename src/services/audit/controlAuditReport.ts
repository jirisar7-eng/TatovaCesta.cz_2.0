// Sestavení hlášení stavu auditů/release gate pro Synthesis
// Control. Do Controlu odcházejí jen agregáty, stavy pilířů
// a kódy blokátorů — nikdy texty nálezů, jména, e-maily ani
// tajemství, i kdyby je výsledek release gate obsahoval.
import type { ReleaseGateEvaluationResult } from './types';
import type { AuditStatusReport } from '../synthesisControlClient';
import { controlConfigStatus } from '../synthesisControlClient';

const VERDICTS = new Set(['READY_TO_MERGE', 'DO_NOT_MERGE', 'UNKNOWN']);
const PILLAR_STATUSES = new Set(['VERIFIED', 'UNKNOWN', 'FAILED']);
const EVIDENCE_STATES = new Set(['VERIFIED', 'FAILED', 'UNKNOWN']);
const CODE_RE = /^[A-Z0-9_]{1,64}$/;

const safeCount = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;

export function buildAuditStatusReport(
  result: ReleaseGateEvaluationResult,
  version: string,
): AuditStatusReport {
  const health: Record<string, string> = {};
  for (const [pillar, value] of Object.entries(result.health || {})) {
    health[pillar] = PILLAR_STATUSES.has((value as any)?.status)
      ? (value as any).status
      : 'UNKNOWN';
  }

  const evidence: Record<string, string> = {};
  for (const key of ['tscStatus', 'testSuiteStatus', 'buildStatus', 'migrationStatus'] as const) {
    const value = (result.evidence as any)?.[key];
    evidence[key] = EVIDENCE_STATES.has(value) ? value : 'UNKNOWN';
  }

  const blockerCodes = [...new Set(
    (result.blockers || [])
      .map((b) => b?.code)
      .filter((code): code is string => typeof code === 'string' && CODE_RE.test(code)),
  )].slice(0, 100);

  const summary = result.summary || ({} as ReleaseGateEvaluationResult['summary']);
  return {
    project: controlConfigStatus().project,
    version,
    evaluatedAt: typeof result.evaluatedAt === 'string'
      ? result.evaluatedAt
      : new Date().toISOString(),
    verdict: VERDICTS.has(result.verdict) ? result.verdict : 'UNKNOWN',
    // Mergeable smí být true jen s verdiktem READY_TO_MERGE.
    isMergeable: result.verdict === 'READY_TO_MERGE' && result.isMergeable === true,
    summary: {
      openP0: safeCount(summary.openP0),
      openP1: safeCount(summary.openP1),
      openP2: safeCount(summary.openP2),
      openP3: safeCount(summary.openP3),
      criticalRegressions: safeCount(summary.criticalRegressions),
      activeControlPlaneActions: safeCount(summary.activeControlPlaneActions),
      totalAudits: safeCount(summary.totalAudits),
      latestAuditDate: typeof summary.latestAuditDate === 'string'
        ? summary.latestAuditDate.slice(0, 32)
        : null,
      latestAuditStatus: typeof summary.latestAuditStatus === 'string'
        ? summary.latestAuditStatus.slice(0, 32)
        : null,
    },
    health,
    blockerCodes,
    evidence,
  };
}
