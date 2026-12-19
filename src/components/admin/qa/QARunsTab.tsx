import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GitCommit,
  ArrowRightLeft,
  Clock,
} from 'lucide-react';
import { getVerdictBadge } from './qaBadges';
import type { QADashboardState } from './useQADashboard';

export const QARunsTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    runs, prevRunId, setPrevRunId, currRunId,
    setCurrRunId, comparisonResult, comparing, handleCompareRuns,
  } = qa;
  return (
    <>
    <div className="space-y-6">
      {/* Comparison Controls */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <ArrowRightLeft className="w-5 h-5 text-indigo-600" />
          Porovnání dvou běhů
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Starší běh</label>
            <select
              value={prevRunId}
              onChange={(e) => setPrevRunId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium text-slate-900"
            >
              <option value="">-- Vyberte starší běh --</option>
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  Audit #{r.id.slice(0, 8)} ({new Date(r.runDate).toLocaleString('cs-CZ')}) - {r.overallScore || r.scores?.overall}%
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Novější běh</label>
            <select
              value={currRunId}
              onChange={(e) => setCurrRunId(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-medium text-slate-900"
            >
              <option value="">-- Vyberte novější běh --</option>
              {runs.map((r) => (
                <option key={r.id} value={r.id}>
                  Audit #{r.id.slice(0, 8)} ({new Date(r.runDate).toLocaleString('cs-CZ')}) - {r.overallScore || r.scores?.overall}%
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleCompareRuns}
              disabled={!prevRunId || !currRunId || comparing}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4" />
              {comparing ? 'Porovnávám...' : 'Porovnat Audity'}
            </button>
          </div>
        </div>

        {/* Comparison Results */}
        {comparisonResult && (
          <div className="mt-6 pt-6 border-t border-slate-100 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Změna Functional</span>
                <div className={`text-base font-black ${comparisonResult.scoreChanges.functional >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {comparisonResult.scoreChanges.functional >= 0 ? `+${comparisonResult.scoreChanges.functional}` : comparisonResult.scoreChanges.functional}%
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Změna Security</span>
                <div className={`text-base font-black ${comparisonResult.scoreChanges.security >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {comparisonResult.scoreChanges.security >= 0 ? `+${comparisonResult.scoreChanges.security}` : comparisonResult.scoreChanges.security}%
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Změna API</span>
                <div className={`text-base font-black ${comparisonResult.scoreChanges.api >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {comparisonResult.scoreChanges.api >= 0 ? `+${comparisonResult.scoreChanges.api}` : comparisonResult.scoreChanges.api}%
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Změna Persistence</span>
                <div className={`text-base font-black ${comparisonResult.scoreChanges.persistence >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {comparisonResult.scoreChanges.persistence >= 0 ? `+${comparisonResult.scoreChanges.persistence}` : comparisonResult.scoreChanges.persistence}%
                </div>
              </div>
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Změna E2E</span>
                <div className={`text-base font-black ${comparisonResult.scoreChanges.e2e >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {comparisonResult.scoreChanges.e2e >= 0 ? `+${comparisonResult.scoreChanges.e2e}` : comparisonResult.scoreChanges.e2e}%
                </div>
              </div>
              <div className="bg-indigo-50 p-3 rounded-2xl border border-indigo-200 text-center">
                <span className="text-[10px] font-bold text-indigo-700 uppercase">Změna Celková</span>
                <div className={`text-base font-black ${comparisonResult.scoreChanges.overall >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {comparisonResult.scoreChanges.overall >= 0 ? `+${comparisonResult.scoreChanges.overall}` : comparisonResult.scoreChanges.overall}%
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Fixed Issues */}
              <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 space-y-2">
                <h4 className="text-xs font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Opravené Problémy ({comparisonResult.fixedIssues.length})
                </h4>
                {comparisonResult.fixedIssues.length === 0 ? (
                  <p className="text-xs text-emerald-700 italic">Žádné opravené nálezy mezi zvolenými běhy.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-emerald-800">
                    {comparisonResult.fixedIssues.map((f: any, idx: number) => (
                      <li key={idx} className="bg-white p-2 rounded-lg border border-emerald-200/60">
                        {f.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Regressions / New Issues */}
              <div className="bg-rose-50/50 p-4 rounded-2xl border border-rose-100 space-y-2">
                <h4 className="text-xs font-bold text-rose-900 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600" />
                  Nové Problémy a Regrese ({comparisonResult.newIssues.length})
                </h4>
                {comparisonResult.newIssues.length === 0 ? (
                  <p className="text-xs text-rose-700 italic">Žádné nové chyby nebo regresní nálezy.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-rose-800">
                    {comparisonResult.newIssues.map((f: any, idx: number) => (
                      <li key={idx} className="bg-white p-2 rounded-lg border border-rose-200/60">
                        <span className="font-bold mr-1">[{f.severity}]</span> {f.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Runs History Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Clock className="w-5 h-5 text-purple-600" />
          Historie běhů
        </h3>

        {runs.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-8">Žádné zaznamenané běhy.</p>
        ) : (
          <div className="space-y-4">
            {runs.map((r) => (
              <div key={r.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                  <div className="flex items-center gap-3">
                    <GitCommit className="w-4 h-4 text-purple-600" />
                    <span className="font-mono text-xs font-bold text-slate-900">#{r.id.slice(0, 8)}</span>
                    <span className="text-xs text-slate-500">{new Date(r.runDate).toLocaleString('cs-CZ')}</span>
                    <span className="text-[10px] bg-slate-200 text-slate-700 font-mono px-2 py-0.5 rounded">{r.commitSha || 'UNKNOWN'}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-black text-purple-700">Skóre: {r.overallScore || r.scores?.overall || 100}%</span>
                    {getVerdictBadge(r.verdict)}
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  Nálezy: {r.findings?.length ?? 0}
                  {r.findings?.length ? ` (P0: ${r.findings.filter((f: any) => f.severity === 'P0').length}, P1: ${r.findings.filter((f: any) => f.severity === 'P1').length}, P2: ${r.findings.filter((f: any) => f.severity === 'P2').length}, P3: ${r.findings.filter((f: any) => f.severity === 'P3').length})` : ''}
                  {' '}— detail nálezů posledního běhu je na stránce Nálezy.
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );
};
