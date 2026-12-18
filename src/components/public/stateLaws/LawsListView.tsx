import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  History,
  Layers,
  Scale,
} from 'lucide-react';
import { formatDate, renderValidityBadge } from './helpers';
import type { StateLawsState } from './useStateLaws';

// --- VIEW 1: LAWS LIST VIEW ---
export const LawsListView: React.FC<{ stateLaws: StateLawsState }> = ({ stateLaws }) => {
  const { laws, loading, setSelectedLawCode } = stateLaws;

  return (
    <div className="space-y-8">
      {/* Header Jumbotron */}
      <div className="bg-gradient-to-br from-blue-950 via-slate-950 to-blue-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden border border-slate-800">
        <div className="absolute right-0 top-0 bottom-0 opacity-5 pointer-events-none flex items-center pr-10">
          <Scale className="w-96 h-96" />
        </div>
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-400/20 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Integrovaná e-Sbírka & e-Legislativa ČR</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
            Opatrovnické e-Zákony & Časová znění
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
            Přehled klíčových rodinněprávních kodexů synchronizovaných z oficiálního systému **e-Sbírka / e-Legislativa MV ČR**. Data jsou bezpečně uchovávána v lokální PostgreSQL databázi včetně historie všech novelizací a časových znění. Veřejný portál čte výhradně z lokálního úložiště v souladu se zásadou Fail-Closed.
          </p>
        </div>
      </div>

      {/* Laws Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {laws.map((act) => (
          <div
            key={act.id}
            className="bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-300 transition-all p-6 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-blue-900 px-2.5 py-1 bg-blue-50 rounded-lg border border-blue-100">
                  Zákon č. {act.actCode} Sb.
                </span>
                {renderValidityBadge(act.validityStatus || act.status)}
              </div>

              <h3 className="text-base font-black text-slate-900 leading-snug">
                {act.title}
              </h3>

              {act.shortTitle && (
                <p className="text-xs text-slate-500">
                  Zkratka: <strong className="text-slate-700 font-bold">{act.shortTitle}</strong>
                </p>
              )}

              <div className="grid grid-cols-2 gap-4 pt-2 text-[11px] text-slate-500">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Účinnost od: <strong>{formatDate(act.effectiveFrom)}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Vyhlášeno: <strong>{formatDate(act.promulgationDate)}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Paragrafů: <strong>{act.sectionsCount || act.sections?.length || 0}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>Časových znění: <strong>{act.versionsCount || act.versions?.length || 1}</strong></span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedLawCode(act.actCode)}
              className="w-full py-2.5 bg-blue-900 text-white font-bold rounded-xl text-xs hover:bg-blue-950 transition-all flex items-center justify-center gap-2 group shadow-sm cursor-pointer"
            >
              <span>Prohlížet aktuální i časová znění</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        ))}

        {laws.length === 0 && !loading && (
          <div className="col-span-1 md:col-span-2 bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-4">
            <BookOpen className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">V lokální databázi nejsou uloženy žádné předpisy</h3>
            <p className="text-xs text-slate-500">
              Data budou načtena při automatické synchronizaci e-Sbírky nebo spuštěním administrátorského synchronizačního procesu.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
