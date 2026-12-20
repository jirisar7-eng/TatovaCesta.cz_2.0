import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { aiStatsManager } = await import('../src/services/qa/ai/aiStats');
const { aiTelemetryService } = await import('../src/services/ai/aiTelemetryService');

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('smíšená známá a neznámá latence dá null průměr i p95 v obou telemetriích', () => {
  aiStatsManager.resetStats();
  aiTelemetryService.reset();
  aiStatsManager.recordCallDetails({
    provider: 'gemini', model: 'model-latence', promptTokens: 1,
    completionTokens: 1, latencyMs: 100, success: true,
  });
  let stats = aiStatsManager.getStats();
  assert.equal(stats.providers!.gemini.avgLatencyMs, 100);
  assert.equal(stats.providers!.gemini.p95LatencyMs, 100);
  assert.equal(aiTelemetryService.getTelemetrySummary('model-latence')[0].avgLatencyMs, 100);

  aiStatsManager.recordCallDetails({
    provider: 'gemini', model: 'model-latence', promptTokens: 1,
    completionTokens: 1, latencyMs: null, success: false,
  });
  stats = aiStatsManager.getStats();
  assert.equal(stats.providers!.gemini.avgLatencyMs, null);
  assert.equal(stats.providers!.gemini.p95LatencyMs, null);
  const summary = aiTelemetryService.getTelemetrySummary('model-latence')[0];
  assert.equal(summary.avgLatencyMs, null);
  assert.equal(summary.p95LatencyMs, null);
});

test('neplatná nebo agregovaná latence se do průměru nedostane', () => {
  aiTelemetryService.reset();
  const metric = {
    correlationId: 'c1', providerKey: 'gemini', modelKey: 'model-agregat',
    providerModelId: 'model-agregat', requestCount: 2, inputTokens: 1,
    outputTokens: 1, totalTokens: 2, cachedTokens: null, reasoningTokens: null,
    latencyMs: 50, errorsCount: 0, retriesCount: 0, fallbacksCount: 0,
    estimatedCostUsd: null, quotaType: 'API_QUOTA' as const, quotaStatus: 'OK' as const,
  };
  aiTelemetryService.recordMetric(metric);
  assert.equal(aiTelemetryService.getTelemetrySummary('model-agregat')[0].avgLatencyMs, null);
  aiTelemetryService.reset();
  aiTelemetryService.recordMetric({ ...metric, requestCount: 1, latencyMs: -1 });
  assert.equal(aiTelemetryService.getTelemetrySummary('model-agregat')[0].p95LatencyMs, null);
});

test('před prvním voláním se nevymýšlí model providera', () => {
  aiStatsManager.resetStats();
  const stats = aiStatsManager.getStats();
  for (const provider of Object.values(stats.providers!)) {
    assert.equal(provider.model, 'NOT_VERIFIED');
    assert.equal(provider.requestCount, 0);
    assert.equal(provider.avgLatencyMs, null);
  }
});

test('neznámá latence a model se v UI ani službách nenahrazují nulou či názvem', () => {
  const panel = read('src/components/admin/audit/OrionAssistantPanel.tsx');
  assert.ok(!panel.includes('gemini-3.7-flash'));
  assert.ok(!panel.includes('latencyMs || 0'));
  assert.ok(panel.includes('NOT_VERIFIED'));

  for (const path of [
    'src/services/audit/databaseAuditService.ts',
    'src/services/ai/aiModelRegistry.ts',
    'src/services/audit/vpsDiagnosticCollect.ts',
    'src/services/notionAuditMirror.ts',
  ]) {
    const source = read(path);
    assert.ok(!source.includes('latencyMs: -1'), path);
    assert.ok(!source.includes('latencyMs: 0'), path);
    assert.ok(!source.includes('latencyMs || 0'), path);
  }

  const header = read('src/components/admin/ai/AiControlHeader.tsx');
  assert.ok(header.includes('Nejvyšší P95 providerů'));
  assert.ok(header.includes('active.every'));
  const telemetryTab = read('src/components/admin/ai/TelemetryTab.tsx');
  assert.ok(!telemetryTab.includes('m.stats?.avgLatencyMs'));
  assert.ok(!telemetryTab.includes('m.stats?.estimatedCostUsd'));
  assert.ok(!telemetryTab.includes('m.stats?.requestCount'));
});
