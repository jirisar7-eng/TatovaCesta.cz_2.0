import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

// QA registr (19. 12. 2026): produkce ukazovala 1227 FAILED a skóre
// 1 %, ačkoli běh otestoval 16 souhrnných kontrol (14 PASS, 2 PARTIAL,
// 0 FAIL) a položky registru se jednotlivě vůbec netestovaly.
// Příčiny: konec běhu hromadně označoval všechny položky FAILED a
// skóre se dělilo všemi objevenými položkami místo otestovanými.
// Runtime na produkci NOT_VERIFIED.

const read = (p: string) => fs.readFileSync(p, 'utf8');

import { normalizeRegistryStatus } from '../src/services/qa/qaRegistryService';
import { calculateQAScoresAndMetrics } from '../src/services/qa/qaAuditEngine';

test('staré hromadné FAILED je ve skutečnosti NOT_TESTED', () => {
  // Záznam z hromadného označení: lastResultJson {verdict, failCount}.
  assert.equal(
    normalizeRegistryStatus('FAILED', JSON.stringify({ verdict: 'NOT PRODUCTION READY', failCount: 0 })),
    'NOT_TESTED'
  );
  assert.equal(normalizeRegistryStatus('FAILED', null), 'NOT_TESTED');
  assert.equal(normalizeRegistryStatus('FAILED', 'neplatny-json'), 'NOT_TESTED');
  // Skutečné selhání konkrétní položky zůstává FAILED.
  assert.equal(
    normalizeRegistryStatus('FAILED', JSON.stringify({ perItemFailure: true, error: 'boom' })),
    'FAILED'
  );
  for (const s of ['VERIFIED', 'CHANGED', 'INVALIDATED', 'NOT_TESTED', 'SKIPPED', 'DISCOVERED']) {
    assert.equal(normalizeRegistryStatus(s, null), s);
  }
});

test('konec běhu neoznačuje položky hromadně FAILED', () => {
  const engine = read('src/services/qa/qaAuditEngine.ts');
  assert.ok(!engine.includes('markItemFailed(itemToRun'), 'žádné hromadné FAILED');
  assert.ok(engine.includes('markItemNotTested(itemToRun.key'), 'neověřené položky jsou NOT_TESTED');
  const registry = read('src/services/qa/qaRegistryService.ts');
  assert.ok(registry.includes('perItemFailure: true'), 'FAILED jen se značkou skutečného selhání');
  assert.ok(registry.includes('normalizeRegistryStatus(item.status, item.lastResultJson)'),
    'přehled registru normalizuje staré záznamy');
});

test('skóre se počítá z otestovaných, pokrytí zvlášť', () => {
  // Produkční scénář 19. 12. 2026: 1281 objevených, 16 otestovaných.
  const r = calculateQAScoresAndMetrics({
    passCount: 14, failCount: 0, partialCount: 2, notTestedCount: 1265,
    verifiedSkippedCount: 0, p0Count: 0, p1Count: 0, p2Count: 2, p3Count: 15,
    totalDiscovered: 1281,
    findingsList: [],
    categoryCounts: {
      SECURITY: { pass: 2, fail: 0, partial: 0 },
      API: { pass: 4, fail: 0, partial: 1 },
      PERSISTENCE: { pass: 5, fail: 0, partial: 0 },
      E2E: { pass: 0, fail: 0, partial: 1 },
    },
  });
  // (14 + 0.5*2) / 16 = 93,75 -> 94, ne 1 %.
  assert.equal(r.scores.functional, 94);
  assert.equal(r.scores.security, 100);
  assert.equal(r.scores.api, 90);
  assert.equal(r.scores.persistence, 100);
  assert.equal(r.scores.e2e, 50);
  assert.ok(r.scores.overall > 80 && r.scores.overall < 100, `overall ${r.scores.overall}`);
  // Pokrytí dál pravdivě ukazuje, že otestovaná je jen malá část.
  assert.equal(r.metrics.testedCoveragePercent, 1);
  assert.equal(r.metrics.coveragePercent, 1);
});

test('bez otestovaných kontrol je skóre 0, ne vymyšlené', () => {
  const r = calculateQAScoresAndMetrics({
    passCount: 0, failCount: 0, partialCount: 0, notTestedCount: 100,
    verifiedSkippedCount: 0, p0Count: 0, p1Count: 0, p2Count: 0, p3Count: 0,
    totalDiscovered: 100, findingsList: [],
  });
  assert.equal(r.scores.overall, 0);
  assert.equal(r.scores.functional, 0);
});

test('plně prošlý běh má skóre 100, neúplné pokrytí nikdy 100', () => {
  const full = calculateQAScoresAndMetrics({
    passCount: 100, failCount: 0, partialCount: 0, notTestedCount: 0,
    verifiedSkippedCount: 0, p0Count: 0, p1Count: 0, p2Count: 0, p3Count: 0,
    totalDiscovered: 100, findingsList: [],
  });
  assert.equal(full.scores.overall, 100);

  const partialCoverage = calculateQAScoresAndMetrics({
    passCount: 16, failCount: 0, partialCount: 0, notTestedCount: 1265,
    verifiedSkippedCount: 0, p0Count: 0, p1Count: 0, p2Count: 0, p3Count: 0,
    totalDiscovered: 1281, findingsList: [],
  });
  assert.ok(partialCoverage.scores.overall < 100, 'neotestované blokují 100 %');
  assert.equal(partialCoverage.scores.functional, 99);
});

test('UI registru ukazuje NOT_TESTED a vysvětluje rozdíl od FAILED', () => {
  const tab = read('src/components/admin/qa/QARegistryTab.tsx');
  assert.ok(tab.includes("i.status === 'NOT_TESTED'"), 'karta NOT_TESTED');
  assert.ok(tab.includes('? NOT_TESTED'), 'štítek NOT_TESTED');
  assert.ok(tab.includes('FAILED jen skutečné selhání'), 'vysvětlení stavů');
  const dashboard = read('src/components/admin/qa/QADashboardTab.tsx');
  assert.ok(dashboard.includes('Skóre se počítá jen z otestovaných kontrol'));
});
