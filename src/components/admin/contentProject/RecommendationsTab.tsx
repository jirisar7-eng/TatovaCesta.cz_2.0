import React from 'react';
import { Search } from 'lucide-react';
import { getStatusBadge, getPriorityBadge } from './badges';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab' | 'searchQuery' | 'setSearchQuery' | 'filteredRecs'>;

export const RecommendationsTab: React.FC<Props> = ({ activeSubTab, searchQuery, setSearchQuery, filteredRecs }) => {
  return (
    <>
      {/* SUB-TAB 4: DOPORUČENÍ Z AUDITŮ */}
      {activeSubTab === 'recommendations' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Hledat v doporučeních z auditů..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-900"
              />
            </div>
            <span className="text-xs font-bold text-slate-500 self-end sm:self-center">
              Zobrazeno {filteredRecs.length} doporučení
            </span>
          </div>

          <div className="space-y-3">
            {filteredRecs.map((rec) => {
              const sBadge = getStatusBadge(rec.status);
              const pBadge = getPriorityBadge(rec.priority);
              return (
                <div
                  key={rec.id}
                  className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs hover:border-blue-900/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                        {rec.phase}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${pBadge.color}`}>
                        {pBadge.label}
                      </span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${sBadge.bg}`}>
                        {sBadge.label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Modul: {rec.targetModule}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900">{rec.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">{rec.description}</p>

                    {rec.resolutionNotes && (
                      <div className="text-[11px] text-emerald-800 bg-emerald-50/60 p-2 rounded-xl border border-emerald-100 font-medium mt-1">
                        <strong>Stav řešení:</strong> {rec.resolutionNotes}
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-mono text-slate-400 block mb-1">
                      {rec.auditFileName}
                    </span>
                    {rec.implementedInPhase && (
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                        Implementováno: {rec.implementedInPhase}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
