import React from 'react';
import {
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  Send,
  Terminal,
  CheckSquare,
  HelpCircle,
} from 'lucide-react';
import type { QADashboardState } from './useQADashboard';

export const QASofieTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    copilotMessage, setCopilotMessage, copilotLoading, copilotPlan,
    copilotExecuting, copilotStepLogs, copilotResults, handleAskCopilot,
    executeStepByIndex, latestRun, aiStats, runningAI, handleRunAIAnalysis, aiMessage, setAiMessage,
  } = qa;
  return (
    <>
    <div className="space-y-6">
      {/* Hero Header Card */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-400/20 flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Sofie — QA asistentka</h3>
              <p className="text-xs text-slate-300">
                Sofie nahrazuje dřívějšího Copilota: deterministické kroky běží hned, analýzu dělá Sofie osobně přes svou frontu — odpověď obvykle během minut až desítek minut, ne okamžitě.
              </p>
            </div>
          </div>
          <div className="text-[10px] uppercase font-bold tracking-widest bg-indigo-500/20 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-indigo-200">
            Authorized Admin RBAC Active
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Console: User request and plan execution */}
        <div className="lg:col-span-5 space-y-6">
          {/* Interactive Query Box */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Terminal className="w-4 h-4 text-purple-600" />
              Zadání pro Sofii
            </h4>

            <div className="space-y-2">
              <textarea
                value={copilotMessage}
                onChange={(e) => setCopilotMessage(e.target.value)}
                placeholder="Např.: Ověř, zda je oprava skutečně funkční..."
                disabled={copilotLoading || copilotExecuting}
                className="w-full h-24 p-3.5 text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-hidden focus:ring-2 focus:ring-purple-600 focus:bg-white resize-none transition-all"
              />

              <button
                onClick={() => handleAskCopilot()}
                disabled={copilotLoading || copilotExecuting || !copilotMessage.trim()}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-black transition-all flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
              >
                {copilotLoading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                VYTVOŘIT BEZPEČNÝ PLÁN
              </button>
            </div>

            {/* Preset Scenarios */}
            <div className="space-y-2 pt-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Rychlé scénáře:</span>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { query: 'Analyzuj tento problém.', icon: '🔍' },
                  { query: 'Proč tento test selhal?', icon: '❓' },
                  { query: 'Ať to zkontroluje Sofie.', icon: '🤖' },
                  { query: 'Najdi největší riziko.', icon: '⚠️' },
                  { query: 'Navrhni opravu.', icon: '🔧' },
                  { query: 'Ověř, zda je oprava skutečně funkční.', icon: '🛡️' }
                ].map((scenario, idx) => (
                  <button
                    key={idx}
                    disabled={copilotLoading || copilotExecuting}
                    onClick={() => {
                      setCopilotMessage(scenario.query);
                      handleAskCopilot(scenario.query);
                    }}
                    className="text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-100 text-xs font-medium text-slate-700 hover:text-slate-900 flex items-center gap-2.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span className="text-sm">{scenario.icon}</span>
                    <span>{scenario.query}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Safe Plan Stepper */}
          {copilotPlan && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest">{copilotPlan.queryType}</span>
                <h4 className="text-sm font-black text-slate-900 mt-1">{copilotPlan.title}</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{copilotPlan.explanation}</p>
              </div>

              <div className="space-y-4">
                {copilotPlan.steps.map((step: any, idx: number) => {
                  const isPending = step.status === 'PENDING';
                  const isExecuting = step.status === 'EXECUTING';
                  const isCompleted = step.status === 'COMPLETED';
                  const isFailed = step.status === 'FAILED';

                  return (
                    <div key={step.id} className={`p-4 rounded-2xl border transition-all ${
                      isExecuting ? 'border-purple-300 bg-purple-50/20' : 
                      isCompleted ? 'border-emerald-200 bg-emerald-50/10' :
                      isFailed ? 'border-rose-200 bg-rose-50/10' : 'border-slate-100 bg-slate-50/30'
                    }`}>
                      <div className="flex items-start gap-3">
                        <div className="shrink-0 mt-0.5">
                          {isPending && <Clock className="w-5 h-5 text-slate-400" />}
                          {isExecuting && <RefreshCw className="w-5 h-5 text-purple-600 animate-spin" />}
                          {isCompleted && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                          {isFailed && <XCircle className="w-5 h-5 text-rose-600" />}
                        </div>
                        <div className="space-y-1 flex-1">
                          <span className="text-[10px] font-bold text-slate-400">KROK {idx + 1} • {step.type}</span>
                          <h5 className="text-xs font-black text-slate-800">{step.title}</h5>
                          <p className="text-[11px] text-slate-500 leading-relaxed">{step.explanation}</p>

                          {/* Confirmation Banner for Critical Steps */}
                          {isPending && step.requiresConfirmation && !copilotExecuting && (
                            <div className="mt-3 p-3 rounded-xl bg-amber-550/10 border border-amber-500/20 space-y-2">
                              <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block">
                                ⚠️ Vyžaduje explicitní potvrzení administrátora
                              </span>
                              <p className="text-[10px] text-slate-600 leading-relaxed">
                                Spuštěním tohoto kroku dojde k provedení administrativní akce na serveru a zapsání do bezpečnostního auditu.
                              </p>
                              <button
                                onClick={() => executeStepByIndex(copilotPlan, idx)}
                                className="px-3.5 py-1.5 bg-gradient-to-r from-amber-600 to-orange-600 text-white rounded-lg text-[10px] font-black hover:from-amber-500 hover:to-orange-500 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <CheckSquare className="w-3 h-3" />
                                POTVRDIT A SPUSTIT KROK
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Console: Detailed Results */}
        <div className="lg:col-span-7 space-y-6">
          {/* If no plan has run yet */}
          {!copilotPlan && !copilotResults && (
            <div className="bg-slate-50 p-12 rounded-3xl border border-slate-200 text-center space-y-3">
              <HelpCircle className="w-12 h-12 text-slate-400 mx-auto" />
              <h4 className="text-sm font-black text-slate-800">Čekám na zadání požadavku</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Vyberte jeden z rychlých scénářů výše nebo napište vlastní příkaz. Sofie vytvoří bezpečný prováděcí plán k posouzení.
              </p>
            </div>
          )}

          {/* Execution Audit Log Tracker */}
          {copilotStepLogs.length > 0 && (
            <div className="bg-slate-900 text-slate-100 p-6 rounded-3xl border border-slate-800 shadow-xl space-y-3 font-mono text-[10px]">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <span className="text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                  Live Audit Logs (Záznamy Bezpečnosti)
                </span>
                <span className="text-indigo-400 text-[9px] font-bold">RBAC AUDITED</span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {copilotStepLogs.map((log, idx) => (
                  <div key={idx} className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-indigo-300 font-bold">{log.action || 'LOG'}</span>
                      <span className="text-slate-500 text-[9px]">{log.createdAt ? new Date(log.createdAt).toLocaleString() : ''}</span>
                    </div>
                    <p className="text-slate-300">{log.details}</p>
                    {log.userEmail && (
                      <div className="text-emerald-400 text-[8px] font-black">Authorized by: {log.userEmail}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Výsledek kroku: fronta Sofie nebo deterministický výstup */}
          {copilotResults && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {copilotResults.queuedForSofie ? 'Předáno Sofii' : 'Výsledek kroku'}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {copilotResults.message || copilotResults.executiveSummary || copilotResults.title || 'Krok doběhl bez textového výstupu.'}
              </p>
              {copilotResults.queuedForSofie && (
                <p className="text-[11px] text-slate-500">
                  Stav: čeká ve frontě Sofie. Žádná odpověď se nepředstírá — Sofie odpoví osobně po vyzvednutí dotazu.
                </p>
              )}
              {Array.isArray(copilotResults.recommendedFixes) && copilotResults.recommendedFixes.length > 0 && (
                <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                  {copilotResults.recommendedFixes.map((fix: string, idx: number) => (
                    <li key={idx}>{fix}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* AI analýza posledního běhu — dřív samostatná záložka, teď součást Sofie.
          Telemetrie i report jen tady, žádné verdikty cizích modelů. */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900">AI analýza posledního běhu</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Okamžitou analýzu dělá AI asistent portálu (Gemini) jen se schváleným modelem;
              bez něj se pravdivě hlásí nedostupnost. Složitější posouzení dělá Sofie přes frontu výše.
            </p>
          </div>
          <button
            onClick={handleRunAIAnalysis}
            disabled={runningAI}
            className="px-4 py-2.5 min-h-[44px] bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-black flex items-center gap-2 disabled:opacity-50 cursor-pointer self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${runningAI ? 'animate-spin' : ''}`} />
            {runningAI ? 'Běží AI analýza…' : 'Spustit AI analýzu'}
          </button>
        </div>
        {aiMessage && (
          <div className="p-3 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold flex items-center justify-between gap-2">
            <span>{aiMessage}</span>
            <button onClick={() => setAiMessage(null)} className="font-black cursor-pointer" aria-label="Zavřít zprávu">✕</button>
          </div>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
          {[
            ['Provider / model', latestRun?.aiReport?.providerUsed || 'žádný schválený'],
            ['AI volání', aiStats?.totalCalls ?? 0],
            ['Cache hits', aiStats?.cacheHits ?? 0],
            ['Tokeny', `${aiStats?.tokenUsage?.total ?? 0} tok`],
            ['Odhad ceny', `$${(aiStats?.estimatedCostUsd || 0).toFixed(4)}`],
            ['Kvóta', aiStats?.isQuotaExceeded ? 'překročena' : `OK (${aiStats?.quotaLimit || 100})`],
          ].map(([label, value]) => (
            <div key={label as string} className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-500 uppercase">{label}</span>
              <div className="text-xs font-black text-slate-900 mt-1 break-words">{value}</div>
            </div>
          ))}
        </div>
        {latestRun?.aiReport ? (
          <div className="space-y-2">
            {[
              ['Shrnutí', latestRun.aiReport.executiveSummary],
              ['Technický rozbor', latestRun.aiReport.technicalSummary],
              ['Analýza příčin', latestRun.aiReport.rootCauseAnalysis],
              ['Hodnocení rizik', latestRun.aiReport.riskAssessment],
              ['Připravenost k nasazení', latestRun.aiReport.productionReadinessAssessment],
            ].filter(([, v]) => v).map(([label, value]) => (
              <details key={label as string} className="bg-slate-50 rounded-2xl border border-slate-100 p-3">
                <summary className="text-xs font-black text-slate-900 cursor-pointer">{label}</summary>
                <p className="text-xs text-slate-700 leading-relaxed mt-2">{value}</p>
              </details>
            ))}
            {Array.isArray(latestRun.aiReport.recommendedFixes) && latestRun.aiReport.recommendedFixes.length > 0 && (
              <details className="bg-slate-50 rounded-2xl border border-slate-100 p-3">
                <summary className="text-xs font-black text-slate-900 cursor-pointer">Doporučené opravy ({latestRun.aiReport.recommendedFixes.length})</summary>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-xs text-slate-700">
                  {latestRun.aiReport.recommendedFixes.map((fix: string, i: number) => <li key={i}>{fix}</li>)}
                </ul>
              </details>
            )}
            {Array.isArray(latestRun.aiReport.suggestedTests) && latestRun.aiReport.suggestedTests.length > 0 && (
              <details className="bg-slate-50 rounded-2xl border border-slate-100 p-3">
                <summary className="text-xs font-black text-slate-900 cursor-pointer">Doporučené nové testy ({latestRun.aiReport.suggestedTests.length})</summary>
                <ul className="list-disc pl-5 mt-2 space-y-1 text-xs text-slate-700">
                  {latestRun.aiReport.suggestedTests.map((t: string, i: number) => <li key={i}>{t}</li>)}
                </ul>
              </details>
            )}
            <p className="text-[11px] text-slate-500">Konkrétní nálezy jsou na stránce Nálezy, neopakují se tady.</p>
          </div>
        ) : (
          <p className="text-xs text-slate-500 italic">Poslední běh nemá AI report.</p>
        )}
      </div>
    </div>
    </>
  );
};
