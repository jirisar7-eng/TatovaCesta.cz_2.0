import React from 'react';
import { Cpu, CheckCircle2, XCircle, AlertTriangle, SlidersHorizontal, ArrowRight } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const RoutingTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { providers, routingTopology, simSensitiveData, setSimSensitiveData, simFreeOnly, setSimFreeOnly, simPreferredProvider, setSimPreferredProvider } = c;
  return (
    <>
      {/* TAB 3: ROUTING & TOPOLOGY VIEW */}
        <div className="space-y-6">
          {/* SIMULATOR CONTROLS */}
          <div className="p-5 bg-slate-900/80 rounded-2xl border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-2 text-indigo-400">
              <SlidersHorizontal className="w-5 h-5" />
              <h3 className="font-bold text-sm text-slate-100 uppercase tracking-wider">
                Simulátor Směrování AI Požadavků
              </h3>
            </div>
            <p className="text-xs text-slate-400">
              Otestujte, jak orchestrátor vyhodnocuje prioritní řetězec modelů pro různé bezpečnostní a rozpočtové
              podmínky:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <label className="flex items-center gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={simSensitiveData}
                  onChange={(e) => setSimSensitiveData(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <div>
                  <span className="text-xs font-semibold text-slate-200 block">Citlivá / Právní data</span>
                  <span className="text-[10px] text-slate-400">Povolí pouze modely s legalDataAllowed=true</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800 cursor-pointer hover:border-slate-700 transition-all">
                <input
                  type="checkbox"
                  checked={simFreeOnly}
                  onChange={(e) => setSimFreeOnly(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                />
                <div>
                  <span className="text-xs font-semibold text-slate-200 block">Pouze Bezplatný Režim</span>
                  <span className="text-[10px] text-slate-400">Povolí pouze modely s Free / Open Source tarifem</span>
                </div>
              </label>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                <span className="text-xs font-semibold text-slate-200 block mb-1">Preferovaný Provider</span>
                <select
                  value={simPreferredProvider}
                  onChange={(e) => setSimPreferredProvider(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-slate-300 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Bez preference (Automatický výběr)</option>
                  {providers.map((p) => (
                    <option key={p.key} value={p.key}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* VISUAL PIPELINE DISPLAY */}
          {routingTopology && (
            <div className="p-6 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Aktuální Vypočítaná Trasa (Pipeline)
              </h4>

              {/* PRIMARY ROUTE */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> 1. Hlavní Model (Primary Route)
                </span>

                {routingTopology.primary ? (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-slate-100">
                    <div className="flex items-center gap-3">
                      <Cpu className="w-5 h-5 text-emerald-400" />
                      <div>
                        <span className="font-bold text-sm block">{routingTopology.primary.modelName}</span>
                        <span className="text-xs text-emerald-300 font-mono">
                          Provider: {routingTopology.primary.providerKey}
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold rounded-lg uppercase">
                      Primary Selected
                    </span>
                  </div>
                ) : (
                  <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                    Žádný model neodpovídá zvoleným restrikcím. Požadavek by selhal bez primární trasy!
                  </div>
                )}
              </div>

              {/* FALLBACK CHAIN */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ArrowRight className="w-4 h-4" /> 2. Záchranný Řetězec (Fallback Chain)
                </span>

                {routingTopology.fallbacks.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {routingTopology.fallbacks.map((fb, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-center justify-between text-xs text-slate-200"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-bold text-[10px]">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold">{fb.modelName}</span>
                        </div>
                        <span className="text-[10px] text-amber-300 font-mono">Provider: {fb.providerKey}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic bg-slate-950 p-3 rounded-xl border border-slate-800">
                    Žádné další dostupné fallback modely pro zvolené podmínky.
                  </p>
                )}
              </div>

              {/* REJECTED MODELS */}
              {routingTopology.rejectedChain.length > 0 && (
                <div className="space-y-2 pt-4 border-t border-slate-800">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Vyřazené / Přeskočené Modely Z Trasy ({routingTopology.rejectedChain.length})
                  </span>

                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {routingTopology.rejectedChain.map((rej) => (
                      <div
                        key={rej.id}
                        className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs text-slate-400"
                      >
                        <div className="flex items-center gap-2">
                          <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          <span className="font-medium text-slate-300">{rej.displayName}</span>
                        </div>
                        <span className="text-[11px] text-rose-300/80 italic">{rej.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
    </>
  );
};
