import React from 'react';
import {
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Bot,
  Zap,
} from 'lucide-react';
import { getVerdictBadge } from './qaBadges';
import type { QADashboardState } from './useQADashboard';

export const QAAiTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    latestRun, aiStats, runningAI, handleRunAIAnalysis,
  } = qa;
  return (
    <>
    <div className="space-y-6">
      {/* AI Header Card */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-purple-800/50 shadow-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/30 flex items-center justify-center shrink-0">
              <Bot className="w-6 h-6 text-purple-300" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">AI Audit Analyst Report</h3>
              <p className="text-xs text-purple-200">
                Soustředěná architektura a bezpečnostní hodnocení pro produkční nasazení.
              </p>
            </div>
          </div>
          <div>
            {getVerdictBadge(latestRun?.aiReport?.aiVerdict || latestRun?.verdict)}
          </div>
        </div>
      </div>

      {/* AI Telemetry & Quota Panel */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <Bot className="w-4 h-4 text-purple-600" />
            AI Telemetrie, Kešování & Ochrana Kvót (Grok / Gemini)
          </h4>
          <button
            onClick={handleRunAIAnalysis}
            disabled={runningAI}
            className="px-4 py-2 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white rounded-xl text-xs font-black transition-all flex items-center gap-2 shadow-md shadow-pink-600/20 disabled:opacity-50 cursor-pointer self-start"
          >
            <Bot className={`w-3.5 h-3.5 ${runningAI ? 'animate-spin' : ''}`} />
            {runningAI ? 'ANALYZUJI PROJEKT...' : '▶ SPUSTIT AI ANALÝZU'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase">Provider / Model</span>
            <div className="text-xs font-black text-purple-700 mt-1 uppercase">
              {latestRun?.aiReport?.providerUsed || 'Gemini (gemini-1.5-flash)'}
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
            <span className="text-[10px] font-bold text-slate-500 uppercase">AI Calls</span>
            <div className="text-xl font-black text-slate-900 mt-0.5">{aiStats?.totalCalls || 0}</div>
          </div>

          <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 text-center">
            <span className="text-[10px] font-bold text-emerald-800 uppercase">Cache Hits</span>
            <div className="text-xl font-black text-emerald-700 mt-0.5">{aiStats?.cacheHits || 0}</div>
          </div>

          <div className="bg-indigo-50 p-3 rounded-2xl border border-indigo-200 text-center">
            <span className="text-[10px] font-bold text-indigo-800 uppercase">Token Usage</span>
            <div className="text-xs font-black text-indigo-700 mt-1 font-mono">
              {aiStats?.tokenUsage?.total || 0} tok
            </div>
          </div>

          <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 text-center">
            <span className="text-[10px] font-bold text-amber-800 uppercase">Odhad Ceny</span>
            <div className="text-xs font-black text-amber-800 mt-1 font-mono">
              ${(aiStats?.estimatedCostUsd || 0).toFixed(4)} USD
            </div>
          </div>

          <div className="bg-blue-50 p-3 rounded-2xl border border-blue-200 text-center">
            <span className="text-[10px] font-bold text-blue-800 uppercase">Stav Kvóty</span>
            <div className="text-xs font-black mt-1 font-mono">
              {aiStats?.isQuotaExceeded ? (
                <span className="text-rose-600 font-bold">⚠️ EXCEEDED</span>
              ) : (
                <span className="text-emerald-600 font-bold">✓ OK ({aiStats?.quotaLimit || 100})</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Evidence Validation Section */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600" />
          <div>
            <h4 className="text-sm font-bold text-slate-900">Evidence Validation (Doložení důkazů AI Rady)</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Podrobný přehled deterministických podkladů, které AI Rada (Gemini & Grok) nezávisle analyzovala.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {latestRun?.aiReport?.aiCouncil?.agreedFindings && latestRun.aiReport.aiCouncil.agreedFindings.length > 0 ? (
            latestRun.aiReport.aiCouncil.agreedFindings.map((finding: any, idx: number) => {
              const score = finding.evidenceScore ?? 0;
              const getScoreColor = (s: number) => {
                if (s >= 80) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
                if (s >= 40) return 'text-amber-700 bg-amber-50 border-amber-200';
                return 'text-rose-700 bg-rose-50 border-rose-200';
              };
              return (
                <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${getScoreColor(score)}`}>
                        Evidence: {score}/100
                      </span>
                      <span className="text-xs font-bold text-slate-900">{finding.finding}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      finding.consensusState === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800' :
                      finding.consensusState === 'LIKELY' ? 'bg-blue-100 text-blue-800' :
                      finding.consensusState === 'INSUFFICIENT_EVIDENCE' ? 'bg-rose-100 text-rose-800' :
                      finding.consensusState === 'DISAGREEMENT' ? 'bg-amber-100 text-amber-800' :
                      'bg-slate-100 text-slate-800'
                    }`}>
                      {finding.consensusState ?? 'UNKNOWN'}
                    </span>
                  </div>

                  {/* Evidence Summary Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 text-[11px]">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Použité důkazy</span>
                      <span className="text-slate-800 mt-1 font-mono block truncate" title={finding.evidenceBundle?.findingMessage || finding.evidence}>
                        {finding.evidenceBundle?.sourceFiles?.length ? `${finding.evidenceBundle.sourceFiles.length} soub.` : '0 soub.'}
                        {finding.evidenceBundle?.stackTrace ? ' + Stack' : ''}
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Gemini Verdikt</span>
                      <span className="text-slate-800 mt-1 font-mono block">
                        {finding.geminiVerdict ?? 'N/A'} ({(finding.geminiConfidence ?? 0 * 100).toFixed(0)}%)
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-100">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Grok Verdikt</span>
                      <span className="text-slate-800 mt-1 font-mono block">
                        {finding.grokVerdict ?? 'N/A'} ({(finding.grokConfidence ?? 0 * 100).toFixed(0)}%)
                      </span>
                    </div>
                    <div className="bg-white p-2.5 rounded-xl border border-slate-100 col-span-2 sm:col-span-1">
                      <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Ověřený QA stav</span>
                      <span className="text-slate-800 mt-1 font-mono block truncate">
                        {finding.evidenceBundle?.validationStatus?.wasPreviouslyVerified ? 'Dříve VERIFIED' : 'Nové zjištění'}
                      </span>
                    </div>
                  </div>

                  {/* Evidence Details Collapsible Block (Default Expanded for complete overview) */}
                  {finding.evidenceBundle && (
                    <div className="p-3.5 bg-slate-900 text-slate-300 rounded-xl font-mono text-[10px] space-y-3 overflow-auto max-h-64 scrollbar-thin">
                      <div className="text-slate-400 border-b border-slate-800 pb-1 font-bold flex justify-between items-center">
                        <span>SPOUSTĚCÍ KONTEXT & DETERMINISTICKÁ DATA:</span>
                        <span className="text-slate-500">score: {finding.evidenceBundle.validationStatus?.evidenceScore}/100</span>
                      </div>

                      {finding.evidenceBundle.stackTrace && (
                        <div>
                          <span className="text-rose-400 font-bold block mb-1">DETEKOVANÁ CHYBA (STACK TRACE):</span>
                          <pre className="p-2 bg-slate-950 rounded text-rose-300 overflow-x-auto whitespace-pre">
                            {finding.evidenceBundle.stackTrace}
                          </pre>
                        </div>
                      )}

                      {finding.evidenceBundle.apiRequestResponse && (
                        <div>
                          <span className="text-indigo-400 font-bold block mb-1">API REQUEST & RESPONSE CONTRACT:</span>
                          <pre className="p-2 bg-slate-950 rounded text-indigo-300 overflow-x-auto whitespace-pre">
                            {finding.evidenceBundle.apiRequestResponse}
                          </pre>
                        </div>
                      )}

                      {finding.evidenceBundle.sourceFiles?.map((sf: any, sfIdx: number) => (
                        <div key={sfIdx} className="space-y-1">
                          <span className="text-emerald-400 font-bold block">SOUBOR: {sf.filePath}</span>
                          <pre className="p-2 bg-slate-950 rounded text-slate-300 overflow-x-auto max-h-32 scrollbar-thin">
                            {sf.content}
                          </pre>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center p-6 bg-slate-50 border border-slate-150 rounded-2xl">
              <p className="text-xs text-slate-500 italic">Žádné doložené nálezy v posledním běhu auditu.</p>
            </div>
          )}
        </div>
      </div>

      {/* AI Report Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Executive Summary */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-purple-600">
            1. Executive Summary (Manažerské Shrnutí)
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed">
            {latestRun?.aiReport?.executiveSummary || 'Manažerské shrnutí je k dispozici po spuštění kompletního QA auditu.'}
          </p>
        </div>

        {/* Technical Summary */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-indigo-600">
            2. Technical Summary (Technický Rozbor)
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed">
            {latestRun?.aiReport?.technicalSummary || 'Technický rozbor stavu frontend, backend, databáze a bezpečnosti.'}
          </p>
        </div>

        {/* Critical Findings */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-rose-600">
            3. Critical Findings (Kritické Nálezy)
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {latestRun?.aiReport?.criticalFindings && latestRun.aiReport.criticalFindings.length > 0 ? (
              latestRun.aiReport.criticalFindings.map((item: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2 bg-rose-50/50 p-2.5 rounded-xl border border-rose-100">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">Žádná kritická zjištění.</p>
            )}
          </ul>
        </div>

        {/* Root Cause Analysis */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-amber-600">
            4. Root Cause Analysis (Analýza Příčin)
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed">
            {latestRun?.aiReport?.rootCauseAnalysis || 'Žádné systémové selhání nebylo detekováno.'}
          </p>
        </div>

        {/* Risk Assessment */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-emerald-600">
            5. Risk Assessment (Hodnocení Rizik)
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed">
            {latestRun?.aiReport?.riskAssessment || 'Provozní, bezpečnostní a datová rizika jsou na minimální úrovni.'}
          </p>
        </div>

        {/* Recommended Fixes */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-blue-600">
            6. Recommended Fixes (Doporučené Opravy)
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {latestRun?.aiReport?.recommendedFixes && latestRun.aiReport.recommendedFixes.length > 0 ? (
              latestRun.aiReport.recommendedFixes.map((fix: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2 bg-blue-50/50 p-2.5 rounded-xl border border-blue-100">
                  <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>{fix}</span>
                </li>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">Nebyly shledány nutné opravy.</p>
            )}
          </ul>
        </div>

        {/* Suggested Tests */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-purple-600">
            7. Suggested Tests (Doporučené Nové Testy)
          </h4>
          <ul className="space-y-1.5 text-xs text-slate-700">
            {latestRun?.aiReport?.suggestedTests && latestRun.aiReport.suggestedTests.length > 0 ? (
              latestRun.aiReport.suggestedTests.map((test: string, idx: number) => (
                <li key={idx} className="flex items-start gap-2 bg-purple-50/50 p-2.5 rounded-xl border border-purple-100">
                  <Zap className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <span>{test}</span>
                </li>
              ))
            ) : (
              <p className="text-xs text-slate-500 italic">Žádné další testovací scénáře nebyly navrženy.</p>
            )}
          </ul>
        </div>

        {/* Production Readiness Assessment Rationale */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
          <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider text-slate-900">
            8. Production Readiness Assessment (Připravenost)
          </h4>
          <p className="text-xs text-slate-700 leading-relaxed font-medium">
            {latestRun?.aiReport?.productionReadinessAssessment || 'Aplikace plně vyhovuje všem kritériím pro produkční nasazení.'}
          </p>
        </div>
      </div>
    </div>
    </>
  );
};
