import test from 'node:test';
import assert from 'node:assert/strict';

const { aiStatsManager } = await import('../src/services/qa/ai/aiStats');
const { aiTelemetryService } = await import('../src/services/ai/aiTelemetryService');
const { OrionTraceStore } = await import('../src/services/audit/orionTraceStore');
const { validateGoogleIdTokenClaims } = await import('../src/services/oauthService');

const user: any = { id: 'u1', email: 'a@example.cz', role: 'ADMIN' };

test('neznámé tokeny a náklady jsou null v aiStats i telemetrii registru', () => {
  aiStatsManager.resetStats();
  aiTelemetryService.reset();
  aiStatsManager.recordCallDetails({
    provider: 'gemini', model: 'model-neznamy', promptTokens: null,
    completionTokens: null, latencyMs: null, success: false, errorMsg: 'chyba',
  });
  const stats = aiStatsManager.getStats();
  assert.equal(stats.tokenUsage.promptTokens, null);
  assert.equal(stats.tokenUsage.completionTokens, null);
  assert.equal(stats.tokenUsage.totalTokens, null);
  assert.equal(stats.estimatedCostUsd, null);
  assert.equal(stats.providers!.gemini.promptTokens, null);
  assert.equal(stats.providers!.gemini.totalTokens, null);
  assert.equal(stats.providers!.gemini.estimatedCostUsd, null);
  assert.equal(stats.providers!.gemini.costStatus, 'UNKNOWN');
  assert.equal(stats.providers!.gemini.avgLatencyMs, null);
  assert.equal(stats.history![0].latencyMs, null);

  const summary = aiTelemetryService.getTelemetrySummary('model-neznamy');
  assert.equal(summary.length, 1);
  assert.equal(summary[0].totalInputTokens, null);
  assert.equal(summary[0].totalOutputTokens, null);
  assert.equal(summary[0].totalTokens, null);
  assert.equal(summary[0].totalCachedTokens, null);
  assert.equal(summary[0].totalCostUsd, null);
  assert.equal(summary[0].avgLatencyMs, null);
  assert.equal(summary[0].totalErrors, 1);
});

test('neznámá hodnota po známé znehodnotí součet, nevrátí částečný', () => {
  aiStatsManager.resetStats();
  aiTelemetryService.reset();
  aiStatsManager.recordCallDetails({
    provider: 'grok', model: 'model-mix', promptTokens: 10,
    completionTokens: 5, latencyMs: 20, success: true,
  });
  aiStatsManager.recordCallDetails({
    provider: 'grok', model: 'model-mix', promptTokens: null,
    completionTokens: 5, latencyMs: 30, success: true,
  });
  const stats = aiStatsManager.getStats();
  assert.equal(stats.tokenUsage.promptTokens, null);
  assert.equal(stats.tokenUsage.completionTokens, 10);
  assert.equal(stats.tokenUsage.totalTokens, null);
  assert.equal(stats.estimatedCostUsd, null);
  const summary = aiTelemetryService.getTelemetrySummary('model-mix');
  assert.equal(summary[0].totalInputTokens, null);
  assert.equal(summary[0].totalOutputTokens, 10);
  assert.equal(summary[0].totalTokens, null);
  assert.equal(summary[0].totalCostUsd, null);
  assert.equal(summary[0].avgLatencyMs, 25);
});

test('recordCall úspěch nepředpokládá, bere skutečný výsledek volajícího', () => {
  aiStatsManager.resetStats();
  aiTelemetryService.reset();
  aiStatsManager.recordCall('groq', 10, 5, false);
  aiStatsManager.recordCall('groq', 10, 5, true);
  const stats = aiStatsManager.getStats();
  assert.equal(stats.providers!.groq.successCount, 1);
  assert.equal(stats.providers!.groq.failureCount, 1);
  assert.equal(stats.history![0].success, false);
  assert.equal(stats.history![0].latencyMs, null);
  assert.equal(stats.providers!.groq.avgLatencyMs, null);
});

test('po completeTrace nezůstane ACTIVE krok a telemetrie trace je null', () => {
  OrionTraceStore.reset();
  const started = OrionTraceStore.startTrace(user, 'REGISTRY');
  assert.equal(started.telemetry.promptTokens, null);
  assert.equal(started.telemetry.totalTokens, null);
  assert.equal(started.telemetry.estimatedCostUsd, null);
  OrionTraceStore.updateStep('USER', 'COMPLETED', 3);
  OrionTraceStore.updateStep('CONTEXT', 'ACTIVE');
  const done = OrionTraceStore.completeTrace('hotovo')!;
  assert.equal(done.status, 'COMPLETED');
  assert.equal(done.steps.some(s => s.status === 'ACTIVE'), false);
  assert.equal(done.steps.find(s => s.id === 'CONTEXT')!.status, 'BLOCKED');

  OrionTraceStore.reset();
  OrionTraceStore.startTrace(user, 'REGISTRY');
  const failed = OrionTraceStore.completeTrace('chyba', undefined, 'FAILED')!;
  assert.equal(failed.steps.some(s => s.status === 'ACTIVE'), false);
  assert.equal(failed.steps.find(s => s.id === 'USER')!.status, 'FAILED');
});

test('Google iat hranice se ověřují za běhu, ne jen textově', () => {
  const now = 1_800_000_000;
  const base = { sub: '123', nonce: 'nonce-1', exp: now + 3600, email_verified: true };
  // Přesně na hranicích projde.
  validateGoogleIdTokenClaims({ ...base, iat: now + 60 }, 'nonce-1', now);
  validateGoogleIdTokenClaims({ ...base, iat: now - 24 * 60 * 60 }, 'nonce-1', now);
  validateGoogleIdTokenClaims({ ...base, iat: now }, 'nonce-1', now);
  // Za hranicemi a nečíselné hodnoty neprojdou.
  for (const iat of [now + 61, now - 24 * 60 * 60 - 1, Number.NaN, Number.POSITIVE_INFINITY, '123', undefined]) {
    assert.throws(
      () => validateGoogleIdTokenClaims({ ...base, iat }, 'nonce-1', now),
      /iat mimo povolené okno/,
      `iat=${String(iat)}`,
    );
  }
  assert.throws(() => validateGoogleIdTokenClaims({ ...base, iat: now, exp: Number.NaN }, 'nonce-1', now), /claimy/);
  assert.throws(() => validateGoogleIdTokenClaims({ ...base, iat: now, sub: '' }, 'nonce-1', now), /claimy/);
  assert.throws(() => validateGoogleIdTokenClaims({ ...base, iat: now }, 'jiny-nonce', now), /nonce/);
  assert.throws(() => validateGoogleIdTokenClaims(null, 'nonce-1', now), /payload is missing/);
});
