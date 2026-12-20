import React from 'react';
import { PlayCircle, Zap } from 'lucide-react';
import { getVerdictBadge } from './qaBadges';
import type { QADashboardState } from './useQADashboard';

// Přehled = jen poslední běh: verdikt, skóre, počty kontrol a spuštění auditu.
// Registr, telemetrie, historie i AI report mají vlastní stránky.
export const QADashboardTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const { latestRun, gitInfo, auditing, isIncrementalAudit, auditStep, pipelineSteps, handleRunQA, handleTabChange } = qa;
  const counts = latestRun?.counts ?? latestRun?.stats?.counts ?? null;
  const metrics = latestRun?.metrics ?? latestRun?.stats?.metrics ?? null;
  const tested = counts ? (counts.pass ?? 0) + (counts.fail ?? 0) + (counts.partial ?? 0) : null;
  const scores: Array<[string, number | undefined]> = [
    ['Funkční', latestRun?.scores?.functional ?? latestRun?.functionalScore],
    ['Bezpečnost', latestRun?.scores?.security ?? latestRun?.securityScore],
    ['API', latestRun?.scores?.api ?? latestRun?.apiScore],
    ['Persistence', latestRun?.scores?.persistence ?? latestRun?.persistenceScore],
    ['E2E', latestRun?.scores?.e2e ?? latestRun?.e2eScore],
    ['Celkem', latestRun?.scores?.overall ?? latestRun?.overallScore],
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Poslední dokončený běh auditu</span>
            <h2 className="text-xl font-black text-slate-900">
              {latestRun?.runDate ? new Date(latestRun.runDate).toLocaleString('cs-CZ') : 'Zatím žádný dokončený běh'}
            </h2>
            <p className="text-xs text-slate-500">
              Commit: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">{latestRun?.commitSha || gitInfo?.currentCommitSha || 'neuveden'}</code>
              {' '}| Prostředí: {latestRun?.environment || 'neuvedeno'}
            </p>
          </div>
          {latestRun && getVerdictBadge(latestRun.verdict)}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => handleRunQA(true)}
            disabled={auditing}
            className="px-5 py-3 min-h-[44px] bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Zap className="w-4 h-4" />
            {auditing && isIncrementalAudit ? 'Běží přírůstkový audit…' : 'Spustit přírůstkový audit'}
          </button>
          <button
            onClick={() => handleRunQA(false)}
            disabled={auditing}
            className="px-5 py-3 min-h-[44px] bg-purple-600 hover:bg-purple-500 text-white rounded-2xl text-xs font-black flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
            {auditing && !isIncrementalAudit ? 'Běží úplný audit…' : 'Spustit úplný audit'}
          </button>
        </div>

        {auditing && (
          <div className="space-y-2" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-bold text-purple-700">
              <span>Běží {isIncrementalAudit ? 'přírůstkový' : 'úplný'} audit…</span>
              <span>Krok {auditStep} z {pipelineSteps.length}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {pipelineSteps.map((step, idx) => (
                <div
                  key={step}
                  className={`p-2 rounded-xl border text-[10px] text-center font-bold ${
                    auditStep > idx + 1
                      ? 'bg-purple-50 border-purple-200 text-purple-800'
                      : auditStep === idx + 1
                        ? 'bg-purple-600 border-purple-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {latestRun ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {scores.map(([label, value]) => (
              <div key={label} className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Skóre: {label}</span>
                <div className="text-2xl font-black text-slate-900 mt-1">{value != null ? `${value}%` : '—'}</div>
                <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
                  <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: `${Math.min(100, Math.max(0, value ?? 0))}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            Skóre se počítá jen z otestovaných kontrol. Neotestované prvky registru skóre nesnižují —
            ukazují se v pokrytí a blokují verdikt PRODUCTION READY.
          </p>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 text-center">
              {[
                ['Otestováno kontrol', tested],
                ['PASS', counts?.pass],
                ['FAIL', counts?.fail],
                ['PARTIAL', counts?.partial],
                ['Neotestováno prvků', counts?.notTested],
                ['Pokrytí registru', metrics?.coveragePercent != null ? `${metrics.coveragePercent}%` : null],
                ['Nálezy P0/P1/P2/P3', counts ? `${counts.p0 ?? 0}/${counts.p1 ?? 0}/${counts.p2 ?? 0}/${counts.p3 ?? 0}` : null],
              ].map(([label, value]) => (
                <div key={label as string} className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">{label}</span>
                  <div className="text-lg font-black text-slate-900 mt-0.5">{value ?? '—'}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={() => handleTabChange('findings')} className="px-4 py-2 min-h-[44px] bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold cursor-pointer">Zobrazit nálezy</button>
              <button onClick={() => handleTabChange('registry')} className="px-4 py-2 min-h-[44px] bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold cursor-pointer">Zobrazit registr</button>
              <button onClick={() => handleTabChange('sofie')} className="px-4 py-2 min-h-[44px] bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold cursor-pointer">Analýza Sofie</button>
            </div>
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-500">Spusťte audit tlačítkem výše; výsledky se objeví tady.</p>
      )}
    </div>
  );
};
