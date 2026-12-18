import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const DocumentHeader: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { contractId, timestamp } = agreement;

  return (
    <>
          {/* Official Document Stamp Header */}
          <div className="border-b-2 border-slate-900 pb-6 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-blue-900 font-black text-lg tracking-tight">
                <ShieldCheck className="w-6 h-6 text-blue-600 shrink-0" />
                <span>TÁTA MÁ PRÁVO / SYNTHESIS OS</span>
              </div>
              <div className="text-xs font-mono font-bold bg-slate-100 px-3 py-1 rounded-lg border border-slate-300 text-slate-700 self-start sm:self-auto">
                ID SMLOUVY: <span className="text-blue-900">{contractId}</span>
              </div>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight uppercase leading-snug">
              DOHODA O DOBROVOLNÉ SPOLUPRÁCI, MLČENLIVOSTI, OCHRANĚ INFORMACÍ, LICENCI K VÝSTUPŮM A PRAVIDLECH PRÁCE S OSOBNÍMI ÚDAJI
            </h1>

            <div className="flex flex-wrap items-center justify-between text-xs text-slate-600 font-mono gap-2 pt-1 border-t border-slate-200">
              <span>Elektronická e-Smlouva projektu Táta má právo / Synthesis OS</span>
              <span>Verze dokumentu: <strong>1.0</strong></span>
              <span>Datum a čas uzavření: <strong>{timestamp}</strong></span>
            </div>
          </div>
    </>
  );
};
