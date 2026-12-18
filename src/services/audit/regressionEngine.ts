import { AuditRecord, AuditFinding, RegressionFinding, FindingStatus, FindingSeverity } from './types';
import { findingKey } from './auditDedup';

export class RegressionEngine {
  /**
   * Generates a canonical lookup key for finding matching between audits.
   */
  public static getFindingKey(finding: AuditFinding): string {
    // Codes are recycled across unrelated audits; identity needs title too.
    return findingKey(finding);
  }

  /**
   * Deterministically compares two audit records (previous vs current).
   */
  public static compareAudits(previousAudit: AuditRecord, currentAudit: AuditRecord): RegressionFinding[] {
    const regressions: RegressionFinding[] = [];

    const prevMap = new Map<string, AuditFinding>();
    for (const f of previousAudit.findings) {
      prevMap.set(this.getFindingKey(f), f);
    }

    const currMap = new Map<string, AuditFinding>();
    for (const f of currentAudit.findings) {
      currMap.set(this.getFindingKey(f), f);
    }

    // 1. Analyze current findings against previous
    for (const [key, currFinding] of currMap.entries()) {
      const prevFinding = prevMap.get(key);

      if (!prevFinding) {
        // NEW finding
        regressions.push({
          findingId: currFinding.id,
          code: currFinding.code,
          title: currFinding.title,
          currentSeverity: currFinding.severity,
          currentStatus: currFinding.status,
          changeType: 'NEW',
          currentAuditId: currentAudit.id,
          explanation: `Nové zjištění (${currFinding.severity}): ${currFinding.title} se poprvé objevilo v auditu ${currentAudit.id}.`,
        });
      } else {
        // Finding existed previously

        // Check for SEVERITY_DRIFT
        if (prevFinding.severity !== currFinding.severity) {
          regressions.push({
            findingId: currFinding.id,
            code: currFinding.code,
            title: currFinding.title,
            previousSeverity: prevFinding.severity,
            currentSeverity: currFinding.severity,
            previousStatus: prevFinding.status,
            currentStatus: currFinding.status,
            changeType: 'SEVERITY_DRIFT',
            previousAuditId: previousAudit.id,
            currentAuditId: currentAudit.id,
            explanation: `Změna závažnosti z ${prevFinding.severity} na ${currFinding.severity} mezi audity ${previousAudit.id} a ${currentAudit.id}.`,
          });
        }

        // Check for REGRESSION (Reopened after fix)
        const wasResolved = prevFinding.status === 'FIXED' || prevFinding.status === 'VERIFIED';
        const isNowOpen = currFinding.status === 'OPEN' || currFinding.status === 'IN_PROGRESS';

        if (wasResolved && isNowOpen) {
          regressions.push({
            findingId: currFinding.id,
            code: currFinding.code,
            title: currFinding.title,
            previousSeverity: prevFinding.severity,
            currentSeverity: currFinding.severity,
            previousStatus: prevFinding.status,
            currentStatus: currFinding.status,
            changeType: 'REGRESSION',
            previousAuditId: previousAudit.id,
            currentAuditId: currentAudit.id,
            explanation: `Regrese: Zjištění bylo v auditu ${previousAudit.id} ve stavu ${prevFinding.status}, ale v ${currentAudit.id} je znovu ${currFinding.status}.`,
          });
        } else if (!wasResolved && isNowOpen) {
          // PERSISTENT finding
          regressions.push({
            findingId: currFinding.id,
            code: currFinding.code,
            title: currFinding.title,
            previousSeverity: prevFinding.severity,
            currentSeverity: currFinding.severity,
            previousStatus: prevFinding.status,
            currentStatus: currFinding.status,
            changeType: 'PERSISTENT',
            previousAuditId: previousAudit.id,
            currentAuditId: currentAudit.id,
            explanation: `Trvající otevřené zjištění (${currFinding.severity}) přetrvává z auditu ${previousAudit.id} do ${currentAudit.id}.`,
          });
        } else if (!wasResolved && (currFinding.status === 'FIXED' || currFinding.status === 'VERIFIED')) {
          // RESOLVED finding
          regressions.push({
            findingId: currFinding.id,
            code: currFinding.code,
            title: currFinding.title,
            previousSeverity: prevFinding.severity,
            currentSeverity: currFinding.severity,
            previousStatus: prevFinding.status,
            currentStatus: currFinding.status,
            changeType: 'RESOLVED',
            previousAuditId: previousAudit.id,
            currentAuditId: currentAudit.id,
            explanation: `Vyřešeno: Zjištění z auditu ${previousAudit.id} (${prevFinding.status}) bylo v auditu ${currentAudit.id} úspěšně označeno jako ${currFinding.status}.`,
          });
        }
      }
    }

    // 2. Check for findings in previous audit that disappeared in current audit (implicitly resolved if current audit passed)
    for (const [key, prevFinding] of prevMap.entries()) {
      if (!currMap.has(key)) {
        if (prevFinding.status === 'OPEN' || prevFinding.status === 'IN_PROGRESS') {
          if (currentAudit.status === 'PASS' || currentAudit.status === 'PASS_WITH_WARNINGS') {
            regressions.push({
              findingId: prevFinding.id,
              code: prevFinding.code,
              title: prevFinding.title,
              previousSeverity: prevFinding.severity,
              currentSeverity: prevFinding.severity,
              previousStatus: prevFinding.status,
              currentStatus: 'FIXED',
              changeType: 'RESOLVED',
              previousAuditId: previousAudit.id,
              currentAuditId: currentAudit.id,
              explanation: `Automaticky vyřešeno: Otevřené zjištění z auditu ${previousAudit.id} se v novém úspěšném auditu ${currentAudit.id} již nevyskytuje.`,
            });
          }
        }
      }
    }

    return regressions;
  }

  /**
   * True regressions across the archive: a finding that was FIXED or
   * VERIFIED and later reappears OPEN. Comparing consecutive unrelated
   * audit documents made every NEW/PERSISTENT/RESOLVED mention count as
   * a "regression" (thousands of false positives); lifecycle is tracked
   * per distinct finding instead, identical documents count once.
   */
  public static analyzeAuditTimeline(audits: AuditRecord[]): RegressionFinding[] {
    if (!audits || audits.length <= 1) return [];
    const valid = (d?: string) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : '');
    const sorted = [...audits].sort(
      (a, b) => valid(a.date).localeCompare(valid(b.date)) || a.filename.localeCompare(b.filename),
    );
    const seenDocs = new Set<string>();
    const state = new Map<string, { finding: AuditFinding; auditId: string }>();
    const regressions: RegressionFinding[] = [];

    for (const rec of sorted) {
      if (rec.sourceSha && seenDocs.has(rec.sourceSha)) continue;
      if (rec.sourceSha) seenDocs.add(rec.sourceSha);
      const inDoc = new Set<string>();
      for (const f of rec.findings) {
        const key = this.getFindingKey(f);
        if (inDoc.has(key)) continue;
        inDoc.add(key);
        const prev = state.get(key);
        const wasResolved = prev && (prev.finding.status === 'FIXED' || prev.finding.status === 'VERIFIED');
        const isOpen = f.status === 'OPEN' || f.status === 'IN_PROGRESS';
        if (prev && wasResolved && isOpen) {
          regressions.push({
            findingId: f.id,
            code: f.code,
            title: f.title,
            previousSeverity: prev.finding.severity,
            currentSeverity: f.severity,
            previousStatus: prev.finding.status,
            currentStatus: f.status,
            changeType: 'REGRESSION',
            previousAuditId: prev.auditId,
            currentAuditId: rec.id,
            explanation: `Regrese: Zjištění bylo v auditu ${prev.auditId} ve stavu ${prev.finding.status}, ale v ${rec.id} je znovu ${f.status}.`,
          });
        }
        state.set(key, { finding: f, auditId: rec.id });
      }
    }
    return regressions;
  }
}
