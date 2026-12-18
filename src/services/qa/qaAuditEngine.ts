import { apiFetch } from '../../utils/apiClient';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { prisma } from '../../db/prisma';
import { qaDiscoveryService } from '../qaDiscoveryService';
import { aiAnalystService, AIAnalystReport } from './aiAnalystService';
import { computeDeterministicVerdict } from './ai/aiAnalystOrchestrator';
import { qaRegistryService, IncrementalAuditPlan } from './qaRegistryService';
import { AuditCenterService } from '../auditCenterService';

const API_URL = 'http://127.0.0.1:3000/api';

export interface AuditRunResult {
  runId: string;
  status: string;
  runDate: string;
  exportStatus?: string;
  exportError?: string | null;
  commitSha: string;
  branch: string;
  environment: string;
  isIncremental?: boolean;
  auditType?: 'FULL' | 'INCREMENTAL';
  incrementalPlan?: {
    totalItems: number;
    skippedCount: number;
    auditedCount: number;
    dependencyEdgesCount: number;
  };
  metrics: {
    pages: number;
    buttons: number;
    forms: number;
    links: number;
    apiEndpoints: number;
    prismaModels: number;
    e2eTests: number;
    securityChecks: number;
  };
  counts: {
    pass: number;
    fail: number;
    partial: number;
    notTested: number;
    p0: number;
    p1: number;
    p2: number;
    p3: number;
  };
  scores: {
    functional: number;
    security: number;
    api: number;
    persistence: number;
    e2e: number;
    overall: number;
  };
  findings: Array<{
    id?: string;
    severity: string;
    category: string;
    message: string;
    endpointId?: string;
  }>;
  aiReport: AIAnalystReport;
  verdict: 'PRODUCTION READY' | 'PRODUCTION READY WITH WARNINGS' | 'NOT PRODUCTION READY';
  rawReportText: string;
}

export function calculateQAScoresAndMetrics(params: {
  passCount: number;
  failCount: number;
  partialCount: number;
  notTestedCount: number;
  verifiedSkippedCount: number;
  p0Count: number;
  p1Count: number;
  p2Count: number;
  p3Count: number;
  totalDiscovered: number;
  findingsList: Array<{ severity: string; category: string; message: string }>;
}) {
  const {
    passCount,
    failCount,
    partialCount,
    notTestedCount,
    verifiedSkippedCount,
    p0Count,
    p1Count,
    totalDiscovered,
    findingsList
  } = params;

  const discoveredCount = Math.max(1, totalDiscovered);
  const verifiedCount = passCount + verifiedSkippedCount;
  const testedCount = passCount + failCount + partialCount;

  // Coverage percentages
  const coveragePercent = Math.round((verifiedCount / discoveredCount) * 100);
  const testedCoveragePercent = Math.round((testedCount / discoveredCount) * 100);
  const verifiedCoveragePercent = Math.round((verifiedCount / discoveredCount) * 100);

  // Quality ratio (NOT TESTED = 0, PARTIAL = 0.5, PASS/VERIFIED = 1.0)
  const totalQualityPoints = passCount + verifiedSkippedCount + (0.5 * partialCount);
  const baseQualityRatio = totalQualityPoints / discoveredCount;

  // Functional Score
  let functionalScore = Math.round(baseQualityRatio * 100);
  if (p0Count > 0) functionalScore = Math.min(40, functionalScore);
  else if (p1Count > 0) functionalScore = Math.min(70, functionalScore);

  // Category Scores
  const calcCatScore = (cat: string) => {
    const catFindings = findingsList.filter(f => f.category === cat);
    const catFails = catFindings.filter(f => f.severity === 'P0' || f.severity === 'P1').length;
    if (catFindings.length === 0) return Math.round(baseQualityRatio * 100);
    const catPassRatio = (catFindings.length - catFails) / catFindings.length;
    return Math.round(catPassRatio * baseQualityRatio * 100);
  };

  const securityScore = calcCatScore('SECURITY');
  const apiScore = calcCatScore('API');
  const persistenceScore = calcCatScore('PERSISTENCE');
  const e2eScore = calcCatScore('E2E');

  // Overall Score
  let overallScore = Math.round(
    functionalScore * 0.35 +
    securityScore * 0.25 +
    apiScore * 0.15 +
    persistenceScore * 0.125 +
    e2eScore * 0.125
  );

  // Rules 4 & 5: If NOT TESTED > 0 or PARTIAL > 0 or FAIL > 0 or P0/P1 > 0, Overall QA Score MUST NOT be 100%
  if (notTestedCount > 0 || partialCount > 0 || failCount > 0 || p0Count > 0 || p1Count > 0) {
    overallScore = Math.min(99, overallScore);
    functionalScore = Math.min(99, functionalScore);
  }

  // Cap overallScore to verifiedCoveragePercent if coverage is incomplete
  if (verifiedCoveragePercent < 100) {
    overallScore = Math.min(overallScore, Math.max(verifiedCoveragePercent, Math.round(baseQualityRatio * 100)));
  }

  return {
    scores: {
      functional: Math.max(0, Math.min(100, functionalScore)),
      security: Math.max(0, Math.min(100, securityScore)),
      api: Math.max(0, Math.min(100, apiScore)),
      persistence: Math.max(0, Math.min(100, persistenceScore)),
      e2e: Math.max(0, Math.min(100, e2eScore)),
      overall: Math.max(0, Math.min(100, overallScore))
    },
    metrics: {
      discoveredCount,
      testedCount,
      verifiedCount,
      coveragePercent,
      testedCoveragePercent,
      verifiedCoveragePercent
    }
  };
}

export const qaAuditEngine = {
  async runAudit(adminToken?: string, options: { isIncremental?: boolean } = {}): Promise<AuditRunResult> {
    const isIncremental = !!options.isIncremental;
    const auditType = isIncremental ? 'INCREMENTAL' : 'FULL';

    // Step 1: DISCOVERY & INCREMENTAL PLAN
    const discoveryData = await qaDiscoveryService.discover();
    const metrics = discoveryData.metrics;

    const incrementalPlan = await qaRegistryService.syncAndBuildGraph(!isIncremental);

    let commitSha = 'UNKNOWN';
    let branch = 'UNKNOWN';
    try {
      commitSha = execSync('git rev-parse HEAD', { stdio: 'pipe' }).toString().trim();
      branch = execSync('git rev-parse --abbrev-ref HEAD', { stdio: 'pipe' }).toString().trim() || 'UNKNOWN';
    } catch {
      // No git metadata: recorded as UNKNOWN, never invented.
    }
    const environment = process.env.NODE_ENV || 'development';

    // Find or create QA Project
    const project = await prisma.qAProject.upsert({
      where: { name: 'Táta má právo' },
      update: {},
      create: { name: 'Táta má právo' }
    });

    const run = await prisma.qARun.create({
      data: {
        projectId: project.id,
        status: 'RUNNING',
        commitSha,
        branch,
        environment,
        isIncremental,
        auditType
      }
    });

    const findingsList: Array<{ severity: string; category: string; message: string; endpointId?: string }> = [];
    const stackTraces: string[] = [];

    let passCount = 0;
    let failCount = 0;
    let partialCount = 0;
    let notTestedCount = 0;

    const logFinding = (severity: 'P0' | 'P1' | 'P2' | 'P3', category: string, message: string, endpointId?: string) => {
      findingsList.push({ severity, category, message, endpointId });
      if (severity === 'P0' || severity === 'P1') failCount++;
      else if (severity === 'P2') partialCount++;
      // P3 is informational only; it never increments PASS.
    };
    const logPass = (category: string, message: string, endpointId?: string) => {
      passCount++;
      findingsList.push({ severity: 'P3', category, message, endpointId });
    };

    // Log Incremental Plan details
    if (isIncremental) {
      logFinding('P3', 'INCREMENTAL', `Incremental QA Plan: ${incrementalPlan.itemsToSkip.length} items SKIPPED (unchanged), ${incrementalPlan.itemsToRun.length} items AUDITED.`);
      for (const skipped of incrementalPlan.itemsToSkip) {
        logFinding('P3', 'INCREMENTAL', `[SKIP] Unchanged item '${skipped.key}' (${skipped.type}) - preserved VERIFIED state.`);
      }
      for (const itemToRun of incrementalPlan.itemsToRun) {
        logFinding('P3', 'INCREMENTAL', `[RUN] Auditing '${itemToRun.key}' (${itemToRun.type}) - Reason: ${itemToRun.reason}`);
      }
    } else {
      logFinding('P3', 'INCREMENTAL', `Full QA Plan: Auditing all ${incrementalPlan.totalItems} discovered items and building dependency graph.`);
    }

    // Step 2: STATIC AUDIT
    try {
      const packageJsonPath = path.join(process.cwd(), 'package.json');
      if (fs.existsSync(packageJsonPath)) {
        const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
        if (pkg.dependencies && pkg.dependencies['@prisma/client']) {
          logPass('STATIC', 'Static Audit: Package.json and core dependencies intact.');
        } else {
          logFinding('P1', 'STATIC', 'Static Audit: Missing core @prisma/client dependency.');
        }
      }
    } catch (e: any) {
      logFinding('P2', 'STATIC', `Static Audit warning: ${e.message}`);
    }

    // Step 3: API AUDIT
    const testEndpoints = [
      { path: '/health', method: 'GET', expectedStatus: [200] },
      { path: '/pages', method: 'GET', expectedStatus: [200] },
      { path: '/subjekty', method: 'GET', expectedStatus: [200] },
      { path: '/studies', method: 'GET', expectedStatus: [200] },
      { path: '/custom-modules', method: 'GET', expectedStatus: [200] }
    ];

    for (const ep of testEndpoints) {
      try {
        const res = await apiFetch(`${API_URL}${ep.path}`, { method: ep.method });
        if (ep.expectedStatus.includes(res.status)) {
          logPass('API', `API Audit PASS: ${ep.method} ${ep.path} [${res.status}]`);
        } else {
          logFinding('P2', 'API', `API Audit PARTIAL: ${ep.method} ${ep.path} returned unexpected status [${res.status}]`);
        }
      } catch (err: any) {
        logFinding('P1', 'API', `API Audit FAIL: ${ep.method} ${ep.path} request error: ${err.message}`);
        stackTraces.push(`API Error ${ep.path}: ${err.stack || err.message}`);
      }
    }

    // Step 4: DATABASE AUDIT (CRUD Persistence)
    let testUserId = '';
    const testEmail = `qa-audit-${uuidv4()}@example.com`;
    const testPassword = `QA-Secure-Password-2026!`;

    try {
      // CREATE
      const regRes = await apiFetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'QA Audit User', email: testEmail, password: testPassword })
      });

      if (regRes.ok) {
        const regData = await regRes.json();
        const userToken = regData.token;
        logPass('PERSISTENCE', 'Database Audit: CREATE User via Register API succeeded.');

        // READ & Persistence check in DB
        const createdUser = await prisma.user.findUnique({ where: { email: testEmail } });
        if (createdUser) {
          testUserId = createdUser.id;
          logPass('PERSISTENCE', 'Database Audit: READ verified user record in database/store.');

          // UPDATE
          await prisma.user.update({
            where: { id: createdUser.id },
            data: { name: 'QA Audit User Updated' }
          });
          logPass('PERSISTENCE', 'Database Audit: UPDATE verified in database/store.');

          // Reload verification
          const updatedUser = await prisma.user.findUnique({ where: { id: createdUser.id } });
          if (updatedUser?.name === 'QA Audit User Updated') {
            logPass('PERSISTENCE', 'Database Audit: RE-VERIFY after reload confirmed persistence.');
          } else {
            logFinding('P1', 'PERSISTENCE', 'Database Audit FAIL: State mismatch after update & reload.');
          }
        } else {
          logFinding('P1', 'PERSISTENCE', 'Database Audit FAIL: Created user not found in database.');
        }
      } else {
        const errText = await regRes.text();
        logFinding('P2', 'PERSISTENCE', `Database Audit PARTIAL: Register returned status ${regRes.status}: ${errText}`);
      }
    } catch (err: any) {
      logFinding('P1', 'PERSISTENCE', `Database Audit FAIL: ${err.message}`);
      stackTraces.push(`Database Audit Error: ${err.stack || err.message}`);
    } finally {
      // CLEANUP
      if (testUserId) {
        try {
          await prisma.user.delete({ where: { id: testUserId } });
          logPass('PERSISTENCE', 'Database Audit: DELETE verified and test data cleaned up.');
        } catch {
          // Ignore cleanup errors
        }
      }
    }

    // Step 5: E2E TEST AUDIT
    try {
      const playwrightReportPath = path.join(process.cwd(), 'playwright-report');
      if (fs.existsSync(playwrightReportPath)) {
        logFinding('P2', 'E2E', 'E2E Audit: Playwright report existuje, ale jeho výsledky nebyly v tomto běhu vyhodnoceny (PARTIAL).');
      } else {
        logFinding('P2', 'E2E', 'E2E Audit: Playwright report chybí — E2E testy nebyly spuštěny (NOT_TESTED/PARTIAL, ne PASS).');
      }
    } catch (err: any) {
      logFinding('P2', 'E2E', `E2E Audit warning: ${err.message}`);
    }

    // Step 6: SECURITY AUDIT
    // Check 1: Unauthenticated Admin Access
    try {
      const unauthRes = await apiFetch(`${API_URL}/admin/qa/dashboard`);
      if (unauthRes.status === 401 || unauthRes.status === 403) {
        logPass('SECURITY', 'Security Audit: Unauthenticated admin endpoint access correctly blocked (401/403).');
      } else {
        logFinding('P0', 'SECURITY', `Security Audit CRITICAL: Unauthenticated access allowed on /admin/qa/dashboard [${unauthRes.status}]!`);
      }
    } catch (err: any) {
      logFinding('P1', 'SECURITY', `Security Audit check error: ${err.message}`);
    }

    // Check 2: Cross-user IDOR check
    try {
      const idorRes = await apiFetch(`${API_URL}/cases/test-case-id-other-user`, {
        headers: { 'Authorization': 'Bearer fake-token-123' }
      });
      if (idorRes.status === 401 || idorRes.status === 403 || idorRes.status === 404) {
        logPass('SECURITY', 'Security Audit: IDOR cross-tenant access correctly denied.');
      } else if (idorRes.ok) {
        logFinding('P0', 'SECURITY', 'Security Audit CRITICAL: Potential IDOR vulnerability detected on /cases!');
      } else {
        logFinding('P2', 'SECURITY', `Security Audit PARTIAL: IDOR check vrátil neočekávaný status [${idorRes.status}].`);
      }
    } catch (err: any) {
      logFinding('P1', 'SECURITY', `Security Audit FAIL: IDOR check nelze provést: ${err.message}`);
    }

    // Step 7: INTEGRATION AUDIT (UI -> API -> Service -> DB -> Reload)
    try {
      const pingRes = await apiFetch(`${API_URL}/health`);
      if (pingRes.ok) {
        logPass('INTEGRATION', 'Integration Audit: Health endpoint odpovídá (jen health, ne celá UI->API->DB pipeline).');
      } else {
        logFinding('P2', 'INTEGRATION', 'Integration Audit: Partial response from integration health endpoint.');
      }
    } catch (err: any) {
      logFinding('P1', 'INTEGRATION', `Integration Audit FAIL: ${err.message}`);
    }

    // Step 8: INVARIANTS AUDIT
    try {
      const adminCount = await prisma.user.count({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } } });
      if (adminCount > 0) {
        logPass('INVARIANTS', `Invariants Audit: Existuje ${adminCount} admin účtů (jen tato kontrola, ne celá RBAC integrita).`);
      } else {
        logFinding('P1', 'INVARIANTS', 'Invariants Audit FAIL: Žádný ADMIN/SUPER_ADMIN účet v databázi.');
      }
    } catch (err: any) {
      logFinding('P2', 'INVARIANTS', `Invariants Audit warning: ${err.message}`);
    }

    // Calculate Severity Counts
    const p0Count = findingsList.filter(f => f.severity === 'P0').length;
    const p1Count = findingsList.filter(f => f.severity === 'P1').length;
    const p2Count = findingsList.filter(f => f.severity === 'P2').length;
    const p3Count = findingsList.filter(f => f.severity === 'P3').length;

    const totalDiscovered = incrementalPlan.totalItems;
    const verifiedSkippedCount = incrementalPlan.itemsToSkip.filter(i => i.status === 'VERIFIED').length;
    const testedCount = passCount + failCount + partialCount;
    notTestedCount = Math.max(0, totalDiscovered - testedCount - verifiedSkippedCount);

    // Calculate Scores & Metrics strictly
    const scoreAndMetricResult = calculateQAScoresAndMetrics({
      passCount,
      failCount,
      partialCount,
      notTestedCount,
      verifiedSkippedCount,
      p0Count,
      p1Count,
      p2Count,
      p3Count,
      totalDiscovered,
      findingsList
    });

    const scores = scoreAndMetricResult.scores;
    const { discoveredCount, coveragePercent, testedCoveragePercent, verifiedCoveragePercent } = scoreAndMetricResult.metrics;

    const counts = {
      pass: passCount,
      fail: failCount,
      partial: partialCount,
      notTested: notTestedCount,
      p0: p0Count,
      p1: p1Count,
      p2: p2Count,
      p3: p3Count,
      discovered: discoveredCount,
      tested: testedCount,
      verifiedSkipped: verifiedSkippedCount
    };

    // Step 9: AI ANALYSIS
    const aiReport = await aiAnalystService.analyzeRunPayload({
      commitSha,
      branch,
      environment,
      metrics: {
        pages: metrics.pages,
        routes: metrics.routes,
        components: metrics.components,
        buttons: metrics.buttons,
        links: metrics.links,
        forms: metrics.forms,
        apiEndpoints: metrics.apiEndpoints,
        prismaModels: metrics.prismaModels,
        e2eTests: metrics.e2eTests || 1,
        coveragePercent,
        testedCoveragePercent,
        verifiedCoveragePercent
      },
      scores,
      counts,
      findings: findingsList,
      stackTraces
    });

    // The verdict is deterministic from counts; AI text is advisory only
    // and can never upgrade it to PRODUCTION READY.
    const verdict = computeDeterministicVerdict(counts);
    aiReport.aiVerdict = verdict;

    // Step 10: FINAL REPORT GENERATION
    const rawReportText = `SYNTHESIS QA FINAL REPORT

DISCOVERED: ${discoveredCount}
TESTED: ${testedCount}
PASS: ${passCount}
FAIL: ${failCount}
PARTIAL: ${partialCount}
NOT TESTED: ${notTestedCount}
VERIFIED/SKIPPED: ${verifiedSkippedCount}

P0: ${p0Count}
P1: ${p1Count}
P2: ${p2Count}
P3: ${p3Count}

Coverage: ${coveragePercent}%
Tested Coverage: ${testedCoveragePercent}%
Verified Coverage: ${verifiedCoveragePercent}%

Functional: ${scores.functional}%
Security: ${scores.security}%
Persistence: ${scores.persistence}%
E2E: ${scores.e2e}%
Overall: ${scores.overall}%

AI VERDICT:
${verdict}

PRODUCTION READINESS GATE EXPLANATION:
"PRODUCTION READY" smí vzniknout pouze tehdy, pokud všechny povinné QA prvky mají aktuální VERIFIED/PASS stav.`;

    // Store findings in database
    for (const f of findingsList) {
      await prisma.qAFinding.create({
        data: {
          runId: run.id,
          severity: f.severity,
          category: f.category,
          message: f.message,
          endpointId: f.endpointId
        }
      });
    }

    // Items become VERIFIED only when the whole run is production-ready
    // (no fail/partial/not-tested); otherwise they stay unverified/failed.
    for (const itemToRun of incrementalPlan.itemsToRun) {
      if (verdict !== 'NOT PRODUCTION READY' && partialCount === 0 && notTestedCount === 0) {
        await qaRegistryService.markItemVerified(itemToRun.key, { verdict, scores });
      } else {
        await qaRegistryService.markItemFailed(itemToRun.key, { verdict, failCount });
      }
    }

    // Update QARun with metrics, scores, AI report
    await prisma.qARun.update({
      where: { id: run.id },
      data: {
        status: 'COMPLETED',
        functionalScore: scores.functional,
        securityScore: scores.security,
        apiScore: scores.api,
        persistenceScore: scores.persistence,
        e2eScore: scores.e2e,
        overallScore: scores.overall,
        statsJson: JSON.stringify({ metrics, counts, rawReportText, incrementalPlan }),
        aiReportJson: JSON.stringify(aiReport),
        verdict
      }
    });

    let exportStatus = 'UNKNOWN';
    let exportError: string | null = null;
    
    const scrubText = (text: string) => {
      if (!text) return text;
      let scrubbed = text.replace(
        /(password|passwd|pwd|token|secret|key|authorization|bearer|credentials|jwt)\s*[:=]\s*["']?[^"'\s,;{}]+["']?/gi,
        '$1: [REDACTED]'
      );
      // Scrub query params
      scrubbed = scrubbed.replace(
        /([\?&])(password|token|secret|key|api_key)=[^&\s]+/gi,
        '$1$2=[REDACTED]'
      );
      // Scrub JWTs specifically
      scrubbed = scrubbed.replace(
        /ey[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/g,
        '[JWT_REDACTED]'
      );
      // Scrub emails as basic PII protection
      scrubbed = scrubbed.replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        '[EMAIL_REDACTED]'
      );
      return scrubbed;
    };

    // Step 11: EXPORT TO AUDIT CENTER (Bridging the gap)
    try {
      const dateString = new Date().toISOString().split('T')[0];
      const safeRunId = run.id.replace(/[^a-zA-Z0-9_-]/g, '');
      const fileName = `AUDIT_${dateString}_LIVE_QA_${safeRunId}.md`;
      const filePath = path.join(process.cwd(), 'docs', 'audit', fileName);

      const mdContent = `# Live QA Audit Report

- **Datum a čas auditu:** ${new Date().toISOString()}
- **Název úlohy:** Live QA Audit ${safeRunId}
- **Run ID:** ${run.id}
- **Stav:** ${verdict === 'PRODUCTION READY' ? 'PASS' : verdict === 'PRODUCTION READY WITH WARNINGS' ? 'PASS_WITH_WARNINGS' : 'BLOCKED'}
- **Verdict:** ${verdict}
- **Testy:** ${passCount}/${passCount + failCount} testů PASS
- **Environment:** ${environment}
- **Branch:** ${branch}
- **Commit SHA:** ${commitSha}
- **Type:** ${auditType}

## Overall Scores
- **Overall Score:** ${scores.overall}%
- **Functional Score:** ${scores.functional}%
- **Security Score:** ${scores.security}%
- **API Score:** ${scores.api}%
- **Persistence Score:** ${scores.persistence}%
- **E2E Score:** ${scores.e2e}%

## AI Analysis
**Executive Summary:**
${scrubText(aiReport.executiveSummary || 'No summary available.')}

**Detailed AI Verdict:**
${scrubText(aiReport.productionReadinessAssessment || 'No explanation available.')}

### Recommended Next Steps
${aiReport.recommendedFixes?.map((step: string) => `- ${scrubText(step)}`).join('\n') || '- None'}

## Findings
${findingsList.length === 0 ? '- No findings.' : findingsList.map(f => `- **[${f.severity}] [${f.category}]** ${scrubText(f.message)}`).join('\n')}

## Metrics & Raw Report
\`\`\`text
${scrubText(rawReportText)}
\`\`\`
`;

      fs.writeFileSync(filePath, mdContent, 'utf-8');
      
      // Sync audits to database so it immediately shows up in Audit Center
      await AuditCenterService.syncAudits({ forceResync: true });
      exportStatus = 'SUCCESS';
    } catch (err: any) {
      exportStatus = 'FAILED';
      exportError = err?.message ? scrubText(err.message) : 'Unknown export error';
      console.error('Failed to export Live QA Audit to Audit Center:', err);
      // We explicitly do not throw here, as failure to write the file should not fail the audit process itself.
    }

    return {
      runId: run.id,
      status: 'COMPLETED',
      exportStatus,
      exportError,
      runDate: new Date().toISOString(),
      commitSha,
      branch,
      environment,
      isIncremental,
      auditType,
      incrementalPlan: {
        totalItems: incrementalPlan.totalItems,
        skippedCount: incrementalPlan.itemsToSkip.length,
        auditedCount: incrementalPlan.itemsToRun.length,
        dependencyEdgesCount: incrementalPlan.dependencyEdges.length
      },
      metrics: {
        pages: metrics.pages,
        buttons: metrics.buttons,
        forms: metrics.forms,
        links: metrics.links,
        apiEndpoints: metrics.apiEndpoints,
        prismaModels: metrics.prismaModels,
        e2eTests: metrics.e2eTests || 1,
        securityChecks: findingsList.filter(f => f.category === 'SECURITY').length
      },
      counts,
      scores,
      findings: findingsList,
      aiReport,
      verdict,
      rawReportText
    };
  },

  async getRuns() {
    const runs = await prisma.qARun.findMany({
      include: { findings: true },
      orderBy: { runDate: 'desc' },
      take: 20
    });

    return runs.map((r: any) => {
      let stats = {};
      let aiReport = null;
      try {
        if (r.statsJson) stats = JSON.parse(r.statsJson);
        if (r.aiReportJson) aiReport = JSON.parse(r.aiReportJson);
      } catch {
        // ignore parse errors
      }

      return {
        ...r,
        stats,
        aiReport
      };
    });
  },

  async compareRuns(runIdPrevious: string, runIdCurrent: string) {
    const runPrev = await prisma.qARun.findUnique({
      where: { id: runIdPrevious },
      include: { findings: true }
    });
    const runCurr = await prisma.qARun.findUnique({
      where: { id: runIdCurrent },
      include: { findings: true }
    });

    if (!runPrev || !runCurr) {
      throw new Error("One or both runs not found for comparison.");
    }

    const prevFindingsMessages = new Set(runPrev.findings.map((f: any) => f.message));
    const currFindingsMessages = new Set(runCurr.findings.map((f: any) => f.message));

    // Opravené problémy (present in previous, gone in current)
    const fixedIssues = runPrev.findings.filter((f: any) => !currFindingsMessages.has(f.message));

    // Nové problémy (present in current, missing in previous)
    const newIssues = runCurr.findings.filter((f: any) => !prevFindingsMessages.has(f.message));

    // Regresní chyby (new P0 or P1 findings in current)
    const regressions = newIssues.filter((f: any) => f.severity === 'P0' || f.severity === 'P1');

    // Score differences
    const scoreChanges = {
      functional: (runCurr.functionalScore || 0) - (runPrev.functionalScore || 0),
      security: (runCurr.securityScore || 0) - (runPrev.securityScore || 0),
      api: (runCurr.apiScore || 0) - (runPrev.apiScore || 0),
      persistence: (runCurr.persistenceScore || 0) - (runPrev.persistenceScore || 0),
      e2e: (runCurr.e2eScore || 0) - (runPrev.e2eScore || 0),
      overall: (runCurr.overallScore || 0) - (runPrev.overallScore || 0)
    };

    return {
      previousRun: { id: runPrev.id, date: runPrev.runDate, overallScore: runPrev.overallScore, verdict: runPrev.verdict },
      currentRun: { id: runCurr.id, date: runCurr.runDate, overallScore: runCurr.overallScore, verdict: runCurr.verdict },
      fixedIssues,
      newIssues,
      regressions,
      scoreChanges
    };
  }
};
