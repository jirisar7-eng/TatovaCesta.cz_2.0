import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// QA nálezy 19. 12. 2026: „GET /studies 404“ a „Playwright report
// chybí“. Příčiny: audit volal neexistující /api/studies (studie
// žijí na /api/cms/studies), E2E byl jen placeholder expect(true),
// report se nikdy nevyhodnocoval a v produkčním image chyběly
// testy, konfigurace i prohlížeč. Runtime na produkci NOT_VERIFIED.

const read = (p: string) => fs.readFileSync(p, 'utf8');

import { evaluateE2EReport } from '../src/services/qa/e2eReport';

function reportDir(stats: object | null): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-report-'));
  if (stats !== null) fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify({ stats }));
  return dir;
}

test('QA audit volá skutečnou cestu studií, ne /api/studies', () => {
  const engine = read('src/services/qa/qaAuditEngine.ts');
  assert.ok(engine.includes("path: '/cms/studies?status=PUBLISHED'"), 'audit testuje /api/cms/studies');
  assert.ok(!engine.includes("path: '/studies'"), 'neexistující /api/studies už se nevolá');
  const routes = read('src/routes/academyRoutes.ts');
  assert.ok(routes.includes("router.get('/api/cms/studies'"), 'cesta v routách skutečně existuje');
});

test('E2E report: chybějící je PARTIAL, čerstvý prošlý PASS, padající FAIL', () => {
  const now = new Date('2026-12-19T14:00:00Z');
  assert.equal(evaluateE2EReport(reportDir(null), now).status, 'partial');

  const pass = evaluateE2EReport(reportDir({
    expected: 6, unexpected: 0, flaky: 0, skipped: 0, startTime: '2026-12-19T13:55:00Z'
  }), now);
  assert.equal(pass.status, 'pass');
  assert.ok(pass.message.includes('6 testů prošlo'));

  const fail = evaluateE2EReport(reportDir({
    expected: 5, unexpected: 1, flaky: 0, skipped: 0, startTime: '2026-12-19T13:55:00Z'
  }), now);
  assert.equal(fail.status, 'fail');
});

test('E2E report: zastaralý ani prázdný není PASS', () => {
  const now = new Date('2026-12-19T14:00:00Z');
  const stale = evaluateE2EReport(reportDir({
    expected: 6, unexpected: 0, flaky: 0, skipped: 0, startTime: '2026-12-01T13:55:00Z'
  }), now);
  assert.equal(stale.status, 'partial');
  assert.ok(stale.message.includes('zastaralý'));

  const empty = evaluateE2EReport(reportDir({
    expected: 0, unexpected: 0, flaky: 0, skipped: 3, startTime: '2026-12-19T13:55:00Z'
  }), now);
  assert.equal(empty.status, 'partial');
});

test('E2E testy jsou skutečné a produkce je umí spustit', () => {
  assert.ok(!fs.existsSync('e2e/placeholder.spec.ts'), 'placeholder expect(true) je pryč');
  const spec = read('e2e/portal.spec.ts');
  for (const needle of ["page.goto('/')", "page.goto('/sofie')", "page.goto('/projekty')",
    "'/api/health'", "'/api/cms/studies?status=PUBLISHED'"]) {
    assert.ok(spec.includes(needle), `E2E pokrývá ${needle}`);
  }
  const config = read('playwright.config.ts');
  assert.ok(config.includes('playwright-report/results.json'), 'JSON report pro QA audit');
  assert.ok(config.includes('E2E_BASE_URL'), 'baseURL z prostředí');
  const dockerfile = read('Dockerfile');
  assert.ok(dockerfile.includes('chromium'), 'prohlížeč v produkčním image');
  assert.ok(dockerfile.includes('COPY --from=builder /app/e2e ./e2e'), 'testy v produkčním image');
  assert.ok(dockerfile.includes('playwright.config.ts'), 'konfigurace v produkčním image');
  const runner = read('src/services/testRunnerService.ts');
  assert.ok(runner.includes('E2E_BASE_URL'), 'spouštěč míří na běžící server');
  const engine = read('src/services/qa/qaAuditEngine.ts');
  assert.ok(engine.includes('evaluateE2EReport'), 'audit report skutečně vyhodnocuje');
});
