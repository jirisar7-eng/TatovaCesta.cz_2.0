import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { AuditRegistryEngine } from '../src/services/audit/auditRegistryEngine';
import { deriveRuntimeEvidence } from '../src/services/audit/runtimeEvidenceService';
import { computeDeterministicVerdict } from '../src/services/qa/ai/aiAnalystOrchestrator';
import { shouldTriggerAICouncil } from '../src/services/qa/ai/synthesisMultiAIOrchestrator';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf-8');

describe('Audit truthfulness (no false PASS)', () => {
  it('prose PASS/HOTOVO is not a verdict', () => {
    const r = AuditRegistryEngine.parseAuditContent(
      '# Audit\nVše je HOTOVO, testy PASS, build PASS.\n| P0 | 0 nalezeno |',
      'AUDIT_X_2026-01-01.md'
    );
    expect(r.status).toBe('UNKNOWN');
  });

  it('explicit BLOCKED verdict is BLOCKED, not PASS/UNKNOWN', () => {
    const r = AuditRegistryEngine.parseAuditContent(
      '# Audit\n**Stav:** BLOCKED — chybí evidence',
      'AUDIT_X_2026-01-01.md'
    );
    expect(r.status).toBe('BLOCKED');
  });

  it('undated audit does not get today as its date', () => {
    const r = AuditRegistryEngine.parseAuditContent('# Audit\nStatus: PASS', 'AUDIT_X.md');
    expect(r.date).toBe('');
  });

  it('ordinary table rows are not findings', () => {
    const r = AuditRegistryEngine.parseAuditContent(
      '# Audit\nStatus: PASS\n| Modul | Popis | Hodnota |\n|---|---|---|\n| Auth | přihlášení | zapnuto |\n| CMS | obsah | zapnuto |',
      'AUDIT_X_2026-01-01.md'
    );
    expect(r.findings.length).toBe(0);
  });

  it('registry sees audits/ and root e-Sbírka reports, not only docs/audit', () => {
    const files = AuditRegistryEngine.discoverAuditFiles();
    expect(files.some((f) => f.startsWith('audits/'))).toBe(true);
    expect(files).toContain('AUDIT_ESBIRKA_ENDPOINTS_2026-08-17.md');
    expect(files.some((f) => f.startsWith('docs/audit/'))).toBe(true);
  });

  it('evidence: stale audit (other commit) stays UNKNOWN', async () => {
    const rec: any = {
      commitSha: 'aaaaaaa',
      source: 'docs/audit/x.md',
      metrics: { testsTotal: 10, testsPassed: 10, testsFailed: 0 },
    };
    const ev = await deriveRuntimeEvidence([rec], 'bbbbbbb1234567');
    expect(ev.testSuiteStatus).toBe('UNKNOWN');
    expect(ev.tscStatus).toBe('UNKNOWN');
  });

  it('evidence: audit tied to HEAD verifies tests only', async () => {
    const rec: any = {
      commitSha: 'bbbbbbb',
      source: 'docs/audit/x.md',
      metrics: { testsTotal: 10, testsPassed: 9, testsFailed: 1 },
    };
    const ev = await deriveRuntimeEvidence([rec], 'bbbbbbb1234567');
    expect(ev.testSuiteStatus).toBe('FAILED');
    expect(ev.buildStatus).toBe('UNKNOWN');
    expect(ev.migrationStatus).toBe('UNKNOWN');
  });

  it('QA verdict: NOT_TESTED or no evidence is never production ready', () => {
    const base = { pass: 5, fail: 0, partial: 0, notTested: 0, p0: 0, p1: 0, p2: 0, p3: 0, discovered: 5, verifiedSkipped: 0 };
    expect(computeDeterministicVerdict({ ...base, notTested: 3 })).toBe('NOT PRODUCTION READY');
    expect(computeDeterministicVerdict({ ...base, pass: 0, discovered: 0 })).toBe('NOT PRODUCTION READY');
    expect(computeDeterministicVerdict({ ...base, discovered: 9 })).toBe('NOT PRODUCTION READY');
  });

  it('AI council is not skipped as clean pass when NOT_TESTED > 0', () => {
    const ctx: any = {
      testResults: { counts: { fail: 0, partial: 0, notTested: 2, p0: 0, p1: 0 } },
    };
    expect(shouldTriggerAICouncil(ctx)).toBe(true);
  });

  it('release-gate route never accepts caller-supplied evidence', () => {
    const src = read('src/routes/auditCenterRoutes.ts');
    expect(src).not.toContain('req.query.evidence');
    expect(src).toContain('evaluateReleaseGate()');
  });

  it('compliance audit tab invents no hash and claims no verification', () => {
    const src = read('src/components/admin/compliance/ComplianceAuditTab.tsx');
    expect(src).not.toContain('f3a9d20c');
    expect(src).not.toContain('nezvratn');
    expect(src).toContain('NOT_VERIFIED');
  });

  it('no seeded fake audit log', () => {
    const src = read('src/services/dbStore/miscContent.ts');
    expect(src).not.toContain('SYSTEM_INIT');
    expect(src).toContain('defaultAuditLogs: AuditLog[] = []');
  });
});
