import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { OrionTraceStore } = await import('../src/services/audit/orionTraceStore');
const user: any = { id: 'u1', email: 'a@example.cz', role: 'ADMIN' };

test('bez běhu žádný vymyšlený trace', () => {
  OrionTraceStore.reset();
  assert.equal(OrionTraceStore.getActiveOrLatestTrace(), null);
  assert.deepEqual(OrionTraceStore.getRecentTraces(), []);
});

test('startTrace nevymýšlí providera, telemetrii ani capability', () => {
  OrionTraceStore.reset();
  const t = OrionTraceStore.startTrace(user, 'REGISTRY');
  assert.equal(t.status, 'ACTIVE');
  assert.equal(t.provider.model, 'NOT_VERIFIED');
  assert.equal(t.telemetry.totalTokens, null);
  assert.deepEqual(t.effectiveCapabilities, []);
  assert.equal(t.sanitized, false);
  assert.equal(t.actor.email, '[REDACTED_EMAIL]');
});

test('nedokončené kroky nejsou po completeTrace COMPLETED', () => {
  OrionTraceStore.reset();
  OrionTraceStore.startTrace(user, 'REGISTRY');
  OrionTraceStore.updateStep('USER', 'COMPLETED', 3);
  const done = OrionTraceStore.completeTrace('hotovo')!;
  assert.equal(done.steps.find(s => s.id === 'USER')!.status, 'COMPLETED');
  assert.equal(done.steps.filter(s => s.status === 'BLOCKED').length, 9);
  assert.equal(OrionTraceStore.getRecentTraces().length, 1);
});

test('Google iat má časovou hranici jako Microsoft', () => {
  const src = fs.readFileSync('src/services/oauthService.ts', 'utf8');
  assert.match(src, /payload\.iat > nowSec \+ 60/);
  assert.match(src, /payload\.iat < nowSec - 24 \* 60 \* 60/);
  assert.match(src, /Number\.isFinite\(payload\.exp\)/);
});

test('žádná falešná baseline data v trace store ani aiStats', () => {
  const trace = fs.readFileSync('src/services/audit/orionTraceStore.ts', 'utf8');
  const stats = fs.readFileSync('src/services/qa/ai/aiStats.ts', 'utf8');
  for (const bad of ['trace-baseline', 'admin@dev3', 'buildDefaultTrace', 'promptTokens: 1250', 'promptTokens: 1420']) {
    assert.ok(!trace.includes(bad), bad);
  }
  assert.ok(!stats.includes('latencyMs: 150'));
});
