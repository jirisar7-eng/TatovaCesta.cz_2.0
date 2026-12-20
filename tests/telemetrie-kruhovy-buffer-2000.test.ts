import test from 'node:test';
import assert from 'node:assert/strict';

const { aiTelemetryService } = await import('../src/services/ai/aiTelemetryService');

const metric = (modelKey: string, latencyMs: number, errorsCount = 0) => ({
  correlationId: `c-${modelKey}-${latencyMs}-${errorsCount}`,
  providerKey: 'gemini',
  modelKey,
  providerModelId: modelKey,
  requestCount: 1,
  inputTokens: 10,
  outputTokens: 5,
  totalTokens: 15,
  cachedTokens: 0,
  reasoningTokens: 0,
  latencyMs,
  errorsCount,
  retriesCount: 0,
  fallbacksCount: 0,
  estimatedCostUsd: 0.001,
  quotaType: 'API_QUOTA' as const,
  quotaStatus: 'OK' as const,
});

test('přesně 2000 záznamů je úplná sada, 2001. vytlačí nejstarší a souhrn to přizná', () => {
  aiTelemetryService.reset();
  // První záznam nese chybu, ať je vidět, že se počty chyb po vytlačení neztratí.
  aiTelemetryService.recordMetric(metric('model-buffer', 100, 1));
  for (let i = 1; i < 2000; i += 1) {
    aiTelemetryService.recordMetric(metric('model-buffer', 100));
  }
  let summary = aiTelemetryService.getTelemetrySummary('model-buffer')[0];
  assert.equal(summary.droppedMetricsCount, 0);
  assert.equal(summary.totalRequests, 2000);
  assert.equal(summary.avgLatencyMs, 100);
  assert.equal(summary.p95LatencyMs, 100);
  assert.equal(summary.totalTokens, 2000 * 15);

  aiTelemetryService.recordMetric(metric('model-buffer', 100));
  summary = aiTelemetryService.getTelemetrySummary('model-buffer')[0];
  assert.equal(summary.droppedMetricsCount, 1);
  // Počty zůstávají úplné, latence a součty tokenů/nákladů už celek nejsou.
  assert.equal(summary.totalRequests, 2001);
  assert.equal(summary.totalErrors, 1);
  assert.equal(summary.avgLatencyMs, null);
  assert.equal(summary.p95LatencyMs, null);
  assert.equal(summary.totalInputTokens, null);
  assert.equal(summary.totalTokens, null);
  assert.equal(summary.totalCostUsd, null);
});

test('model vytlačený cizími záznamy ze souhrnu nezmizí a druhý model zůstane úplný', () => {
  aiTelemetryService.reset();
  aiTelemetryService.recordMetric(metric('model-vytlaceny', 50, 1));
  for (let i = 0; i < 2000; i += 1) {
    aiTelemetryService.recordMetric(metric('model-plny', 200));
  }

  const evicted = aiTelemetryService.getTelemetrySummary('model-vytlaceny')[0];
  assert.ok(evicted, 'vytlačený model musí v souhrnu zůstat');
  assert.equal(evicted.droppedMetricsCount, 1);
  assert.equal(evicted.totalRequests, 1);
  assert.equal(evicted.totalErrors, 1);
  assert.equal(evicted.avgLatencyMs, null);
  assert.equal(evicted.p95LatencyMs, null);
  assert.equal(evicted.totalTokens, null);

  const full = aiTelemetryService.getTelemetrySummary('model-plny')[0];
  assert.equal(full.droppedMetricsCount, 0);
  assert.equal(full.totalRequests, 2000);
  assert.equal(full.avgLatencyMs, 200);
  assert.equal(full.p95LatencyMs, 200);
});

test('reset evidenci vytlačených záznamů smaže', () => {
  aiTelemetryService.reset();
  for (let i = 0; i < 2001; i += 1) {
    aiTelemetryService.recordMetric(metric('model-reset', 100));
  }
  assert.equal(aiTelemetryService.getTelemetrySummary('model-reset')[0].droppedMetricsCount, 1);

  aiTelemetryService.reset();
  aiTelemetryService.recordMetric(metric('model-reset', 100));
  const summary = aiTelemetryService.getTelemetrySummary('model-reset')[0];
  assert.equal(summary.droppedMetricsCount, 0);
  assert.equal(summary.totalRequests, 1);
  assert.equal(summary.avgLatencyMs, 100);
});
