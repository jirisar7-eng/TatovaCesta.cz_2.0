import React from 'react';
import { Globe, ExternalLink } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const ProvidersTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { providers, stats, handleRunHealthCheck, handleToggleProvider } = c;
  return (
    <>
      {/* TAB 1: PROVIDERS VIEW */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {providers.map((p) => (
            <div
              key={p.id}
              className={`p-5 rounded-2xl border transition-all ${
                p.enabled
                  ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700 shadow-md'
                  : 'bg-slate-950/60 border-slate-900/80 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2.5 rounded-xl border ${
                      p.enabled
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-slate-800 text-slate-500 border-slate-700'
                    }`}
                  >
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base text-slate-100">{p.name}</h3>
                    <p className="text-xs font-mono text-slate-400">{p.key}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded-full border ${
                      p.status === 'ACTIVE'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : p.status === 'DEGRADED'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    }`}
                  >
                    {p.status}
                  </span>

                  <button
                    onClick={() => handleToggleProvider(p)}
                    className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                      p.enabled
                        ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    {p.enabled ? 'Vypnout' : 'Povolit'}
                  </button>
                </div>
              </div>

              {/* STATS METRICS GRID */}
              <div className="grid grid-cols-4 gap-2 my-4 p-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Modely</span>
                  <p className="font-bold text-slate-200 mt-0.5">
                    {p.activeModels} / {p.totalModels}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Requesty</span>
                  <p className="font-bold text-slate-200 mt-0.5">{p.stats.requestCount}</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">Chybovost</span>
                  <p className={`font-bold mt-0.5 ${p.stats.errorRate > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {p.stats.errorRate}%
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold">P95 Latence</span>
                  <p className="font-bold text-amber-400 mt-0.5">{p.stats.p95LatencyMs == null ? '—' : `${p.stats.p95LatencyMs} ms`}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/60">
                <span className="truncate max-w-[200px] font-mono">{p.baseUrl || 'Bez baseUrl'}</span>
                <div className="flex items-center gap-2">
                  {p.documentationUrl && (
                    <a
                      href={p.documentationUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:text-indigo-400 flex items-center gap-1"
                    >
                      Docs <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <button
                    onClick={() => handleRunHealthCheck(p.key)}
                    className="hover:text-white flex items-center gap-1 text-indigo-400"
                  >
                    Ping
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
    </>
  );
};
