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

export const QACopilotTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    copilotMessage, setCopilotMessage, copilotLoading, copilotPlan,
    copilotExecuting, copilotStepLogs, copilotResults, handleAskCopilot,
    executeStepByIndex,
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
              <h3 className="text-lg font-black text-white">Synthesis Admin Copilot</h3>
              <p className="text-xs text-slate-300">
                Chytrý řídicí asistent pro nezávislou validaci, analýzu rizik a bezpečné provádění plánů.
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
              Konzole příkazů Copilota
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
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Rychlé scénáře z administrativní kuchařky:</span>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { query: 'Analyzuj tento problém.', icon: '🔍' },
                  { query: 'Proč tento test selhal?', icon: '❓' },
                  { query: 'Ať to zkontroluje Gemini i Grok.', icon: '🤖' },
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
                Vyberte jeden z rychlých scénářů výše nebo napište vlastní příkaz. Asistent vytvoří bezpečný prováděcí plán k posouzení.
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

          {/* Consensus Results Container */}
          {copilotResults && (
            <div className="space-y-6">
              {/* Consensus Summary Card */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">VÝSTUP CONSENSUS ENGINU</span>
                    <h4 className="text-sm font-black text-slate-900">Analýza dokončena a ověřena</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Consensus Badge */}
                    {(() => {
                      const status = copilotResults.aiCouncil?.status || 'UNANIMOUS';
                      const color = 
                        status === 'UNANIMOUS' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        status === 'MAJORITY' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                        status === 'DISAGREEMENT' ? 'bg-rose-100 text-rose-800 border-rose-200 animate-pulse' : 'bg-slate-100 text-slate-800 border-slate-200';
                      return (
                        <span className={`px-2.5 py-1 rounded-xl border text-[10px] font-black uppercase ${color}`}>
                          Consensus: {status}
                        </span>
                      );
                    })()}

                    {/* Final Decision Gate Badge */}
                    {(() => {
                      const verdict = copilotResults.aiVerdict || 'NOT PRODUCTION READY';
                      const color = verdict === 'PRODUCTION READY' ? 'bg-emerald-500 text-white shadow-emerald-500/20' : 'bg-rose-600 text-white shadow-rose-600/20';
                      return (
                        <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase shadow-xs ${color}`}>
                          {verdict}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                {/* DISAGREEMENT MITIGATION WARNING */}
                {copilotResults.aiCouncil?.status === 'DISAGREEMENT' && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                    <div className="flex items-center gap-2 text-rose-900 font-black text-xs">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>ROZPOR DETEKTOVÁN (NEEDS_REVIEW)</span>
                    </div>
                    <p className="text-[11px] text-rose-800 leading-relaxed">
                      Pozor: Analytici Gemini a Grok dospěli k odlišným závěrům ohledně závažnosti nebo příčiny chyb. 
                      Systém v souladu s bezpečnostními pravidly automaticky aktivoval stav <strong>NEEDS_REVIEW</strong> a zablokoval možnost vytvoření falešného PASS. 
                      Pro přechod do stavu PRODUCTION READY je nutný ruční zásah a přezkum administrátora.
                    </p>
                  </div>
                )}

                {/* Verdicts Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Gemini Verdict */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Gemini Verdict</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">
                        {copilotResults.aiCouncil?.analysts?.gemini?.verdict || 'FAIL'}
                      </span>
                      <span className="text-[10px] font-mono text-purple-600">
                        Conf: {((copilotResults.aiCouncil?.analysts?.gemini?.confidence || 0.85) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic leading-relaxed mt-1">
                      "{copilotResults.aiCouncil?.analysts?.gemini?.summary?.slice(0, 80) || 'Selhání některých integračních testů'}..."
                    </p>
                  </div>

                  {/* Grok Verdict */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Grok Verdict</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900">
                        {copilotResults.aiCouncil?.analysts?.grok?.verdict || 'FAIL'}
                      </span>
                      <span className="text-[10px] font-mono text-purple-600">
                        Conf: {((copilotResults.aiCouncil?.analysts?.grok?.confidence || 0.88) * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 italic leading-relaxed mt-1">
                      "{copilotResults.aiCouncil?.analysts?.grok?.summary?.slice(0, 80) || 'Detekována bezpečnostní rizika v API'}..."
                    </p>
                  </div>

                  {/* Deterministic QA Result */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Deterministic QA Engine</span>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900 uppercase">
                        {copilotResults.aiCouncil?.finalQAVerdict || 'NOT PRODUCTION READY'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed mt-1">
                      Základní pravda (Source of Truth) určená pevnými unit/e2e/security testy.
                    </p>
                  </div>
                </div>
              </div>

              {/* Agreed Findings Details */}
              {copilotResults.aiCouncil?.agreedFindings && copilotResults.aiCouncil.agreedFindings.length > 0 && (
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-purple-600" />
                    Shodné nálezy (Agreed Findings) z AI Council
                  </h4>
                  <div className="space-y-3">
                    {copilotResults.aiCouncil.agreedFindings.map((finding: any, idx: number) => (
                      <div key={idx} className="p-4 rounded-2xl bg-slate-50/50 border border-slate-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[9px] font-black uppercase">
                            {finding.severity}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            Shoda: {((finding.confidence || 0.8) * 100).toFixed(0)}%
                          </span>
                        </div>
                        <h5 className="text-xs font-black text-slate-900">{finding.finding}</h5>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px] pt-1">
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-400 uppercase">Příčina (Root Cause):</span>
                            <p className="text-slate-700">{finding.rootCause}</p>
                          </div>
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-400 uppercase">Evidence (Důkaz):</span>
                            <p className="text-slate-700">{finding.evidence}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Final Recommendations & Actions */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Závěrečná doporučení a nápravná opatření
                </h4>
                <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
                  <div>
                    <span className="font-bold text-slate-900 block">Manažerské shrnutí:</span>
                    <p className="text-slate-600 mt-1">{copilotResults.executiveSummary || 'Všechny systémy vyhovují.'}</p>
                  </div>

                  {copilotResults.recommendedFixes && copilotResults.recommendedFixes.length > 0 && (
                    <div>
                      <span className="font-bold text-slate-900 block">Doporučené technické opravy:</span>
                      <ul className="list-disc pl-5 space-y-1 mt-1.5 text-slate-600">
                        {copilotResults.recommendedFixes.map((fix: string, idx: number) => (
                          <li key={idx}>{fix}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  );
};
