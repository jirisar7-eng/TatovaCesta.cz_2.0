import React from 'react';
import { Calendar, RefreshCw, Search } from 'lucide-react';
import { formatDate, renderValidityBadge } from './helpers';
import type { StateLawsState } from './useStateLaws';

// MODE 2: DATE PICKER & WIDGET
export const DateWordingPanel: React.FC<{ stateLaws: StateLawsState }> = ({ stateLaws }) => {
  const {
    targetDate,
    setTargetDate,
    fetchWordingAtDate,
    dateWordingLoading,
    dateWordingError,
    dateWordingResult,
  } = stateLaws;

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-blue-900" />
            <span>Výběr referenčního data pro zobrazení tehdejšího znění</span>
          </h4>
          <p className="text-xs text-slate-500">
            Zvolte libovolné datum v minulosti nebo přítomnosti pro načtení dobového znění předpisu účinného k tomuto dni.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="px-3 py-2 text-xs bg-white rounded-xl border border-slate-300 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
          />
          <button
            onClick={() => fetchWordingAtDate(targetDate)}
            disabled={dateWordingLoading}
            className="px-4 py-2 bg-blue-900 text-white text-xs font-bold rounded-xl hover:bg-blue-950 transition-all flex items-center gap-1.5 disabled:opacity-50 shadow-sm cursor-pointer"
          >
            {dateWordingLoading ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Search className="w-3.5 h-3.5" />
            )}
            <span>Načíst znění k datu</span>
          </button>
        </div>
      </div>

      {/* Fail-closed Notice if date wording failed or not found */}
      {dateWordingError && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl text-amber-950 text-xs space-y-1">
          <strong className="font-bold">Znění k datu nebylo nalezeno</strong>
          <p>{dateWordingError}</p>
        </div>
      )}

      {dateWordingResult && (
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Stav k {formatDate(dateWordingResult.requestedDate)}:</span>
            {renderValidityBadge(dateWordingResult.validity)}
            {dateWordingResult.version && (
              <span className="font-bold text-slate-800">
                Verze: {dateWordingResult.version.versionNumber}
              </span>
            )}
          </div>
          {dateWordingResult.version?.effectiveFrom && (
            <span className="text-slate-500">
              Účinnost verze: {formatDate(dateWordingResult.version.effectiveFrom)} {dateWordingResult.version.effectiveTo ? `– ${formatDate(dateWordingResult.version.effectiveTo)}` : ' (doposud)'}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
