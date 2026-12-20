import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { aiTelemetryService, AiTelemetryService } = await import('../src/services/ai/aiTelemetryService');
const { aiStatsManager } = await import('../src/services/qa/ai/aiStats');

const metric = (modelKey: string, latencyMs = 100, errorsCount = 0) => ({
  correlationId: `c-${modelKey}`,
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

test('mapa telemetrie má tvrdý limit: modely nad limit jdou do označeného přetečení, ostatní zůstanou úplné', () => {
  aiTelemetryService.reset();
  const limit = AiTelemetryService.maxDroppedKeys - 1; // 255 skutečných identit
  for (let i = 0; i < limit; i += 1) {
    aiTelemetryService.recordMetric(metric(`model-${i}`));
  }
  // Další nové modely už vlastní identitu nedostanou.
  aiTelemetryService.recordMetric(metric('model-nad-limit-1', 300, 1));
  aiTelemetryService.recordMetric(metric('model-nad-limit-2', 500, 1));
  // Známý model dál funguje pod vlastní identitou.
  aiTelemetryService.recordMetric(metric('model-0'));

  const summaries = aiTelemetryService.getTelemetrySummary();
  assert.ok(summaries.length <= AiTelemetryService.maxDroppedKeys,
    `souhrnů je ${summaries.length}, limit je ${AiTelemetryService.maxDroppedKeys}`);

  const overflow = summaries.find(s => s.isDroppedOverflowAggregate);
  assert.ok(overflow, 'přetečení musí být v souhrnu pravdivě označené');
  assert.equal(overflow.modelKey, AiTelemetryService.overflowModelKey);
  assert.equal(overflow.totalRequests, 2);
  assert.equal(overflow.totalErrors, 2);
  assert.equal(overflow.quotaType, 'UNKNOWN');
  assert.equal(overflow.quotaStatus, 'NOT_AVAILABLE_THROUGH_CURRENT_API');
  // Přetečený agregát slučuje různé modely: latence/tokeny/náklady
  // musí být null už před vytlačením z bufferu, ne až po něm.
  assert.equal(overflow.droppedMetricsCount, 0);
  assert.equal(overflow.avgLatencyMs, null);
  assert.equal(overflow.p95LatencyMs, null);
  assert.equal(overflow.totalInputTokens, null);
  assert.equal(overflow.totalOutputTokens, null);
  assert.equal(overflow.totalTokens, null);
  assert.equal(overflow.totalCachedTokens, null);
  assert.equal(overflow.totalReasoningTokens, null);
  assert.equal(overflow.totalCostUsd, null);

  const known = aiTelemetryService.getTelemetrySummary('model-0')[0];
  assert.equal(known.isDroppedOverflowAggregate, false);
  assert.equal(known.totalRequests, 2);
  assert.equal(known.avgLatencyMs, 100);
  assert.equal(known.totalTokens, 30);

  // Model nad limit se nevydává za vlastní řádek.
  assert.equal(aiTelemetryService.getTelemetrySummary('model-nad-limit-1').length, 0);
});

test('přetečení přežije i vytlačení z kruhového bufferu a mapa neroste', () => {
  aiTelemetryService.reset();
  const limit = AiTelemetryService.maxDroppedKeys - 1;
  for (let i = 0; i < limit; i += 1) {
    aiTelemetryService.recordMetric(metric(`m-${i}`));
  }
  // 3000 záznamů dalších modelů: všechny do přetečení, buffer je vytlačí.
  for (let i = 0; i < 3000; i += 1) {
    aiTelemetryService.recordMetric(metric(`nad-${i % 50}`));
  }
  const summaries = aiTelemetryService.getTelemetrySummary();
  assert.ok(summaries.length <= AiTelemetryService.maxDroppedKeys);
  const overflow = summaries.find(s => s.isDroppedOverflowAggregate);
  assert.ok(overflow);
  assert.equal(overflow.totalRequests, 3000);
  assert.ok(overflow.droppedMetricsCount > 0);
  assert.equal(overflow.avgLatencyMs, null);
  assert.equal(overflow.totalTokens, null);
  assert.equal(overflow.totalCostUsd, null);
});

test('extrémně dlouhé klíče se omezí a různé dlouhé klíče se neslijí', () => {
  aiTelemetryService.reset();
  const longA = `model-${'a'.repeat(500)}-1`;
  const longB = `model-${'a'.repeat(500)}-2`;
  const a = aiTelemetryService.recordMetric(metric(longA));
  const b = aiTelemetryService.recordMetric(metric(longB));
  assert.ok(a.modelKey.length <= AiTelemetryService.maxKeyLength);
  assert.ok(b.modelKey.length <= AiTelemetryService.maxKeyLength);
  assert.notEqual(a.modelKey, b.modelKey);
  assert.equal(aiTelemetryService.getTelemetrySummary().length, 2);
});

test('aiStats: limit providerů i důvodů přeskočení, kvóta se nevymýšlí', () => {
  aiStatsManager.resetStats();
  aiTelemetryService.reset();
  for (let i = 0; i < 200; i += 1) {
    aiStatsManager.recordCallDetails({
      provider: `provider-${i}`, model: `model-${i}`,
      promptTokens: 1, completionTokens: 1, latencyMs: 10, success: true,
    });
  }
  const stats = aiStatsManager.getStats();
  const providers = Object.values(stats.providers ?? {});
  assert.ok(providers.length <= 64, `providerů je ${providers.length}, limit je 64`);
  const overflow = stats.providers?.['__overflow__'];
  assert.ok(overflow, 'přetečení providerů musí být označené');
  assert.equal(overflow.model, 'NOT_VERIFIED');
  assert.ok(overflow.requestCount > 0);
  // Agregát cizích providerů nesmí vykazovat vlastní latenci/tokeny/náklady.
  assert.equal(overflow.avgLatencyMs, null);
  assert.equal(overflow.p95LatencyMs, null);
  assert.equal(overflow.promptTokens, null);
  assert.equal(overflow.completionTokens, null);
  assert.equal(overflow.totalTokens, null);
  assert.equal(overflow.estimatedCostUsd, null);
  assert.equal(overflow.costStatus, 'UNKNOWN');
  assert.equal(stats.totalCalls, 200);
  assert.equal(providers.reduce((acc, p) => acc + p.requestCount, 0), 200);

  for (let i = 0; i < 100; i += 1) aiStatsManager.recordSkipped(`duvod-${i}`);
  const after = aiStatsManager.getStats();
  assert.ok(Object.keys(after.skippedReasons).length <= 32);
  assert.equal(Object.values(after.skippedReasons).reduce((a, b) => a + b, 0), 100);
  assert.ok((after.skippedReasons['__overflow__'] ?? 0) > 0);

  // Kvóta z volání doložená není: telemetrie nesmí tvrdit API_QUOTA/OK.
  const summaries = aiTelemetryService.getTelemetrySummary();
  assert.ok(summaries.length > 0);
  for (const s of summaries) {
    assert.notEqual(s.quotaStatus, 'OK');
    assert.equal(s.quotaType, 'UNKNOWN');
  }
  aiStatsManager.resetStats();
  aiTelemetryService.reset();
});

test('před prvním voláním se náklady nevydávají za odhad a UI kvótu nevymýšlí', () => {
  aiStatsManager.resetStats();
  const stats = aiStatsManager.getStats();
  for (const p of Object.values(stats.providers ?? {})) {
    assert.equal(p.costStatus, 'UNKNOWN');
    assert.equal(p.requestCount, 0);
  }
  const tab = readFileSync(new URL('../src/components/admin/ai/TelemetryTab.tsx', import.meta.url), 'utf8');
  assert.ok(!tab.includes("tel?.quotaType || 'API_QUOTA'"), 'bez dat nesmí UI tvrdit API_QUOTA');
  assert.ok(!tab.includes("m.providerKey === 'gemini' ? 'NOT_AVAILABLE"), 'UI nesmí kvótu přepisovat podle providera');
});
