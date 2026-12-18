import React from 'react';
import { Search, ExternalLink, ShieldCheck } from 'lucide-react';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab' | 'searchQuery' | 'setSearchQuery' | 'filteredContent'> & { onNavigate?: (path: string) => void };

export const ContentTab: React.FC<Props> = ({ activeSubTab, searchQuery, setSearchQuery, filteredContent, onNavigate }) => {
  return (
    <>
      {/* SUB-TAB 2: EVIDENCE OBSAHU PORTALU */}
      {activeSubTab === 'content' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Hledat modul, stránku nebo nástroj..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-900"
              />
            </div>
            <span className="text-xs font-bold text-slate-500 self-end sm:self-center">
              Zobrazeno {filteredContent.length} položek obsahu
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredContent.map((item) => (
              <div
                key={item.id}
                className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs hover:border-blue-900/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                        {item.categoryLabel}
                      </span>
                      <h3 className="text-sm font-extrabold text-slate-900 mt-1.5">{item.title}</h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                      100% HOTOVO
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">{item.description}</p>

                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-700 uppercase">Klíčové funkce:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {item.features.map((f, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 font-medium"
                        >
                          ✓ {f}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {item.auditVerification}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Datový zdroj: <strong>{item.dataSourceLabel}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">{item.path}</span>
                  <button
                    onClick={() => {
                      if (onNavigate) onNavigate(item.path);
                      else window.location.href = item.path;
                    }}
                    className="text-xs font-bold text-blue-900 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    Otevřít <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
