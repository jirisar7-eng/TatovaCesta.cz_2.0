import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Clock,
  Inbox,
  ListChecks,
  RefreshCw,
  Send,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import type { QADashboardState } from './useQADashboard';
import {
  SOFIE_SCENARIOS,
  aiAvailability,
  nextActionableStepIndex,
  planProgressLabel,
  resultMessage,
  stepStatusLabel,
  stepTypeLabel,
  summarizeLatestRun,
} from './qaSofieModel';

// Sofie a AI analýza — přepracováno 19. 12. 2026 podle výpisu Jiřího.
// Jedna stránka, jedno téma, shora dolů:
//   1. dvě cesty (Sofie osobně přes frontu / AI asistent portálu),
//   2. poslední běh auditu v kostce,
//   3. zadání pro Sofii a plán, který se sám nespouští,
//   4. výsledek a záznam provedení,
//   5. AI analýza posledního běhu (telemetrie jen po skutečném volání).
// Text min. 14 px, dotykové cíle min. 44 px, žádná angličtina v UI.

const card = 'bg-white p-5 sm:p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4';
const sectionTitle = 'text-base font-black text-slate-900';
const bodyText = 'text-sm text-slate-600 leading-relaxed';

export const QASofieTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    copilotMessage, setCopilotMessage, copilotLoading, copilotPlan,
    copilotExecuting, copilotStepLogs, copilotResults, handleAskCopilot,
    executeStepByIndex, latestRun, aiStats, runningAI, handleRunAIAnalysis,
    aiMessage, setAiMessage, handleTabChange,
  } = qa;

  const summary = summarizeLatestRun(latestRun);
  const ai = aiAvailability(latestRun, aiStats);
  const actionableIndex = nextActionableStepIndex(copilotPlan);
  const busy = copilotLoading || copilotExecuting;

  const verdictStyles: Record<string, string> = {
    ok: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border-amber-200',
    blocked: 'bg-rose-50 text-rose-800 border-rose-200',
    unknown: 'bg-slate-50 text-slate-700 border-slate-200',
  };

  return (
    <div className="space-y-6">
      {/* 1. Co tahle stránka umí a jaké jsou dvě cesty */}
      <section className={card} aria-labelledby="qa-sofie-nadpis">
        <div className="space-y-1">
          <h3 id="qa-sofie-nadpis" className="text-lg font-black text-slate-900">
            Sofie — QA asistentka
          </h3>
          <p className={bodyText}>
            Tady zadáte Sofii kontrolu kvality a uvidíte analýzu posledního běhu auditu.
            Nic se nespouští samo: nejdřív vznikne plán, kroky pak potvrzujete vy.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-1">
            <p className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Inbox className="w-4 h-4 text-indigo-600" /> Sofie osobně
            </p>
            <p className={bodyText}>
              Zadání jde do fronty Sofie. Odpověď obvykle během minut až desítek minut,
              ne okamžitě; když Sofie právě neběží, dotaz ve frontě počká.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-1">
            <p className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" /> AI asistent portálu
            </p>
            <p className={bodyText}>
              {ai.providerLabel
                ? `Okamžitou analýzu posledního běhu dělá schválený model ${ai.providerLabel}. Není to Sofie.`
                : 'Okamžitá analýza teď není dostupná: žádný schválený model není nastavený. Není to Sofie a nedostupnost se nepředstírá.'}
            </p>
          </div>
        </div>
      </section>

      {/* 2. Poslední běh v kostce */}
      <section className={card} aria-labelledby="qa-sofie-beh">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h4 id="qa-sofie-beh" className={sectionTitle}>Poslední běh auditu</h4>
            <p className={bodyText}>
              {summary.hasRun
                ? summary.runDate
                  ? new Date(summary.runDate).toLocaleString('cs-CZ')
                  : 'Datum běhu není uvedené.'
                : 'Zatím žádný běh neproběhl. Audit spustíte na stránce Přehled.'}
            </p>
          </div>
          {summary.hasRun && (
            <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-2xl border text-sm font-black ${verdictStyles[summary.verdictTone]}`}>
              {summary.verdictTone === 'ok' && <CheckCircle2 className="w-4 h-4" />}
              {summary.verdictTone === 'warning' && <AlertTriangle className="w-4 h-4" />}
              {summary.verdictTone === 'blocked' && <XCircle className="w-4 h-4" />}
              {summary.verdictLabel}
            </span>
          )}
        </div>

        {summary.hasRun ? (
          <>
            <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-center">
              {[
                ['Skóre celkem', summary.score != null ? `${summary.score} %` : 'neuvedeno'],
                ['Otestováno kontrol', summary.tested ?? 'neuvedeno'],
                ['Selhalo / částečně', summary.fail == null && summary.partial == null
                  ? 'neuvedeno'
                  : `${summary.fail ?? 0} / ${summary.partial ?? 0}`],
                ['Neotestováno prvků', summary.notTested ?? 'neuvedeno'],
                ['Nálezy', summary.findingsLabel ?? 'neuvedeno'],
              ].map(([label, value]) => (
                <div key={label as string} className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <dt className="text-sm font-bold text-slate-500">{label}</dt>
                  <dd className="text-base font-black text-slate-900 mt-1 break-words">{value}</dd>
                </div>
              ))}
            </dl>
            <p className={bodyText}>
              Skóre se počítá jen z otestovaných kontrol. Neotestované prvky nejsou
              v pořádku ani rozbité — prostě se ještě netestovaly.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleTabChange('findings')}
                className="px-4 min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold cursor-pointer"
              >
                Zobrazit nálezy
              </button>
              <button
                onClick={() => handleTabChange('dashboard')}
                className="px-4 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-sm font-bold cursor-pointer"
              >
                Přehled a spuštění auditu
              </button>
            </div>
          </>
        ) : (
          <button
            onClick={() => handleTabChange('dashboard')}
            className="px-4 min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-bold cursor-pointer"
          >
            Přejít na Přehled
          </button>
        )}
      </section>

      {/* 3. Zadání pro Sofii */}
      <section className={card} aria-labelledby="qa-sofie-zadani">
        <div className="space-y-1">
          <h4 id="qa-sofie-zadani" className={sectionTitle}>Zadání pro Sofii</h4>
          <p className={bodyText}>
            Napište, co má Sofie zkontrolovat. Vznikne plán kroků; žádný krok se
            neprovede, dokud ho sami nespustíte.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="qa-sofie-zprava" className="text-sm font-bold text-slate-800 block">
            Co má Sofie udělat?
          </label>
          <textarea
            id="qa-sofie-zprava"
            value={copilotMessage}
            onChange={(e) => setCopilotMessage(e.target.value)}
            placeholder="Např.: Zkontroluj nálezy P2 z posledního běhu a navrhni opravy."
            disabled={busy}
            rows={3}
            className="w-full p-3.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-indigo-600 focus:bg-white resize-y transition-all"
          />
          <button
            onClick={() => handleAskCopilot()}
            disabled={busy || !copilotMessage.trim()}
            className="w-full sm:w-auto px-5 min-h-[44px] bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-sm font-black flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
          >
            {copilotLoading
              ? <RefreshCw className="w-4 h-4 animate-spin" />
              : <Send className="w-4 h-4" />}
            {copilotLoading ? 'Vytvářím plán…' : 'Vytvořit plán'}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-bold text-slate-800">Nebo vyberte hotové zadání:</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SOFIE_SCENARIOS.map((scenario) => (
              <button
                key={scenario.label}
                disabled={busy}
                onClick={() => {
                  setCopilotMessage(scenario.query);
                  handleAskCopilot(scenario.query);
                }}
                className="text-left px-4 min-h-[44px] py-2 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-sm font-bold text-slate-800 flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{scenario.label}</span>
                <ChevronRight className="w-4 h-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Plán a výsledek */}
      {copilotPlan && (
        <section className={card} aria-labelledby="qa-sofie-plan">
          <div className="space-y-1">
            <h4 id="qa-sofie-plan" className={`${sectionTitle} flex items-center gap-2`}>
              <ListChecks className="w-5 h-5 text-indigo-600" /> {copilotPlan.title}
            </h4>
            <p className={bodyText}>{copilotPlan.explanation}</p>
            <p className="text-sm font-bold text-slate-700">{planProgressLabel(copilotPlan)}</p>
          </div>

          <ol className="space-y-3">
            {copilotPlan.steps.map((step: any, idx: number) => {
              const status = step.status || 'PENDING';
              const isNext = idx === actionableIndex && !busy;
              return (
                <li
                  key={step.id || idx}
                  className={`p-4 rounded-2xl border space-y-2 ${
                    status === 'COMPLETED' ? 'border-emerald-200 bg-emerald-50/50'
                    : status === 'FAILED' ? 'border-rose-200 bg-rose-50/50'
                    : status === 'EXECUTING' ? 'border-indigo-300 bg-indigo-50/50'
                    : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="shrink-0 mt-0.5" aria-hidden="true">
                      {status === 'COMPLETED' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                      {status === 'FAILED' && <XCircle className="w-5 h-5 text-rose-600" />}
                      {status === 'EXECUTING' && <RefreshCw className="w-5 h-5 text-indigo-600 animate-spin" />}
                      {status === 'PENDING' && <Clock className="w-5 h-5 text-slate-400" />}
                    </span>
                    <div className="flex-1 space-y-1">
                      <p className="text-sm font-black text-slate-900">
                        Krok {idx + 1}: {step.title}
                      </p>
                      <p className="text-sm text-slate-500">
                        {stepTypeLabel(step.type)} · {stepStatusLabel(status)}
                      </p>
                      <p className={bodyText}>{step.explanation}</p>
                    </div>
                  </div>

                  {isNext && step.requiresConfirmation && (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-2">
                      <p className="text-sm font-black text-amber-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4" /> Tenhle krok něco změní
                      </p>
                      <p className={bodyText}>
                        Provedením dojde k akci na serveru a zápisu do bezpečnostního
                        záznamu. Spusťte ho jen tehdy, když s ním souhlasíte.
                      </p>
                      <button
                        onClick={() => executeStepByIndex(copilotPlan, idx)}
                        className="px-4 min-h-[44px] bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-sm font-black cursor-pointer"
                      >
                        Potvrdit a provést krok {idx + 1}
                      </button>
                    </div>
                  )}
                  {isNext && !step.requiresConfirmation && (
                    <button
                      onClick={() => executeStepByIndex(copilotPlan, idx)}
                      className="px-4 min-h-[44px] bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-sm font-black cursor-pointer"
                    >
                      Provést krok {idx + 1}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {copilotResults && (
        <section
          className={`p-5 sm:p-6 rounded-3xl border shadow-xs space-y-2 ${
            copilotResults.failed
              ? 'bg-rose-50 border-rose-200'
              : 'bg-emerald-50 border-emerald-200'
          }`}
          aria-live="polite"
        >
          <h4 className={`${sectionTitle} flex items-center gap-2`}>
            {copilotResults.failed
              ? <XCircle className="w-5 h-5 text-rose-600" />
              : <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
            {copilotResults.queuedForSofie
              ? 'Předáno Sofii'
              : copilotResults.failed
                ? 'Krok se nepovedl'
                : 'Výsledek kroku'}
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed">{resultMessage(copilotResults)}</p>
          {copilotResults.queuedForSofie && (
            <p className={bodyText}>
              Stav: čeká ve frontě Sofie. Žádná odpověď se nepředstírá — Sofie
              odpoví osobně po vyzvednutí dotazu.
            </p>
          )}
          {Array.isArray(copilotResults.recommendedFixes) && copilotResults.recommendedFixes.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
              {copilotResults.recommendedFixes.map((fix: string, idx: number) => (
                <li key={idx}>{fix}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {copilotStepLogs.length > 0 && (
        <details className={card}>
          <summary className="text-sm font-black text-slate-900 cursor-pointer min-h-[44px] flex items-center">
            Záznam provedení ({copilotStepLogs.length})
          </summary>
          <ul className="space-y-2 pt-2">
            {copilotStepLogs.map((log, idx) => (
              <li key={idx} className="rounded-2xl bg-slate-50 border border-slate-100 p-3 space-y-1">
                <p className="text-sm font-bold text-slate-800">
                  {log.action || 'Záznam'}
                  {log.createdAt && (
                    <span className="font-normal text-slate-500">
                      {' '}· {new Date(log.createdAt).toLocaleString('cs-CZ')}
                    </span>
                  )}
                </p>
                <p className={bodyText}>{log.details}</p>
                {log.userEmail && (
                  <p className="text-sm text-slate-500">Provedl: {log.userEmail}</p>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* 5. AI analýza posledního běhu */}
      <section className={card} aria-labelledby="qa-sofie-ai">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-xl">
            <h4 id="qa-sofie-ai" className={`${sectionTitle} flex items-center gap-2`}>
              <Sparkles className="w-5 h-5 text-indigo-600" /> AI analýza posledního běhu
            </h4>
            <p className={bodyText}>
              {ai.providerLabel
                ? `Analýzu dělá AI asistent portálu (model ${ai.providerLabel}), ne Sofie. Složitější posouzení patří Sofii přes zadání výše.`
                : 'AI asistent portálu teď nemá žádný schválený model, takže okamžitá analýza není dostupná. Posouzení může udělat Sofie přes zadání výše.'}
            </p>
          </div>
          <button
            onClick={handleRunAIAnalysis}
            disabled={runningAI}
            className="px-4 min-h-[44px] bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-black flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${runningAI ? 'animate-spin' : ''}`} />
            {runningAI ? 'Běží AI analýza…' : 'Spustit AI analýzu'}
          </button>
        </div>

        {aiMessage && (
          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-sm font-bold flex items-center justify-between gap-3" aria-live="polite">
            <span>{aiMessage}</span>
            <button
              onClick={() => setAiMessage(null)}
              className="min-w-[44px] min-h-[44px] font-black cursor-pointer"
              aria-label="Zavřít zprávu"
            >
              ✕
            </button>
          </div>
        )}

        {ai.showTelemetry && (
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-center">
            {[
              ['AI volání', aiStats?.totalCalls ?? 'neuvedeno'],
              ['Z mezipaměti', aiStats?.cacheHits ?? 'neuvedeno'],
              ['Tokeny', aiStats?.tokenUsage?.total ?? 'neuvedeno'],
              ['Odhad ceny', aiStats?.estimatedCostUsd != null
                ? `$${Number(aiStats.estimatedCostUsd).toFixed(4)}`
                : 'neuvedeno'],
              ['Kvóta', aiStats?.isQuotaExceeded
                ? 'překročena'
                : aiStats?.quotaLimit != null
                  ? `v pořádku (limit ${aiStats.quotaLimit})`
                  : 'neuvedeno'],
            ].map(([label, value]) => (
              <div key={label as string} className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                <dt className="text-sm font-bold text-slate-500">{label}</dt>
                <dd className="text-base font-black text-slate-900 mt-1 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {ai.hasReport ? (
          <div className="space-y-2">
            {[
              ['Shrnutí', latestRun.aiReport.executiveSummary],
              ['Technický rozbor', latestRun.aiReport.technicalSummary],
              ['Analýza příčin', latestRun.aiReport.rootCauseAnalysis],
              ['Hodnocení rizik', latestRun.aiReport.riskAssessment],
              ['Připravenost k nasazení', latestRun.aiReport.productionReadinessAssessment],
            ].filter(([, v]) => v).map(([label, value], index) => (
              <details
                key={label as string}
                open={index === 0}
                className="bg-slate-50 rounded-2xl border border-slate-100 px-4"
              >
                <summary className="text-sm font-black text-slate-900 cursor-pointer min-h-[44px] flex items-center">
                  {label}
                </summary>
                <p className="text-sm text-slate-700 leading-relaxed pb-4">{value}</p>
              </details>
            ))}
            {Array.isArray(latestRun.aiReport.recommendedFixes) && latestRun.aiReport.recommendedFixes.length > 0 && (
              <details className="bg-slate-50 rounded-2xl border border-slate-100 px-4">
                <summary className="text-sm font-black text-slate-900 cursor-pointer min-h-[44px] flex items-center">
                  Doporučené opravy ({latestRun.aiReport.recommendedFixes.length})
                </summary>
                <ul className="list-disc pl-5 pb-4 space-y-1 text-sm text-slate-700">
                  {latestRun.aiReport.recommendedFixes.map((fix: string, i: number) => (
                    <li key={i}>{fix}</li>
                  ))}
                </ul>
              </details>
            )}
            {Array.isArray(latestRun.aiReport.suggestedTests) && latestRun.aiReport.suggestedTests.length > 0 && (
              <details className="bg-slate-50 rounded-2xl border border-slate-100 px-4">
                <summary className="text-sm font-black text-slate-900 cursor-pointer min-h-[44px] flex items-center">
                  Doporučené nové testy ({latestRun.aiReport.suggestedTests.length})
                </summary>
                <ul className="list-disc pl-5 pb-4 space-y-1 text-sm text-slate-700">
                  {latestRun.aiReport.suggestedTests.map((t: string, i: number) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </details>
            )}
            <p className={bodyText}>Konkrétní nálezy jsou na stránce Nálezy, tady se neopakují.</p>
          </div>
        ) : (
          <p className={bodyText}>
            Poslední běh zatím nemá AI report.
            {ai.providerLabel
              ? ' Vytvoříte ho tlačítkem Spustit AI analýzu.'
              : ' Bez schváleného modelu ho vytvořit nejde; použijte zadání pro Sofii výše.'}
          </p>
        )}
      </section>
    </div>
  );
};
