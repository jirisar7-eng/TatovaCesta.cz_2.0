// Model stránky „Sofie a AI analýza“ (přepracováno 19. 12. 2026).
// Čisté funkce bez Reactu: shrnutí posledního běhu, pravdivá dostupnost
// AI asistenta portálu a české popisky. Stránka z nich jen kreslí;
// nic se tu nevymýšlí — chybějící údaj je „neuvedeno“, ne nula.

export interface QaRunSummary {
  hasRun: boolean;
  verdictLabel: string;
  verdictTone: 'ok' | 'warning' | 'blocked' | 'unknown';
  runDate: string | null;
  score: number | null;
  tested: number | null;
  pass: number | null;
  fail: number | null;
  partial: number | null;
  notTested: number | null;
  findingsLabel: string | null;
  findingsTotal: number | null;
}

const num = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

export function summarizeLatestRun(latestRun: any): QaRunSummary {
  if (!latestRun) {
    return {
      hasRun: false, verdictLabel: 'Zatím žádný běh auditu', verdictTone: 'unknown',
      runDate: null, score: null, tested: null, pass: null, fail: null,
      partial: null, notTested: null, findingsLabel: null, findingsTotal: null,
    };
  }
  const counts = latestRun.counts ?? latestRun.stats?.counts ?? null;
  const pass = num(counts?.pass);
  const fail = num(counts?.fail);
  const partial = num(counts?.partial);
  const tested = pass === null && fail === null && partial === null
    ? null
    : (pass ?? 0) + (fail ?? 0) + (partial ?? 0);
  const severities = [num(counts?.p0), num(counts?.p1), num(counts?.p2), num(counts?.p3)];
  const findingsTotal = severities.every((v) => v === null)
    ? null
    : severities.reduce((sum: number, v) => sum + (v ?? 0), 0);
  const completed = !latestRun.status || latestRun.status === 'COMPLETED';
  const verdict = completed && typeof latestRun.verdict === 'string' ? latestRun.verdict : '';
  const verdictTone = verdict === 'PRODUCTION READY'
    ? 'ok'
    : verdict === 'PRODUCTION READY WITH WARNINGS'
      ? 'warning'
      : verdict === 'NOT PRODUCTION READY'
        ? 'blocked'
        : 'unknown';
  const verdictLabel = verdictTone === 'ok'
    ? 'Připraveno k nasazení'
    : verdictTone === 'warning'
      ? 'Připraveno k nasazení s výhradami'
      : verdictTone === 'blocked'
        ? 'Není připraveno k nasazení'
        : 'Verdikt běhu není uveden';
  return {
    hasRun: true,
    verdictLabel,
    verdictTone,
    runDate: latestRun.runDate || latestRun.createdAt || null,
    score: completed ? num(latestRun.scores?.overall ?? latestRun.overallScore) : null,
    tested,
    pass,
    fail,
    partial,
    notTested: num(counts?.notTested),
    findingsLabel: findingsTotal === null
      ? null
      : `P0: ${severities[0] ?? 0} · P1: ${severities[1] ?? 0} · P2: ${severities[2] ?? 0} · P3: ${severities[3] ?? 0}`,
    findingsTotal,
  };
}

export interface AiAvailability {
  /** Název skutečně použitého modelu, nebo null, když žádný schválený není. */
  providerLabel: string | null;
  /** Telemetrie má smysl jen po skutečném AI volání; samé nuly se neukazují. */
  showTelemetry: boolean;
  hasReport: boolean;
}

export function aiAvailability(latestRun: any, aiStats: any): AiAvailability {
  const raw = latestRun?.aiReport?.providerUsed;
  const providerLabel = typeof raw === 'string' && raw.trim() && raw.trim().toLowerCase() !== 'none'
    ? raw.trim()
    : null;
  const totalCalls = num(aiStats?.totalCalls) ?? 0;
  return {
    providerLabel,
    showTelemetry: totalCalls > 0,
    hasReport: Boolean(latestRun?.aiReport),
  };
}

/** Konkrétní zadání místo vágních „Analyzuj tento problém.“ */
export const SOFIE_SCENARIOS: Array<{ label: string; query: string }> = [
  {
    label: 'Analyzuj poslední běh',
    query: 'Analyzuj poslední QA běh: příčiny nálezů, největší riziko a konkrétní opravy. Rozliš ověřené od neověřeného.',
  },
  {
    label: 'Největší riziko',
    query: 'Najdi největší riziko z nálezů posledního QA běhu a vysvětli, co by se stalo, kdyby se neřešilo.',
  },
  {
    label: 'Navrhni opravy',
    query: 'Navrhni konkrétní opravy k nálezům posledního QA běhu, seřazené podle závažnosti, včetně testů.',
  },
  {
    label: 'Ověř opravu novým auditem',
    query: 'Ověř, zda je oprava skutečně funkční: spusť nový QA audit a výsledky pak analyzuj.',
  },
];

const STEP_TYPE_LABELS: Record<string, string> = {
  SOFIE_ANALYSIS: 'Analýza Sofie přes frontu',
  AI_COUNCIL_ANALYSIS: 'Analýza Sofie přes frontu',
  RISK_ANALYSIS: 'Analýza Sofie přes frontu',
  FIX_PROPOSAL: 'Analýza Sofie přes frontu',
  EXPLICIT_PROVIDERS: 'Analýza Sofie přes frontu',
  RUN_AUDIT: 'Spuštění QA auditu',
  INFO_QUERY: 'Načtení informací ze systému',
  MUTATION_ACTION: 'Změna v systému',
  VERIFY_ACTION: 'Ověření zápisu',
  CRITICAL_REJECT: 'Bezpečnostní zamítnutí',
};

export const stepTypeLabel = (type: string): string =>
  STEP_TYPE_LABELS[type] || 'Krok plánu';

const STEP_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Čeká',
  EXECUTING: 'Probíhá…',
  COMPLETED: 'Hotovo',
  FAILED: 'Selhalo',
};

export const stepStatusLabel = (status: string): string =>
  STEP_STATUS_LABELS[status] || 'Čeká';

/** Index prvního kroku, který jde právě teď provést (kroky jdou po pořadě). */
export function nextActionableStepIndex(plan: any): number {
  if (!plan || !Array.isArray(plan.steps)) return -1;
  if (plan.steps.some((s: any) => s.status === 'EXECUTING' || s.status === 'FAILED')) return -1;
  return plan.steps.findIndex((s: any) => s.status === 'PENDING' || !s.status);
}

export function planProgressLabel(plan: any): string {
  if (!plan || !Array.isArray(plan.steps) || plan.steps.length === 0) return '';
  const done = plan.steps.filter((s: any) => s.status === 'COMPLETED').length;
  return `Hotovo ${done} z ${plan.steps.length} kroků`;
}

/** Text výsledku kroku; fronta Sofie i deterministické kroky stejně. */
export function resultMessage(result: any): string {
  if (!result) return '';
  return (
    result.message ||
    result.executiveSummary ||
    result.summary ||
    result.title ||
    'Krok doběhl bez textového výstupu.'
  );
}
