import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  RefreshCw,
} from 'lucide-react';
import type { StateLawsState } from './useStateLaws';

// --- VIEW 3: P4 LEGISLATIVE BILLS (SNĚMOVNÍ TISKY) ---
export const LegislativeBillsView: React.FC<{ stateLaws: StateLawsState }> = ({ stateLaws }) => {
  const { billsData, billsLoading } = stateLaws;

  return (
    <div className="space-y-8">
      <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-blue-950 rounded-3xl p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-semibold">
            <FileText className="w-3.5 h-3.5" />
            <span>Sněmovní tisky & Projednávané novely (e-Legislativa)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            Legislativní Návrhy & Sněmovní Tisky
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Sledování projednávaných poslaneckých a vládních návrhů zákonů v oblasti rodinného práva, péče o děti a výživného. Přímé napojení na e-Legislativu a Sněmovní tisky PČR.
          </p>

          <div className="pt-2 flex items-center gap-2 flex-wrap text-xs">
            <span className="font-bold text-slate-200 bg-white/10 px-3 py-1 rounded-full border border-white/20">
              Zdroj: Sněmovní tisky / e-Legislativa api.e-sbirka.gov.cz
            </span>
            {billsData?.success && billsData.recordsCount > 0 ? (
              <span className="font-bold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Dostupné (Aktualizováno: {new Date(billsData.fetchedAt).toLocaleDateString('cs-CZ')})</span>
              </span>
            ) : (
              <span className="font-bold px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Momentálně nedostupné z oficiálního rozhraní</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {billsLoading ? (
        <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-indigo-900" />
          <span>Načítám legislativní návrhy z e-Legislativy...</span>
        </div>
      ) : billsData?.success && billsData.data.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {billsData.data.map((bill) => (
            <div key={bill.id} className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-black text-indigo-950 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100">
                    {bill.billNumber}
                  </span>
                  <span className="font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 text-[10px]">
                    {bill.status}
                  </span>
                </div>

                <h3 className="text-base font-black text-slate-900">{bill.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{bill.summary}</p>

                <div className="pt-2 space-y-1.5 text-[11px] text-slate-500 border-t border-slate-100">
                  <div>Předkladatel: <strong className="text-slate-800">{bill.proposedBy}</strong></div>
                  <div>Předloženo: <strong className="text-slate-800">{bill.submittedAt}</strong></div>
                  <div>Dotčený zákon: <strong className="text-indigo-900">{(bill.actCodeAffected || bill.relatedActCode) ? `č. ${bill.actCodeAffected || bill.relatedActCode} Sb.` : 'Neuvedeno'}</strong></div>
                  {bill.lifeSituation && (
                    <div>
                      Životní situace: <strong className="text-blue-900 font-bold">{bill.lifeSituation}</strong>
                    </div>
                  )}
                </div>
              </div>

              {(bill.sourceUri || bill.sourceUrl) && (
                <a
                  href={bill.sourceUri || bill.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 bg-indigo-900 text-white font-bold rounded-xl text-xs hover:bg-indigo-950 transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-4"
                >
                  <span>Zobrazit sněmovní tisk na psp.cz</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 text-center text-xs text-rose-950 space-y-2">
          <AlertTriangle className="w-8 h-8 text-rose-600 mx-auto" />
          <strong className="font-bold block text-sm">Legislativní návrhy momentálně nejsou dostupné</strong>
          <p className="text-rose-800 max-w-md mx-auto">
            Upstream rozhraní e-Legislativy nepředalo žádné aktivní návrhy. V souladu s pravidly nebyly zobrazeny žádné náhradní údaje.
          </p>
        </div>
      )}
    </div>
  );
};
