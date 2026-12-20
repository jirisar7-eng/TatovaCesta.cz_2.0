import React from 'react';
import { Cpu, Zap, BarChart2, ShieldCheck, CheckCircle2, XCircle, RefreshCw, SlidersHorizontal, Layers, Sparkles, Globe } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const AiControlHeader: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { activeTab, handleTabChange, refreshing, error, setError, successMsg, setSuccessMsg, providers, models, stats, handleRefreshCatalog, handleDiscoverCatalog, handleRunHealthCheck } = c;
  return (
    <>
      {/* HEADER & QUICK STATS BAR */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 p-6 rounded-2xl border border-slate-800 shadow-xl text-slate-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded-xl shadow-inner">
              <Cpu className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight text-white">AI Model Control Center</h2>
                <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full">
                  Control Plane
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Řídicí vrstva multi-provider AI orchestrátoru Synthesis • Zabezpečené server-side trasování
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => handleDiscoverCatalog()}
              disabled={refreshing}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all shadow-lg shadow-emerald-950 disabled:opacity-50"
              title="Aktivovat dynamické zjišťování dostupných modelů přes API/katalogy providerů"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Zjišťovat Katalog (Discovery)
            </button>
            <button
              onClick={handleRefreshCatalog}
              disabled={refreshing}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition-all shadow-md disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Obnovit Katalog
            </button>
            <button
              onClick={() => handleRunHealthCheck()}
              disabled={refreshing}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-all shadow-lg shadow-indigo-950 disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              Spustit Health Check
            </button>
          </div>
        </div>

        {/* METRICS ROW */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-800/80">
          <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Aktivní Providerzy</span>
            <div className="text-lg font-extrabold text-slate-100 mt-0.5">
              {providers.filter((p) => p.enabled).length} / {providers.length}
            </div>
          </div>
          <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Registrované Modely</span>
            <div className="text-lg font-extrabold text-emerald-400 mt-0.5">
              {models.filter((m) => m.enabled).length} / {models.length} aktivních
            </div>
          </div>
          <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Celkový Počet Volání</span>
            <div className="text-lg font-extrabold text-indigo-400 mt-0.5">{stats?.totalCalls || 0}</div>
          </div>
          <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Nejvyšší P95 providerů</span>
            <div className="text-lg font-extrabold text-amber-400 mt-0.5">
              {(() => { const active = stats?.providers ? Object.values(stats.providers).filter((p: any) => p.requestCount > 0) : []; return active.length > 0 && active.every((p: any) => p.p95LatencyMs != null) ? `${Math.max(...active.map((p: any) => p.p95LatencyMs))} ms` : '—'; })()}
            </div>
          </div>
          <div className="bg-slate-800/40 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase font-bold text-slate-400">Odhadované Náklady</span>
            <div className="text-lg font-extrabold text-sky-400 mt-0.5">{stats?.estimatedCostUsd == null ? '—' : `$${stats.estimatedCostUsd.toFixed(4)}`}</div>
          </div>
        </div>
      </div>

      {/* NOTIFICATION MESSAGES */}
      {error && (
        <div className="flex items-center justify-between bg-rose-500/10 border border-rose-500/30 text-rose-300 p-4 rounded-xl text-sm animate-in fade-in">
          <div className="flex items-center gap-3">
            <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs text-rose-400 hover:underline">
            Zavřít
          </button>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center justify-between bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-4 rounded-xl text-sm animate-in fade-in">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-xs text-emerald-400 hover:underline">
            Zavřít
          </button>
        </div>
      )}

      {/* TABS NAVIGATION */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => handleTabChange('providers')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'providers'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Globe className="w-4 h-4" />
          Dostavitelé (Providers) ({providers.length})
        </button>

        <button
          onClick={() => handleTabChange('models')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'models'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          Katalog Modelů ({models.length})
        </button>

        <button
          onClick={() => handleTabChange('routing')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'routing'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          Směrování & Fallbacky
        </button>

        <button
          onClick={() => handleTabChange('policy')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'policy'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          Globální AI Politika
        </button>

        <button
          onClick={() => handleTabChange('roles')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'roles'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Cpu className="w-4 h-4 text-indigo-400" />
          Role Modelů & Overrides
        </button>

        <button
          onClick={() => handleTabChange('council')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'council'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          AI Council & Delegace
        </button>

        <button
          onClick={() => handleTabChange('telemetry')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all ${
            activeTab === 'telemetry'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-950'
              : 'bg-slate-900/60 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-slate-800'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          Telemetrie
        </button>
      </div>

    </>
  );
};
