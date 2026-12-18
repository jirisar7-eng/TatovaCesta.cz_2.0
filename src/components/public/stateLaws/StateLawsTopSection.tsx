import React from 'react';
import { AlertTriangle, BookOpen, FileCode } from 'lucide-react';
import type { StateLawsState } from './useStateLaws';

export const StateLawsTopSection: React.FC<{ stateLaws: StateLawsState }> = ({ stateLaws }) => {
  const { errorMessage, selectedLaw, activePortalTab, setActivePortalTab } = stateLaws;

  return (
    <>
      {/* Global Error Banner (Fail-Closed) */}
      {errorMessage && !selectedLaw && (
        <div className="bg-rose-50 border-l-4 border-rose-500 p-4 rounded-r-2xl text-rose-950 flex items-start gap-3 shadow-sm">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <strong className="font-bold">Chyba při komunikaci s repozitářem právních předpisů</strong>
            <p>{errorMessage}</p>
            <p className="text-[11px] text-rose-700">Podle bezpečnostního principu Fail-Closed systém negeneruje náhradní obsah.</p>
          </div>
        </div>
      )}

      {/* Primary Navigation Tabs: Active Laws vs Legislative Proposals (P4) */}
      {!selectedLaw && (
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          <button
            onClick={() => setActivePortalTab('laws')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activePortalTab === 'laws'
                ? 'bg-blue-950 text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4 text-blue-400" />
            <span>Platné e-Zákony (e-Sbírka)</span>
          </button>

          <button
            onClick={() => setActivePortalTab('bills')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activePortalTab === 'bills'
                ? 'bg-blue-950 text-white shadow-md'
                : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <FileCode className="w-4 h-4 text-indigo-400" />
            <span>P4 – Sněmovní tisky & Legislativní návrhy</span>
          </button>
        </div>
      )}
    </>
  );
};
