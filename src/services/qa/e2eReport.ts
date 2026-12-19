import fs from 'fs';
import path from 'path';

// Vyhodnocení Playwright E2E reportu pro QA audit (19. 12. 2026).
// Dřív audit jen zjišťoval, jestli existuje adresář playwright-report,
// a vždy hlásil PARTIAL — i kdyby testy právě prošly. Nově čte
// strojový JSON report (playwright-report/results.json), který
// generuje playwright.config.ts, a pravdivě rozlišuje:
//   pass    – čerstvý report, aspoň 1 test, žádný neočekávaný pád
//   fail    – čerstvý report s padajícími testy
//   partial – report chybí, je zastaralý, nečitelný nebo bez testů
// Zastaralý report není důkaz o aktuální verzi, proto PARTIAL.

export const E2E_REPORT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface E2EReportEvaluation {
  status: 'pass' | 'fail' | 'partial';
  message: string;
  expected: number;
  unexpected: number;
  flaky: number;
  skipped: number;
  reportAgeMs: number | null;
}

interface PlaywrightJsonStats {
  expected?: number;
  unexpected?: number;
  flaky?: number;
  skipped?: number;
  startTime?: string;
}

export function evaluateE2EReport(reportDir: string, now: Date = new Date()): E2EReportEvaluation {
  const base = { expected: 0, unexpected: 0, flaky: 0, skipped: 0, reportAgeMs: null as number | null };
  const resultsPath = path.join(reportDir, 'results.json');

  if (!fs.existsSync(resultsPath)) {
    return {
      ...base,
      status: 'partial',
      message: 'E2E Audit: Playwright report chybí — E2E testy nebyly spuštěny (NOT_TESTED/PARTIAL, ne PASS). Spusťte je v administraci (E2E testy) a audit zopakujte.'
    };
  }

  let stats: PlaywrightJsonStats;
  let mtimeMs: number;
  try {
    mtimeMs = fs.statSync(resultsPath).mtimeMs;
    const parsed = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
    stats = parsed?.stats ?? {};
  } catch (err: any) {
    return {
      ...base,
      status: 'partial',
      message: `E2E Audit: Playwright report je nečitelný (${err.message}) — výsledky nelze vyhodnotit (PARTIAL).`
    };
  }

  const expected = Number(stats.expected ?? 0);
  const unexpected = Number(stats.unexpected ?? 0);
  const flaky = Number(stats.flaky ?? 0);
  const skipped = Number(stats.skipped ?? 0);
  const startedMs = stats.startTime ? Date.parse(stats.startTime) : NaN;
  const reportMs = Number.isFinite(startedMs) ? startedMs : mtimeMs;
  const reportAgeMs = Math.max(0, now.getTime() - reportMs);
  const counts = { expected, unexpected, flaky, skipped, reportAgeMs };
  const when = new Date(reportMs).toISOString();

  if (reportAgeMs > E2E_REPORT_MAX_AGE_MS) {
    return {
      ...counts,
      status: 'partial',
      message: `E2E Audit: Playwright report je zastaralý (${when}, starší než 7 dní) — o aktuální verzi nic nedokazuje (PARTIAL). Spusťte E2E testy znovu.`
    };
  }

  if (expected + unexpected + flaky === 0) {
    return {
      ...counts,
      status: 'partial',
      message: `E2E Audit: Playwright report (${when}) neobsahuje žádný provedený test (PARTIAL, ne PASS).`
    };
  }

  if (unexpected > 0) {
    return {
      ...counts,
      status: 'fail',
      message: `E2E Audit FAIL: Playwright ${when} — ${unexpected} testů selhalo, ${expected} prošlo, ${flaky} nestabilních, ${skipped} přeskočených.`
    };
  }

  return {
    ...counts,
    status: 'pass',
    message: `E2E Audit PASS: Playwright ${when} — ${expected} testů prošlo, 0 selhalo, ${flaky} nestabilních, ${skipped} přeskočených.`
  };
}
