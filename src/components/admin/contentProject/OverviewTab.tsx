import React from 'react';
import { ShieldCheck, TrendingUp, Database, FolderGit2, Compass } from 'lucide-react';
import { getStatusBadge, getPriorityBadge } from './badges';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab' | 'overview'>;

export const OverviewTab: React.FC<Props> = ({ activeSubTab, overview }) => {
  return (
    <>
      {/* SUB-TAB 1: PREHLED & METRIKY */}
      {activeSubTab === 'overview' && overview && (
        <div className="space-y-6">
          {/* Key Summary Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Obsah portálu
                </span>
                <span className="w-8 h-8 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center">
                  <Compass className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {overview.totalVerifiedPages} / {overview.totalContentItems}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Evidované moduly a rozcestníky v katalogu; stav ověření je u každé položky zvlášť.
              </p>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${(overview.totalVerifiedPages / overview.totalContentItems) * 100}%` }}
                />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Auditní doporučení
                </span>
                <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {overview.resolvedRecommendations} / {overview.totalRecommendations}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Historická doporučení z auditních fází 13–18; aktuální nálezy jsou v záložce Co máme vs. Co chybí.
              </p>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
                <div
                  className="bg-blue-900 h-full rounded-full transition-all duration-500"
                  style={{ width: `${(overview.resolvedRecommendations / overview.totalRecommendations) * 100}%` }}
                />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Dokončené Fáze
                </span>
                <span className="w-8 h-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <FolderGit2 className="w-4 h-4" />
                </span>
              </div>
              <div className="text-2xl font-black text-slate-900">
                {overview.completedPhasesCount} / {overview.totalPhasesCount}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Historické vývojové fáze evidované v katalogu; portál dál běží ve verzi 2.0.2.
              </p>
              <div className="w-full bg-slate-100 h-2 rounded-full mt-4 overflow-hidden">
                <div
                  className="bg-purple-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${(overview.completedPhasesCount / overview.totalPhasesCount) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* Quick Domain Metrics & Architecture Invariants */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-blue-900" />
                Datové zdroje a jejich pravdivý stav
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Rejstřík OSPOD (ORP pracoviště)</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    registr se stránkováním, data u zdroje k vyčištění
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Soudní rejstřík (Okresní & Krajské soudy)</span>
                  <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    součást registru subjektů
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Kalkulačka výživného</span>
                  <span className="font-mono font-bold text-blue-900 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                    Orientační, doporučující tabulky MS ČR
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Konektor e-Sbírka / MV ČR</span>
                  <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
                    konektor, stav v administraci Právo & Státní data
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-700" />
                Nedávno evidované úkoly a nápady
              </h3>
              <div className="space-y-2">
                {overview.recentTickets.slice(0, 4).map((ticket) => {
                  const sBadge = getStatusBadge(ticket.status);
                  const pBadge = getPriorityBadge(ticket.priority);
                  return (
                    <div
                      key={ticket.id}
                      className="p-3 rounded-2xl border border-slate-100 hover:border-slate-300 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{ticket.title}</div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                          <span>{ticket.category}</span>
                          <span>•</span>
                          <span>{ticket.assignedToName}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${pBadge.color}`}>
                          {pBadge.label}
                        </span>
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${sBadge.bg}`}>
                          {sBadge.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
