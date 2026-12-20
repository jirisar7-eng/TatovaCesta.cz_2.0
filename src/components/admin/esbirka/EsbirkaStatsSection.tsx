import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Gauge,
  Layers,
} from 'lucide-react';
import type { EsbirkaAdminPanelState } from './useEsbirkaAdminPanel';

export const EsbirkaStatsSection: React.FC<{ esbirka: EsbirkaAdminPanelState }> = ({ esbirka }) => {
  const {
    selectedLawCode,
    activeSubTab,
    stats,
  } = esbirka;
  return (
    <>
      {/* 4. STATISTICS DASHBOARD */}
      {activeSubTab === 'stats' && !selectedLawCode && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <Gauge className="w-4 h-4 text-emerald-500" /> Analytické statistiky synchronizace
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Úspěšnost synchronizací</span>
                <span className={`text-3xl font-black ${stats.successRate === null ? 'text-slate-500' : stats.successRate >= 90 ? 'text-emerald-600' : stats.successRate >= 70 ? 'text-amber-500' : 'text-rose-600'}`}>{stats.successRate === null ? '—' : `${stats.successRate} %`}</span>
                <p className="text-[10px] text-slate-500 mt-2">{stats.successRate === null ? 'Zatím žádná zaznamenaná synchronizace' : 'Včetně úspěšných bez změn a přeskočení'}</p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Celkem spuštění</span>
                <span className="text-3xl font-black text-slate-800">{stats.total}</span>
                <p className="text-[10px] text-slate-500 mt-2">Zaznamenáno v auditní tabulce</p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Úspěšné novely / stažení</span>
                <span className="text-3xl font-black text-emerald-600">{stats.success}</span>
                <p className="text-[10px] text-slate-500 mt-2">Zapsáno nových/změněných verzí</p>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Selhání / Blokování</span>
                <span className="text-3xl font-black text-rose-600">{stats.failed}</span>
                <p className="text-[10px] text-slate-500 mt-2">Selhání sítě, rate limit nebo quota</p>
              </div>

            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <Layers className="w-4 h-4 text-emerald-500" /> Analýza chyb a limitů (Failures & Quota Limits Summary)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-700 leading-relaxed">
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <h4 className="font-bold text-slate-800 uppercase text-[10px] tracking-wider flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-rose-500" /> Blokování kvót a limitů</h4>
                <p>
                  Pokud se ve statistice vyskytují selhání typu <code className="bg-rose-50 px-1 py-0.5 rounded text-rose-700">RATE_LIMITED</code> nebo <code className="bg-rose-50 px-1 py-0.5 rounded text-rose-700">QUOTA_EXCEEDED</code>, znamená to, že se administrátor nebo automatické skripty pokusili spustit synchronizaci častěji než je povoleno:
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-600 pl-2">
                  <li><strong>Maximálně 5 volání za den</strong> (kalendářní den UTC).</li>
                  <li><strong>Minimální prodleva 1 sekunda</strong> mezi requesty.</li>
                  <li><strong>Maximálně 1 současné API připojení</strong>.</li>
                </ul>
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <h4 className="font-bold text-slate-800 uppercase text-[10px] tracking-wider flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Integrita lokálního úložiště</h4>
                <p>
                  Všechna klientská rozhraní a vyhledávací moduly pro veřejný portál čtou data <strong>výhradně z lokální databáze (PostgreSQL)</strong>.
                </p>
                <p className="text-slate-600 text-[11px]">
                  Tím je zaručeno, že běžný provoz portálu negeneruje žádné externí dotazy na ministerstvo, což zajišťuje maximální odezvu systému (rychlost) a eliminuje riziko vyčerpání kvót naší aplikace.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
