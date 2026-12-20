// Jediný builder vstupu AI analýzy z posledního QA běhu (19. 12. 2026).
// Dřív existoval dvakrát (Copilot + routa run-ai-analysis) a chybějící
// metriky/skóre doplňoval vymyšlenými hodnotami (stránky 10, skóre 100…).
// Nově: co běh neuvádí, je null / UNKNOWN — žádná falešná čísla pro AI.
// Nedokončený běh nemá skóre, i kdyby starý záznam nesl výchozí 100.

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

export function latestCompletedRun(runs: any[]): any | null {
  return runs.find((r) => r?.status === 'COMPLETED') ?? null;
}

export function buildQaRunAnalysisInput(latestRun: any) {
  const counts = latestRun?.stats?.counts || latestRun?.counts || {};
  const completed = !latestRun?.status || latestRun.status === 'COMPLETED';
  const scores = completed ? (latestRun?.stats?.scores || latestRun?.scores || {}) : {};
  return {
    commitSha: latestRun?.commitSha || 'UNKNOWN',
    branch: latestRun?.branch || 'UNKNOWN',
    environment: latestRun?.environment || 'UNKNOWN',
    metrics: {
      pages: num(latestRun?.pagesScanned),
      routes: num(latestRun?.routesScanned),
      components: num(latestRun?.componentsScanned),
      buttons: num(latestRun?.buttonsScanned),
      links: num(latestRun?.linksScanned),
      forms: num(latestRun?.formsScanned),
      apiEndpoints: num(latestRun?.apiEndpointsScanned),
      prismaModels: num(latestRun?.prismaModelsScanned),
      e2eTests: num(latestRun?.e2eTestsScanned),
    },
    scores: {
      functional: num(scores.functional ?? (completed ? latestRun?.functionalScore : null)),
      security: num(scores.security ?? (completed ? latestRun?.securityScore : null)),
      api: num(scores.api ?? (completed ? latestRun?.apiScore : null)),
      persistence: num(scores.persistence ?? (completed ? latestRun?.persistenceScore : null)),
      e2e: num(scores.e2e ?? (completed ? latestRun?.e2eScore : null)),
      overall: num(scores.overall ?? (completed ? latestRun?.overallScore : null)),
    },
    counts: {
      pass: num(counts.pass ?? latestRun?.passCount),
      fail: num(counts.fail ?? latestRun?.failCount),
      partial: num(counts.partial),
      notTested: num(counts.notTested),
      p0: num(counts.p0 ?? latestRun?.p0Count),
      p1: num(counts.p1 ?? latestRun?.p1Count),
      p2: num(counts.p2 ?? latestRun?.p2Count),
      p3: num(counts.p3 ?? latestRun?.p3Count),
      discovered: counts.discovered,
      tested: counts.tested,
      verifiedSkipped: counts.verifiedSkipped,
    },
    findings: latestRun?.findings || [],
  };
}
