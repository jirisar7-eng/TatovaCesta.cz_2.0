import React from 'react';
import { CheckCircle2, Clock, Calendar, Lightbulb, AlertTriangle, Archive, Plus, RefreshCw, Layers } from 'lucide-react';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'overview' | 'loading' | 'fetchData' | 'setIsCreateModalOpen'>;

export const HeaderSection: React.FC<Props> = ({ overview, loading, fetchData, setIsCreateModalOpen }) => {
  return (
    <>
      {/* Top Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-900 text-white flex items-center justify-center shadow-xs shrink-0">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  Obsah & Projekt – Control Center
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  VERZE 2.0.2
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                Centrální přehled stavu portálu k 19. 12. 2026: evidovaný obsah, historická doporučení z auditů, roadmapa a interní projektový backlog.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center">
            <button
              onClick={fetchData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Aktualizovat data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-900' : ''}`} />
              Obnovit
            </button>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nový úkol / nápad
            </button>
          </div>
        </div>

        {/* 6 Unified Status Badges Ribbon */}
        {overview && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-100">
            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">HOTOVO</div>
                <div className="text-xl font-black text-emerald-950 mt-0.5">{overview.counts.DONE}</div>
              </div>
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">ROZPRACOVÁNO</div>
                <div className="text-xl font-black text-amber-950 mt-0.5">{overview.counts.IN_PROGRESS}</div>
              </div>
              <Clock className="w-5 h-5 text-amber-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">PLÁNOVÁNO</div>
                <div className="text-xl font-black text-blue-950 mt-0.5">{overview.counts.PLANNED}</div>
              </div>
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/80 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">NÁPAD</div>
                <div className="text-xl font-black text-purple-950 mt-0.5">{overview.counts.IDEA}</div>
              </div>
              <Lightbulb className="w-5 h-5 text-purple-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200/80 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-rose-800 uppercase tracking-wider">BLOKOVÁNO</div>
                <div className="text-xl font-black text-rose-950 mt-0.5">{overview.counts.BLOCKED}</div>
              </div>
              <AlertTriangle className="w-5 h-5 text-rose-600" />
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">ARCHIV</div>
                <div className="text-xl font-black text-slate-900 mt-0.5">{overview.counts.ARCHIVED}</div>
              </div>
              <Archive className="w-5 h-5 text-slate-500" />
            </div>
          </div>
        )}
      </div>
    </>
  );
};
