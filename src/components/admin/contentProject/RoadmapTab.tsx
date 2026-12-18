import React from 'react';
import { Check } from 'lucide-react';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab' | 'phases'>;

export const RoadmapTab: React.FC<Props> = ({ activeSubTab, phases }) => {
  return (
    <>
      {/* SUB-TAB 6: ROADMAPA & FÁZE */}
      {activeSubTab === 'roadmap' && (
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900 mb-1">
              Historie fází a projektová roadmapa (Fáze 1 až 19+)
            </h2>
            <p className="text-xs text-slate-600 mb-6 leading-relaxed">
              Všechny dosud realizované a plánované etapy vývoje s přímým odkazem na auditní reporty v docs/audit/.
            </p>

            <div className="relative border-l-2 border-slate-200 pl-6 ml-3 space-y-8">
              {phases.map((phase, idx) => (
                <div key={phase.phaseId} className="relative">
                  <div
                    className={`absolute -left-[31px] top-0 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center ${
                      phase.status === 'DONE'
                        ? 'bg-emerald-600 text-white'
                        : phase.status === 'IN_PROGRESS'
                        ? 'bg-amber-500 text-white animate-pulse'
                        : 'bg-slate-300 text-slate-600'
                    }`}
                  >
                    {phase.status === 'DONE' && <Check className="w-3 h-3" />}
                  </div>

                  <div className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200/90 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-900 text-white">
                          FÁZE {phase.phaseNumber}
                        </span>
                        <h4 className="text-xs font-extrabold text-slate-900">{phase.title}</h4>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">{phase.date}</span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{phase.description}</p>

                    <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap gap-1.5">
                        {phase.keyDeliverables.map((del, dIdx) => (
                          <span
                            key={dIdx}
                            className="bg-white px-2 py-0.5 rounded-md border border-slate-200 text-slate-700 text-[10px] font-medium"
                          >
                            ✓ {del}
                          </span>
                        ))}
                      </div>

                      <span className="font-mono text-[10px] text-blue-900 font-bold">
                        📄 {phase.auditReport}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
