import React from 'react';
import { Cpu, ShieldCheck, ShieldAlert, Search, Filter, Sparkles, Edit2 } from 'lucide-react';
import type { AiControlCenterState } from './useAiModelControlCenter';

export const ModelsTab: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { providers, searchQuery, setSearchQuery, selectedProviderFilter, setSelectedProviderFilter, selectedLifecycleFilter, setSelectedLifecycleFilter, legalDataFilter, setLegalDataFilter, filteredModels, handleToggleModel, openEditModel } = c;
  return (
    <>
      {/* TAB 2: MODELS CATALOG VIEW */}
        <div className="space-y-4">
          {/* SEARCH & FILTERS BAR */}
          <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Hledat model podle názvu, klíče..."
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              {/* Provider Filter */}
              <select
                value={selectedProviderFilter}
                onChange={(e) => setSelectedProviderFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Všichni providerzy</option>
                {providers.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.name}
                  </option>
                ))}
              </select>

              {/* Lifecycle Filter */}
              <select
                value={selectedLifecycleFilter}
                onChange={(e) => setSelectedLifecycleFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Všechny lifecycle stavy</option>
                <option value="FREE">FREE</option>
                <option value="FREE_TIER">FREE_TIER</option>
                <option value="PAID">PAID</option>
                <option value="OPEN_SOURCE">OPEN_SOURCE</option>
                <option value="DEPRECATED">DEPRECATED</option>
                <option value="UNAVAILABLE">UNAVAILABLE</option>
              </select>

              {/* Legal Data Filter */}
              <select
                value={legalDataFilter}
                onChange={(e) => setLegalDataFilter(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Všechny politiky právních dat</option>
                <option value="ALLOWED">🛡️ Právní data POVOLENA</option>
                <option value="FORBIDDEN">🚫 Právní data ZAKÁZÁNA</option>
              </select>
            </div>
          </div>

          {/* MODELS LIST */}
          <div className="space-y-3">
            {filteredModels.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border transition-all ${
                  m.enabled
                    ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    : 'bg-slate-950/60 border-slate-900 opacity-70'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`p-2.5 rounded-xl border mt-0.5 ${
                        m.enabled
                          ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
                          : 'bg-slate-800 text-slate-500 border-slate-700'
                      }`}
                    >
                      <Cpu className="w-5 h-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-bold text-sm text-slate-100">{m.displayName}</h4>
                        <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded-md border border-slate-700">
                          {m.modelName}
                        </span>
                        <span className="text-[10px] bg-slate-800/80 text-indigo-300 px-2 py-0.5 rounded-md font-medium">
                          {m.providerName}
                        </span>
                      </div>

                      {/* BADGES ROW */}
                      <div className="flex items-center gap-2 mt-2 flex-wrap text-[10px]">
                        {!m.enabled && (
                          <span className="px-2 py-0.5 rounded-md font-extrabold uppercase bg-rose-500/20 text-rose-300 border border-rose-500/40">
                            VYPNUTO (Non-Routable)
                          </span>
                        )}

                        {(m.displayName.includes('(Discovered)') || m.notes?.includes('Dynamicky objeveno')) && (
                          <span className="px-2 py-0.5 rounded-md font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" /> Discovered Model
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded-md font-bold uppercase ${
                            m.lifecycleStatus.includes('FREE')
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : m.lifecycleStatus === 'PAID'
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {m.lifecycleStatus}
                        </span>

                        {/* Legal Data Policy Badge */}
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold flex items-center gap-1 ${
                            m.legalDataAllowed
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {m.legalDataAllowed ? (
                            <>
                              <ShieldCheck className="w-3 h-3" /> Právní Data OK
                            </>
                          ) : (
                            <>
                              <ShieldAlert className="w-3 h-3" /> Právní Data Zakázána
                            </>
                          )}
                        </span>

                        {/* Priorities Badges */}
                        <span className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded-md font-mono">
                          Routing Priority: <strong className="text-indigo-300">{m.routingPriority}</strong>
                        </span>
                        <span className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded-md font-mono">
                          Fallback Priority: <strong className="text-amber-300">{m.fallbackPriority}</strong>
                        </span>

                        {/* Pricing Badge */}
                        <span className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded-md font-mono">
                          Cena: {m.inputPricePer1M === null || m.outputPricePer1M === null ? 'neuvedena' : `$${m.inputPricePer1M} / $${m.outputPricePer1M} za 1M tokenů`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ACTIONS & CONTROLS */}
                  <div className="flex items-center gap-2 self-end md:self-auto">
                    <button
                      onClick={() => openEditModel(m)}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition-all"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Konfigurovat
                    </button>

                    <button
                      onClick={() => handleToggleModel(m)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all ${
                        m.enabled
                          ? 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30'
                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {m.enabled ? 'Zakázat Model' : 'Povolit Model'}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {filteredModels.length === 0 && (
              <div className="text-center p-8 bg-slate-900/40 rounded-2xl border border-slate-800 text-slate-400 text-sm">
                Žádný AI model neodpovídá zvoleným filtrům.
              </div>
            )}
          </div>
        </div>
    </>
  );
};
