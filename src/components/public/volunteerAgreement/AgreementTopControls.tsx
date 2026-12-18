import React from 'react';
import { ShieldCheck, Printer, ArrowLeft } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const AgreementTopControls: React.FC<{ agreement: VolunteerAgreementState; onNavigate?: (path: string) => void }> = ({ agreement, onNavigate }) => {
  const { handlePrint } = agreement;

  return (
    <>
        {/* Top Header Controls (Hidden during print) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
          <button
            onClick={() => onNavigate?.('/')}
            className="text-xs font-bold text-slate-600 hover:text-blue-900 flex items-center gap-1.5 transition-colors self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            Zpět na hlavní portál
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold flex items-center gap-2 shadow-xs transition-all"
            >
              <Printer className="w-4 h-4 text-slate-600" />
              <span>Vytisknout / Uložit PDF</span>
            </button>
            <span className="px-3 py-1.5 rounded-xl bg-blue-100 text-blue-900 font-mono text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-700" />
              <span>e-Smlouva v1.0</span>
            </span>
          </div>
        </div>
    </>
  );
};
