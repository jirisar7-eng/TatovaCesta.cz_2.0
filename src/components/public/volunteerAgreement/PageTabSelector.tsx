import React from 'react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const PageTabSelector: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { activePage, setActivePage } = agreement;

  return (
    <>
        {/* Page Tab Selector Controls (Hidden during print) */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-2xs print:hidden">
          <div className="flex flex-wrap gap-1 text-xs font-bold">
            <button
              onClick={() => setActivePage('all')}
              className={`px-3 py-2 rounded-xl transition-all ${
                activePage === 'all'
                  ? 'bg-blue-950 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              Kompletní e-Smlouva (Vše)
            </button>
            <button
              onClick={() => setActivePage(1)}
              className={`px-3 py-2 rounded-xl transition-all ${
                activePage === 1
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              STRANA 1/5
            </button>
            <button
              onClick={() => setActivePage(2)}
              className={`px-3 py-2 rounded-xl transition-all ${
                activePage === 2
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              STRANA 2/5
            </button>
            <button
              onClick={() => setActivePage(3)}
              className={`px-3 py-2 rounded-xl transition-all ${
                activePage === 3
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              STRANA 3/5
            </button>
            <button
              onClick={() => setActivePage(4)}
              className={`px-3 py-2 rounded-xl transition-all ${
                activePage === 4
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              STRANA 4/5
            </button>
            <button
              onClick={() => setActivePage(5)}
              className={`px-3 py-2 rounded-xl transition-all ${
                activePage === 5
                  ? 'bg-blue-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              STRANA 5/5
            </button>
          </div>

          <div className="text-[11px] text-slate-500 font-mono px-3">
            Stran zobrazeno: {activePage === 'all' ? '5 z 5' : `${activePage} z 5`}
          </div>
        </div>
    </>
  );
};
