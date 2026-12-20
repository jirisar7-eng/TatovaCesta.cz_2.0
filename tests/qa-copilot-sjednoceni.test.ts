import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// Synthesis AI & QA Center (19. 12. 2026): krok AI_COUNCIL_ANALYSIS
// v produkci selhával jako nepodporovaný, ačkoli plán ho generoval
// a handler existoval — dispatcher ho jen nepouštěl dál. Typy kroků
// byly zkopírované v sedmi souborech a vstup AI analýzy doplňoval
// vymyšlené metriky/skóre. Runtime na produkci NOT_VERIFIED.

const read = (p: string) => fs.readFileSync(p, 'utf8');

import { COPILOT_STEP_TYPES, AI_ANALYSIS_STEP_TYPES, isAiAnalysisStep } from '../src/services/qa/copilotTypes';
import { buildQaRunAnalysisInput } from '../src/services/qa/qaRunContext';

test('AI kroky plánu jsou podporované dispatcherem', () => {
  for (const t of ['SOFIE_ANALYSIS', 'AI_COUNCIL_ANALYSIS', 'RISK_ANALYSIS', 'FIX_PROPOSAL', 'EXPLICIT_PROVIDERS']) {
    assert.equal(isAiAnalysisStep(t), true, t);
    assert.ok((COPILOT_STEP_TYPES as readonly string[]).includes(t), t);
  }
  assert.equal(isAiAnalysisStep('RUN_AUDIT'), false);
  assert.equal(isAiAnalysisStep('NECO_JINEHO'), false);
  const dispatcher = read('src/services/qa/adminCopilot/adminCopilotPart1.ts');
  assert.ok(dispatcher.includes('isAiAnalysisStep(stepType)'), 'dispatcher pouští AI kroky do handleru');
  const handler = read('src/services/qa/adminCopilot/copilotRunAudit.ts');
  assert.ok(handler.includes('isAiAnalysisStep(stepType)'), 'handler AI kroky vykonává');
});

test('každý typ kroku z plánu má větev v dispatcheru', () => {
  const plan = read('src/services/qa/adminCopilotPlan.ts');
  const used = new Set([...plan.matchAll(/type: '([A-Z_]+)'/g)].map(m => m[1]));
  for (const t of used) {
    assert.ok((COPILOT_STEP_TYPES as readonly string[]).includes(t), `plán používá známý typ ${t}`);
  }
  const dispatcher = read('src/services/qa/adminCopilot/adminCopilotPart1.ts');
  for (const t of COPILOT_STEP_TYPES) {
    const handled = dispatcher.includes(`'${t}'`) || (AI_ANALYSIS_STEP_TYPES as readonly string[]).includes(t);
    assert.ok(handled, `dispatcher umí ${t}`);
  }
});

test('definice typů kroků existuje jen jednou', () => {
  const files = [
    'src/services/qa/adminCopilotPlan.ts',
    'src/services/qa/adminCopilot/adminCopilotCore.ts',
    'src/services/qa/adminCopilot/adminCopilotPart1.ts',
    'src/services/qa/adminCopilot/copilotInfoQuery.ts',
    'src/services/qa/adminCopilot/copilotMutation.ts',
    'src/services/qa/adminCopilot/copilotVerify.ts',
    'src/services/qa/adminCopilot/copilotRunAudit.ts',
  ];
  for (const f of files) {
    assert.ok(!read(f).includes('export interface CopilotStep'), `${f} nemá vlastní kopii typu`);
    assert.ok(read(f).includes('copilotTypes'), `${f} používá společné typy`);
  }
});

test('vstup AI analýzy nevymýšlí metriky ani skóre', () => {
  const empty = buildQaRunAnalysisInput({ id: 'r1', findings: [] });
  assert.equal(empty.commitSha, 'UNKNOWN');
  assert.deepEqual(Object.values(empty.metrics), [null, null, null, null, null, null, null, null, null]);
  assert.deepEqual(Object.values(empty.scores), [null, null, null, null, null, null]);

  const real = buildQaRunAnalysisInput({
    status: 'COMPLETED',
    commitSha: 'abc123', branch: 'main', environment: 'production',
    pagesScanned: 42, buttonsScanned: 7, overallScore: 81,
    stats: { counts: { pass: 10, fail: 2, p1: 1 }, scores: { security: 90 } },
    findings: [{ id: 'f1' }],
  });
  assert.equal(real.metrics.pages, 42);
  assert.equal(real.metrics.buttons, 7);
  assert.equal(real.scores.overall, 81);
  assert.equal(real.scores.security, 90);
  assert.equal(real.counts.pass, 10);
  assert.equal(real.counts.p1, 1);

  // Oba konzumenti používají společný builder, žádná druhá kopie.
  assert.ok(read('src/services/qa/adminCopilot/copilotRunAudit.ts').includes('buildQaRunAnalysisInput'));
  assert.ok(read('src/routes/qaRoutes.ts').includes('buildQaRunAnalysisInput'));
  assert.ok(!read('src/routes/qaRoutes.ts').includes('pagesScanned || 10'));
});

test('hlavička QA neslibuje plnou automatizaci ani cesty v popiscích', () => {
  const header = read('src/components/admin/qa/QAHeader.tsx');
  assert.ok(!header.includes('Plně automatizovaný'));
  assert.ok(!header.includes('(/administrace/qa'));
  assert.ok(header.includes('pravdivě hlásí nedostupnost'));
});

test('Copilota nahrazuje Sofie přes frontu, žádné AI Council sliby', () => {
  const plan = read('src/services/qa/adminCopilotPlan.ts');
  assert.ok(plan.includes("type: 'SOFIE_ANALYSIS'"));
  assert.ok(!plan.includes('AI Council'));
  assert.ok(!plan.includes('Gemini a Grok'));
  const handler = read('src/services/qa/adminCopilot/copilotRunAudit.ts');
  assert.ok(handler.includes('enqueueQuestion'), 'analýza jde do fronty Sofie');
  assert.ok(handler.includes('queuedForSofie'));
  assert.ok(!handler.includes('synthesisMultiAIOrchestrator.analyze'), 'žádný cizí model za Sofii');
  const tab = read('src/components/admin/qa/QASofieTab.tsx');
  assert.ok(tab.includes('Sofie — QA asistentka'));
  assert.ok(!tab.includes('AI Council'));
  assert.ok(!tab.includes('Gemini Verdict'));
  assert.ok(!tab.includes('0.85'), 'žádná vymyšlená confidence');
});
