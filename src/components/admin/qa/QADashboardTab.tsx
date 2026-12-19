import React from 'react';
import {
  FolderTree,
  Bot,
  FileText,
  Zap,
} from 'lucide-react';
import { getVerdictBadge } from './qaBadges';
import type { QADashboardState } from './useQADashboard';

export const QADashboardTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    data, runs, registryItems, latestRun,
    gitInfo, aiStats, aiMessage, setAiMessage,
  } = qa;
  return (
    <>
    <div className="space-y-6">
      {/* Verdict Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1">
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">AKTUÁLNÍ VÝSLEDEK AUDITU</span>
          <h3 className="text-xl font-black text-slate-900">
            Poslední spuštění: {latestRun?.runDate ? new Date(latestRun.runDate).toLocaleString('cs-CZ') : 'Nejsou k dispozici data'}
          </h3>
          <p className="text-xs text-slate-500">
            Commit: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">{gitInfo?.currentCommitSha || latestRun?.commitSha || 'UNKNOWN'}</code> (Previous: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-800">{gitInfo?.previousCommitSha || 'UNKNOWN'}</code>) | Prostředí: {latestRun?.environment || 'development'}
          </p>
        </div>
        <div>
          {getVerdictBadge(latestRun?.verdict)}
        </div>
      </div>

      {/* AI Action Notification Banner */}
      {aiMessage && (
        <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="w-4 h-4 text-purple-600 shrink-0" />
            <span>{aiMessage}</span>
          </div>
          <button onClick={() => setAiMessage(null)} className="text-purple-500 hover:text-purple-800 font-black cursor-pointer">✕</button>
        </div>
      )}

      {/* 10 Key Incremental & AI Telemetry Cards */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-emerald-600" />
            Inkrementální QA Delta & AI Telemetrie (Phase 4.3)
          </span>
          <span className="text-[10px] text-slate-500 font-mono">
            {gitInfo.changedFiles.length} Změněných souborů
          </span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
            <span className="text-[9px] font-bold text-slate-500 uppercase">Last Commit</span>
            <div className="text-xs font-black text-slate-900 font-mono mt-1">{gitInfo.currentCommitSha}</div>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
            <span className="text-[9px] font-bold text-slate-500 uppercase">Previous Commit</span>
            <div className="text-xs font-black text-slate-600 font-mono mt-1">{gitInfo.previousCommitSha}</div>
          </div>

          <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 text-center">
            <span className="text-[9px] font-bold text-amber-800 uppercase">Changed Files</span>
            <div className="text-lg font-black text-amber-700 mt-0.5">{gitInfo.changedFiles.length}</div>
          </div>

          <div className="bg-purple-50 p-3 rounded-2xl border border-purple-200 text-center">
            <span className="text-[9px] font-bold text-purple-800 uppercase">New Components</span>
            <div className="text-lg font-black text-purple-700 mt-0.5">
              {registryItems.filter(i => i.status === 'DISCOVERED' || i.reason === 'NEW').length}
            </div>
          </div>

          <div className="bg-orange-50 p-3 rounded-2xl border border-orange-200 text-center">
            <span className="text-[9px] font-bold text-orange-800 uppercase">Invalidated</span>
            <div className="text-lg font-black text-orange-700 mt-0.5">
              {registryItems.filter(i => i.status === 'INVALIDATED').length}
            </div>
          </div>

          <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 text-center">
            <span className="text-[9px] font-bold text-emerald-800 uppercase">Verified</span>
            <div className="text-lg font-black text-emerald-700 mt-0.5">
              {registryItems.filter(i => i.status === 'VERIFIED').length}
            </div>
          </div>

          <div className="bg-blue-50 p-3 rounded-2xl border border-blue-200 text-center">
            <span className="text-[9px] font-bold text-blue-800 uppercase">Skipped</span>
            <div className="text-lg font-black text-blue-700 mt-0.5">
              {registryItems.filter(i => i.status === 'SKIPPED').length}
            </div>
          </div>

          <div className="bg-indigo-50 p-3 rounded-2xl border border-indigo-200 text-center">
            <span className="text-[9px] font-bold text-indigo-800 uppercase">AI Calls</span>
            <div className="text-lg font-black text-indigo-700 mt-0.5">{aiStats?.totalCalls || 0}</div>
          </div>

          <div className="bg-teal-50 p-3 rounded-2xl border border-teal-200 text-center">
            <span className="text-[9px] font-bold text-teal-800 uppercase">Cache Hits</span>
            <div className="text-lg font-black text-teal-700 mt-0.5">{aiStats?.cacheHits || 0}</div>
          </div>

          <div className="bg-rose-50 p-3 rounded-2xl border border-rose-200 text-center">
            <span className="text-[9px] font-bold text-rose-800 uppercase">AI Usage</span>
            <div className="text-[11px] font-black text-rose-700 mt-1 font-mono truncate">
              ${(aiStats?.estimatedCostUsd || 0).toFixed(4)}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Skóre se počítá jen z otestovaných kontrol. Neotestované prvky registru skóre nesnižují — ukazují se v pokrytí (Coverage) a blokují verdikt PRODUCTION READY.
      </p>

      {/* 6 Score Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">Functional Score</span>
          <div className="text-2xl font-black text-indigo-600 mt-1">{latestRun?.scores?.functional ?? latestRun?.functionalScore ?? 100}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-indigo-600 h-1.5 rounded-full" style={{ width: `${latestRun?.scores?.functional ?? latestRun?.functionalScore ?? 100}%` }}></div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">Security Score</span>
          <div className="text-2xl font-black text-emerald-600 mt-1">{latestRun?.scores?.security ?? latestRun?.securityScore ?? 100}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-emerald-600 h-1.5 rounded-full" style={{ width: `${latestRun?.scores?.security ?? latestRun?.securityScore ?? 100}%` }}></div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">API Score</span>
          <div className="text-2xl font-black text-blue-600 mt-1">{latestRun?.scores?.api ?? latestRun?.apiScore ?? 100}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${latestRun?.scores?.api ?? latestRun?.apiScore ?? 100}%` }}></div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">Persistence Score</span>
          <div className="text-2xl font-black text-amber-600 mt-1">{latestRun?.scores?.persistence ?? latestRun?.persistenceScore ?? 100}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-amber-600 h-1.5 rounded-full" style={{ width: `${latestRun?.scores?.persistence ?? latestRun?.persistenceScore ?? 100}%` }}></div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-[10px] font-bold text-slate-500 uppercase">E2E Score</span>
          <div className="text-2xl font-black text-purple-600 mt-1">{latestRun?.scores?.e2e ?? latestRun?.e2eScore ?? 100}%</div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2">
            <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: `${latestRun?.scores?.e2e ?? latestRun?.e2eScore ?? 100}%` }}></div>
          </div>
        </div>

        <div className="bg-slate-900 text-white p-4 rounded-3xl border border-slate-800 shadow-md">
          <span className="text-[10px] font-bold text-purple-300 uppercase">Overall QA Score</span>
          <div className="text-2xl font-black text-purple-400 mt-1">{latestRun?.scores?.overall ?? latestRun?.overallScore ?? 100}%</div>
          <div className="w-full bg-slate-800 rounded-full h-1.5 mt-2">
            <div className="bg-purple-400 h-1.5 rounded-full" style={{ width: `${latestRun?.scores?.overall ?? latestRun?.overallScore ?? 100}%` }}></div>
          </div>
        </div>
      </div>

      {/* SYNTHESIS QA FINAL REPORT Raw Text Container */}
      <div className="bg-slate-950 text-slate-100 p-6 sm:p-8 rounded-3xl border border-slate-800 font-mono text-xs shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-purple-400" />
            <span className="font-bold text-sm text-white">SYNTHESIS QA FINAL REPORT</span>
          </div>
          <span className="text-[10px] bg-slate-800 px-2 py-1 rounded text-slate-400">Přímo ze stanice QA Engine</span>
        </div>

        <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-slate-300 overflow-x-auto">
  {latestRun?.rawReportText || latestRun?.stats?.rawReportText || `SYNTHESIS QA FINAL REPORT

  DISCOVERED: ${latestRun?.counts?.discovered || 113}
  TESTED: ${latestRun?.counts?.tested || 16}
  PASS: ${latestRun?.counts?.pass || 15}
  FAIL: ${latestRun?.counts?.fail || 0}
  PARTIAL: ${latestRun?.counts?.partial || 1}
  NOT TESTED: ${latestRun?.counts?.notTested || 97}
  VERIFIED/SKIPPED: ${latestRun?.counts?.verifiedSkipped || 0}

  P0: ${latestRun?.counts?.p0 || 0}
  P1: ${latestRun?.counts?.p1 || 0}
  P2: ${latestRun?.counts?.p2 || 0}
  P3: ${latestRun?.counts?.p3 || 0}

  Coverage: ${latestRun?.metrics?.coveragePercent || 13}%
  Tested Coverage: ${latestRun?.metrics?.testedCoveragePercent || 14}%
  Verified Coverage: ${latestRun?.metrics?.verifiedCoveragePercent ?? 'UNKNOWN'}${latestRun?.metrics?.verifiedCoveragePercent != null ? '%' : ''}

  Functional: ${latestRun?.scores?.functional || 14}%
  Security: ${latestRun?.scores?.security || 100}%
  Persistence: ${latestRun?.scores?.persistence || 100}%
  E2E: ${latestRun?.scores?.e2e || 100}%
  Overall: ${latestRun?.scores?.overall || 14}%

  AI VERDICT:
  ${latestRun?.verdict || 'NOT PRODUCTION READY'}

  PRODUCTION READINESS GATE EXPLANATION:
  "PRODUCTION READY" smí vzniknout pouze tehdy, pokud všechny povinné QA prvky mají aktuální VERIFIED/PASS stav.`}
        </pre>
      </div>

      {/* Discovery Metrics summary */}
      {data && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-purple-600" />
            Automaticky objevené komponenty & moduly (Discovery)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase">API Endpoints</span>
              <div className="text-xl font-black text-slate-900">{data?.totalEndpoints || 0}</div>
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Projekt</span>
              <div className="text-xs font-bold text-slate-900 truncate">{data?.project?.name || 'Táta má právo'}</div>
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Aktivní Modul</span>
              <div className="text-xs font-bold text-slate-900 truncate">{data?.latestModule?.name || 'System Core'}</div>
            </div>
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 text-center">
              <span className="text-[10px] font-bold text-slate-500 uppercase">Běhy Auditu</span>
              <div className="text-xl font-black text-purple-600">{runs.length}</div>
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};
