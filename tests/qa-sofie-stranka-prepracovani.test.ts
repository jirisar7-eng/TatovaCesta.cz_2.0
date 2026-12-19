import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// Stránka „Sofie a AI analýza“ kompletně přepracovaná 19. 12. 2026
// podle výpisu Jiřího: tmavý hero, anglické štítky, drobný text,
// vágní scénáře, prázdná telemetrie samých nul a výsledek předání
// do fronty Sofie, který se zahazoval. Runtime NOT_VERIFIED.

const read = (p: string) => fs.readFileSync(p, 'utf8');
const tab = read('src/components/admin/qa/QASofieTab.tsx');
const hook = read('src/components/admin/qa/useQADashboard.ts');

import {
  SOFIE_SCENARIOS,
  aiAvailability,
  nextActionableStepIndex,
  planProgressLabel,
  resultMessage,
  stepStatusLabel,
  stepTypeLabel,
  summarizeLatestRun,
} from '../src/components/admin/qa/qaSofieModel';

test('shrnutí běhu: verdikt česky, počty z běhu, nic vymyšleného', () => {
  const s = summarizeLatestRun({
    verdict: 'NOT PRODUCTION READY',
    runDate: '2026-12-19T13:14:14.000Z',
    overallScore: 90,
    stats: { counts: { pass: 14, fail: 0, partial: 2, notTested: 1267, p0: 0, p1: 0, p2: 2, p3: 15 } },
  });
  assert.equal(s.hasRun, true);
  assert.equal(s.verdictLabel, 'Není připraveno k nasazení');
  assert.equal(s.verdictTone, 'blocked');
  assert.equal(s.score, 90);
  assert.equal(s.tested, 16);
  assert.equal(s.notTested, 1267);
  assert.equal(s.findingsLabel, 'P0: 0 · P1: 0 · P2: 2 · P3: 15');
  assert.equal(s.findingsTotal, 17);

  const empty = summarizeLatestRun(null);
  assert.equal(empty.hasRun, false);
  assert.equal(empty.score, null);

  // Běh bez verdiktu a počtů se nevydává za NOT PRODUCTION READY ani za nuly.
  const bare = summarizeLatestRun({ id: 'r1' });
  assert.equal(bare.verdictTone, 'unknown');
  assert.equal(bare.tested, null);
  assert.equal(bare.findingsLabel, null);
});

test('AI dostupnost: none není model a telemetrie samých nul se neukazuje', () => {
  const none = aiAvailability(
    { aiReport: { providerUsed: 'none', executiveSummary: 'x' } },
    { totalCalls: 0, cacheHits: 0, tokenUsage: { total: 0 }, estimatedCostUsd: 0, quotaLimit: 100 },
  );
  assert.equal(none.providerLabel, null);
  assert.equal(none.showTelemetry, false);
  assert.equal(none.hasReport, true);

  const real = aiAvailability(
    { aiReport: { providerUsed: 'gemini-x' } },
    { totalCalls: 3 },
  );
  assert.equal(real.providerLabel, 'gemini-x');
  assert.equal(real.showTelemetry, true);

  assert.equal(aiAvailability(null, null).hasReport, false);
});

test('scénáře jsou konkrétní zadání, popisky česky', () => {
  assert.equal(SOFIE_SCENARIOS.length, 4);
  for (const scenario of SOFIE_SCENARIOS) {
    assert.ok(scenario.query.length > 40, scenario.label);
    assert.ok(!scenario.query.includes('tento problém'), scenario.label);
  }
  assert.equal(stepTypeLabel('SOFIE_ANALYSIS'), 'Analýza Sofie přes frontu');
  assert.equal(stepTypeLabel('RUN_AUDIT'), 'Spuštění QA auditu');
  assert.equal(stepStatusLabel('PENDING'), 'Čeká');
  assert.equal(stepStatusLabel('COMPLETED'), 'Hotovo');
});

test('kroky plánu jdou po pořadě, žádný se sám nespouští', () => {
  const plan = { steps: [{ status: 'COMPLETED' }, { status: 'PENDING' }, { status: 'PENDING' }] };
  assert.equal(nextActionableStepIndex(plan), 1);
  assert.equal(planProgressLabel(plan), 'Hotovo 1 z 3 kroků');
  assert.equal(nextActionableStepIndex({ steps: [{ status: 'EXECUTING' }, { status: 'PENDING' }] }), -1);
  assert.equal(nextActionableStepIndex({ steps: [{ status: 'FAILED' }, { status: 'PENDING' }] }), -1);
  assert.equal(nextActionableStepIndex(null), -1);

  // Hook plán ani další krok automaticky nespouští.
  assert.ok(!hook.includes('executeStepByIndex(json.plan, 0)'), 'první krok se nespouští sám');
  assert.ok(!hook.includes('await executeStepByIndex(nextPlan'), 'další krok se nespouští sám');
});

test('výsledek kroku se vždy ukáže, včetně předání do fronty Sofie', () => {
  assert.ok(hook.includes('setCopilotResults(json.result)'), 'výsledek se ukládá vždy');
  assert.ok(!hook.includes('aiVerdict'), 'žádná podmínka na cizí verdikt');
  assert.equal(resultMessage({ queuedForSofie: true, message: 'Ve frontě.' }), 'Ve frontě.');
  assert.equal(resultMessage({}), 'Krok doběhl bez textového výstupu.');
  assert.ok(tab.includes('Předáno Sofii'));
  assert.ok(tab.includes('Krok se nepovedl'));
});

test('zadání administrátora skutečně dorazí Sofii do fronty', () => {
  const plan = read('src/services/qa/adminCopilotPlan.ts');
  const sofieSteps = (plan.match(/type: 'SOFIE_ANALYSIS'/g) || []).length;
  const prompts = (plan.match(/prompt: message/g) || []).length;
  assert.ok(sofieSteps >= 5, `kroků Sofie ${sofieSteps}`);
  assert.ok(prompts >= sofieSteps, 'každý krok Sofie nese zadání');
  const handler = read('src/services/qa/adminCopilot/copilotRunAudit.ts');
  assert.ok(handler.includes('Zadání administrátora:'), 'dotaz ve frontě obsahuje zadání');
  assert.ok(handler.includes("'/administrace/qa/sofie'"), 'fronta odkazuje na stránku Sofie');
});

test('stránka: česky, čitelně, jedno téma shora dolů', () => {
  assert.ok(tab.includes('Sofie — QA asistentka'));
  assert.ok(!tab.includes('Authorized Admin RBAC'));
  assert.ok(!tab.includes('Live Audit Logs'));
  assert.ok(!tab.includes('VYTVOŘIT BEZPEČNÝ PLÁN'));
  assert.ok(!tab.includes('Čekám na zadání požadavku'));
  assert.ok(!tab.includes('text-xs'), 'žádný drobný text');
  assert.ok(!/text-\[\d+px\]/.test(tab), 'žádné mikropísmo');
  assert.ok(tab.includes('min-h-[44px]'), 'dotykové cíle min. 44 px');
  assert.ok(tab.includes('žádný schválený'), 'nedostupnost modelu se říká pravdivě');

  // Pořadí sekcí: cesty -> běh -> zadání -> plán -> AI analýza.
  const order = [
    'qa-sofie-nadpis',
    'qa-sofie-beh',
    'qa-sofie-zadani',
    'qa-sofie-plan',
    'qa-sofie-ai',
  ].map((marker) => tab.indexOf(marker));
  assert.ok(order.every((i) => i >= 0), 'všechny sekce existují');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'sekce jdou po pořadě');
});
