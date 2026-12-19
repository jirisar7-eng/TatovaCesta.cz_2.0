import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// QA sekce sjednocené 19. 12. 2026: šest záložek s duplicitami
// (telemetrie na Přehledu i AI analýze, raw report opakující skóre,
// AI Council důkazy v Nálezech i AI analýze, nálezy v Historii)
// -> pět stránek, každá jedno téma. Runtime NOT_VERIFIED.
const read = (p: string) => fs.readFileSync(p, 'utf8');
const qa = (f: string) => read(`src/components/admin/qa/${f}`);

test('pět stránek, AI analýza sloučená do Sofie, staré cesty aliasy', () => {
  const dash = qa('QADashboard.tsx');
  for (const tab of ['dashboard', 'findings', 'registry', 'runs', 'sofie']) {
    assert.ok(dash.includes(`activeTab === '${tab}'`), tab);
  }
  assert.ok(!fs.existsSync('src/components/admin/qa/QAAiTab.tsx'));
  assert.ok(!fs.existsSync('src/components/admin/qa/QACopilotTab.tsx'));
  const hook = qa('useQADashboard.ts');
  assert.ok(hook.includes("'/administrace/qa/sofie'"));
  assert.ok(hook.includes("p.includes('/qa/ai')"), 'alias /qa/ai');
  assert.ok(hook.includes("p.includes('/qa/copilot')"), 'alias /qa/copilot');
  const header = qa('QAHeader.tsx');
  assert.ok(header.includes('Sofie a AI analýza'));
  assert.ok(!header.includes('handleRunQA'), 'akce nejsou v hlavičce každé stránky');
  assert.ok(!header.includes('handleRunAIAnalysis'));
  assert.ok(!header.includes('handleDiscover'));
});

test('žádná duplicita: telemetrie, raw report a AI Council jen jednou/nikde', () => {
  const files = ['QAHeader.tsx', 'QADashboardTab.tsx', 'QAFindingsTab.tsx', 'QARegistryTab.tsx', 'QARunsTab.tsx', 'QASofieTab.tsx'];
  const all = files.map(qa).join('\n');
  assert.equal((all.match(/aiStats\?\./g) || []).length > 0, true);
  for (const f of files.filter((x) => x !== 'QASofieTab.tsx')) {
    assert.ok(!qa(f).includes('aiStats'), `${f} nemá telemetrii`);
  }
  assert.ok(!all.includes('SYNTHESIS QA FINAL REPORT'), 'raw report pryč');
  assert.ok(!all.includes('aiCouncil'), 'AI Council důkazy pryč');
  assert.ok(!all.includes('Grok'), 'žádný Grok');
  assert.ok(!all.includes('Verdikt Gemini'));
  assert.ok(!qa('QARunsTab.tsx').includes('r.findings.map'), 'historie neopakuje nálezy');
  assert.ok(!qa('QADashboardTab.tsx').includes('registryItems'), 'přehled neopakuje registr');
});

test('akce na své stránce a pravdivá prázdná data', () => {
  assert.ok(qa('QADashboardTab.tsx').includes('handleRunQA'));
  assert.ok(qa('QASofieTab.tsx').includes('handleRunAIAnalysis'));
  assert.ok(qa('QARegistryTab.tsx').includes('handleDiscover'));
  const overview = qa('QADashboardTab.tsx');
  assert.ok(!overview.includes('|| 100'), 'žádné vymyšlené skóre 100');
  assert.ok(overview.includes('stats?.counts'), 'počty i z uloženého běhu');
  assert.ok(qa('QASofieTab.tsx').includes('žádný schválený'), 'provider se nevymýšlí');
  assert.ok(!qa('QASofieTab.tsx').includes('gemini-1.5-flash'));
});
