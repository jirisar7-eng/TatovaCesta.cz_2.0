import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { calculateQAScoresAndMetrics } from '../src/services/qa/qaAuditEngine';
import { buildQaRunAnalysisInput, latestCompletedRun } from '../src/services/qa/qaRunContext';
import { computeDeterministicVerdict } from '../src/services/qa/ai/aiAnalystOrchestrator';
import { getFunnelStatsImpl } from '../src/services/analyticsInsights';
import { computeDetailedStats } from '../src/services/analyticsDetailed';

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('QA bez otestované kontroly nemá skóre 0 ani 100, ale null', () => {
  const r = calculateQAScoresAndMetrics({
    passCount: 0, failCount: 0, partialCount: 0, notTestedCount: 0,
    verifiedSkippedCount: 0, p0Count: 0, p1Count: 0, p2Count: 0, p3Count: 0,
    totalDiscovered: 0, findingsList: [],
  });
  assert.deepEqual(r.scores, {
    functional: null, security: null, api: null,
    persistence: null, e2e: null, overall: null,
  });
  assert.equal(r.metrics.coveragePercent, null);
  assert.equal(r.metrics.discoveredCount, 0);
});

test('netestovaná kategorie QA je null, skutečná nula zůstává nula', () => {
  const r = calculateQAScoresAndMetrics({
    passCount: 1, failCount: 1, partialCount: 0, notTestedCount: 0,
    verifiedSkippedCount: 0, p0Count: 0, p1Count: 1, p2Count: 0, p3Count: 0,
    totalDiscovered: 2, findingsList: [],
    categoryCounts: {
      SECURITY: { pass: 0, fail: 1, partial: 0 },
      API: { pass: 1, fail: 0, partial: 0 },
    },
  });
  assert.equal(r.scores.security, 0);
  assert.equal(r.scores.api, 100);
  assert.equal(r.scores.e2e, null);
  assert.equal(r.scores.persistence, null);
});

test('nedokončený QA běh se nebere jako poslední výsledek ani pro AI', () => {
  const running = { id: 'run', status: 'RUNNING', overallScore: 100, verdict: 'PRODUCTION READY', findings: [] };
  const completed = { id: 'done', status: 'COMPLETED', overallScore: 81, verdict: 'NOT PRODUCTION READY', findings: [] };
  assert.equal(latestCompletedRun([running, completed])?.id, 'done');
  assert.equal(latestCompletedRun([running]), null);
  const input = buildQaRunAnalysisInput(running);
  assert.deepEqual(Object.values(input.scores), [null, null, null, null, null, null]);
  assert.deepEqual(Object.values(input.metrics), [null, null, null, null, null, null, null, null, null]);
  // Chybějící, neznámý ani jinak zapsaný status není dokončený běh:
  // staré skóre 100, počty ani nálezy nesmí projít do AI analýzy.
  for (const status of [undefined, null, '', 'UNKNOWN', 'completed', 'COMPLETED ']) {
    const stale: any = {
      status, overallScore: 100, functionalScore: 100, verdict: 'PRODUCTION READY',
      commitSha: 'main-HEAD', pagesScanned: 10, passCount: 5, failCount: 0,
      stats: { scores: { overall: 100 }, counts: { pass: 5, fail: 0, discovered: 5 } },
      findings: [{ id: 'stale' }],
    };
    if (status === undefined) delete stale.status;
    assert.equal(latestCompletedRun([stale]), null);
    const staleInput = buildQaRunAnalysisInput(stale);
    assert.equal(staleInput.commitSha, 'UNKNOWN');
    assert.deepEqual(Object.values(staleInput.scores), [null, null, null, null, null, null]);
    assert.deepEqual(Object.values(staleInput.metrics), [null, null, null, null, null, null, null, null, null]);
    assert.ok(Object.values(staleInput.counts).every((v) => v === null));
    assert.deepEqual(staleInput.findings, []);
  }
  assert.equal(computeDeterministicVerdict({
    pass: null, fail: 0, partial: 0, notTested: 0, p0: 0, p1: 0, p2: 0, p3: 0,
  }), 'NOT PRODUCTION READY');
});

test('schéma a migrace QA nemají falešné výchozí skóre ani verdikt', () => {
  const schema = read('prisma/schema.prisma');
  const qaRun = schema.slice(schema.indexOf('model QARun'), schema.indexOf('model QAFinding'));
  assert.ok(!qaRun.includes('@default(100.0)'));
  assert.ok(!qaRun.includes('@default("PRODUCTION READY")'));
  assert.ok(!qaRun.includes('@default("main-HEAD")'));
  assert.ok(qaRun.includes('overallScore     Float?'));
  const migration = read('prisma/migrations/20261220_qa_bez_falesnych_vychozich/migration.sql');
  assert.ok(migration.includes('WHERE "status" <> \'COMPLETED\''));
  assert.ok(migration.includes('"overallScore" = NULL'));
});

test('UI QA a e-Sbírky neukazuje chybějící údaj jako 100 %', () => {
  const runs = read('src/components/admin/qa/QARunsTab.tsx');
  assert.ok(!runs.includes('|| 100'));
  assert.ok(runs.includes("r.status === 'COMPLETED'"));
  assert.ok(runs.includes('changeClass'));
  const badges = read('src/components/admin/qa/qaBadges.tsx');
  assert.ok(badges.includes('VERDIKT NEUVEDEN'));
  const esbirka = read('src/components/admin/esbirka/useEsbirkaAdminPanel.ts');
  assert.ok(esbirka.includes('successRate: null'));
  assert.ok(!esbirka.includes('successRate: 100'));
});

test('funnel bez startů nemá konverzi ani opuštění', async () => {
  const funnel = await getFunnelStatsImpl(
    { getAllEvents: async () => [], filterEventsByTimeRange: (events: any[]) => events } as any,
    'generator_podani',
    '30d',
  );
  assert.equal(funnel.totalStarts, 0);
  assert.equal(funnel.completionRate, null);
  assert.equal(funnel.abandonmentRate, null);
  assert.ok(funnel.steps.every((s) => s.conversionFromFirstStep === null));
  assert.ok(funnel.steps.every((s) => s.conversionFromPrevStep === null));
});

test('detailní statistiky bez dat a trend z nuly nejsou vymyšlená procenta', () => {
  const empty = computeDetailedStats([], 'today', new Date('2026-12-20T12:00:00'));
  assert.equal(empty.totals.bounceRate, null);
  assert.equal(empty.totals.avgPagesPerSession, null);
  assert.equal(empty.totals.avgSessionSeconds, null);
  assert.equal(empty.dataQuality.deviceCoverage, null);
  assert.equal(empty.comparison.sessions, 0);

  const event: any = {
    id: '1', sessionId: 's1', eventType: 'page_view', route: '/',
    timestamp: '2026-12-20T10:00:00', createdAt: '2026-12-20T10:00:00',
    isAnonymous: true, metadata: {},
  };
  const current = computeDetailedStats([event], 'today', new Date('2026-12-20T12:00:00'));
  assert.equal(current.comparison.sessions, null);
  assert.equal(current.services[0].completionRate, null);
  assert.equal(current.services[0].trend, null);
});

test('neznámá cena modelu se nezobrazuje ani neukládá jako nula', () => {
  const tab = read('src/components/admin/ai/ModelsTab.tsx');
  assert.ok(tab.includes("'neuvedena'"));
  assert.ok(!tab.includes('inputPricePer1M ?? 0'));
  const hook = read('src/components/admin/ai/useAiModelControlCenter.ts');
  assert.ok(hook.includes("model.inputPricePer1M ?? ''"));
  assert.ok(hook.includes("editForm.inputPricePer1M === '' ? null"));
  const registry = read('src/services/ai/aiModelRegistry.ts');
  assert.ok(registry.includes('inputPricePer1M: m.inputPricePer1M ?? null'));
  assert.ok(registry.includes('contextWindow: m.contextWindow ?? null'));
  assert.ok(!registry.includes('contextWindow: m.contextWindow || 128000'));
});
