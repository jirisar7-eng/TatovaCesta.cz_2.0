// Jediný builder vstupu AI analýzy z posledního QA běhu (19. 12. 2026).
// Dřív existoval dvakrát (Copilot + routa run-ai-analysis) a chybějící
// metriky/skóre doplňoval vymyšlenými hodnotami (stránky 10, skóre 100…).
// Nově: co běh neuvádí, je null / UNKNOWN — žádná falešná čísla pro AI.
// Nedokončený běh nemá skóre, i kdyby starý záznam nesl výchozí 100.
// Dokončený je jen běh s explicitním statusem COMPLETED; chybějící,
// neznámý ani jinak zapsaný status znamená null, ne předpoklad úspěchu.

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

export function latestCompletedRun(runs: any[]): any | null {
  return runs.find((r) => r?.status === 'COMPLETED') ?? null;
}

export function buildQaRunAnalysisInput(latestRun: any) {
  const completed = latestRun?.status === 'COMPLETED';
  const run = completed ? latestRun : null;
  const counts = run?.stats?.counts || run?.counts || {};
  const scores = run?.stats?.scores || run?.scores || {};
  return {
    commitSha: run?.commitSha || 'UNKNOWN',
    branch: run?.branch || 'UNKNOWN',
    environment: run?.environment || 'UNKNOWN',
    metrics: {
      pages: num(run?.pagesScanned),
      routes: num(run?.routesScanned),
      components: num(run?.componentsScanned),
      buttons: num(run?.buttonsScanned),
      links: num(run?.linksScanned),
      forms: num(run?.formsScanned),
      apiEndpoints: num(run?.apiEndpointsScanned),
      prismaModels: num(run?.prismaModelsScanned),
      e2eTests: num(run?.e2eTestsScanned),
    },
    scores: {
      functional: num(scores.functional ?? run?.functionalScore),
      security: num(scores.security ?? run?.securityScore),
      api: num(scores.api ?? run?.apiScore),
      persistence: num(scores.persistence ?? run?.persistenceScore),
      e2e: num(scores.e2e ?? run?.e2eScore),
      overall: num(scores.overall ?? run?.overallScore),
    },
    counts: {
      pass: num(counts.pass ?? run?.passCount),
      fail: num(counts.fail ?? run?.failCount),
      partial: num(counts.partial),
      notTested: num(counts.notTested),
      p0: num(counts.p0 ?? run?.p0Count),
      p1: num(counts.p1 ?? run?.p1Count),
      p2: num(counts.p2 ?? run?.p2Count),
      p3: num(counts.p3 ?? run?.p3Count),
      discovered: num(counts.discovered),
      tested: num(counts.tested),
      verifiedSkipped: num(counts.verifiedSkipped),
    },
    findings: run?.findings || [],
  };
}
