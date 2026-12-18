import React from 'react';
import { ArrowLeft, Calendar, CheckCircle2, History } from 'lucide-react';
import { formatDate, formatDateTime, renderValidityBadge } from './helpers';
import type { LegalAct } from './types';
import type { StateLawsState } from './useStateLaws';
import { DateWordingPanel } from './DateWordingPanel';
import { HistoryTimeline } from './HistoryTimeline';
import { SectionsBrowser } from './SectionsBrowser';

interface LawDetailViewProps {
  stateLaws: StateLawsState;
  selectedLaw: LegalAct;
}

// --- VIEW 2: SINGLE LAW DETAILS & SECTION BROWSER ---
export const LawDetailView: React.FC<LawDetailViewProps> = ({ stateLaws, selectedLaw }) => {
  const {
    setSelectedLawCode,
    wordingMode,
    handleModeChange,
    selectedHistoricalVersion,
    dateWordingResult,
  } = stateLaws;

  return (
    <div className="space-y-6">
      {/* Detailed View Navigation */}
      <button
        onClick={() => setSelectedLawCode(null)}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-all cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Zpět na přehled zákonů</span>
      </button>

      {/* Detailed Header Banner */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-black text-blue-950 px-2.5 py-1 bg-blue-50 rounded-lg border border-blue-100">
              Sbírka zákonů ČR • č. {selectedLaw.actCode} Sb.
            </span>
            {renderValidityBadge(selectedLaw.validityStatus || selectedLaw.status)}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
            {selectedLaw.title}
          </h2>
          {selectedLaw.shortTitle && (
            <p className="text-xs text-slate-500">
              Zažitá zkratka: <strong className="text-slate-700 font-bold">{selectedLaw.shortTitle}</strong>
            </p>
          )}
        </div>

        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/60 text-[11px] text-slate-600 space-y-2">
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span>Účinnost od:</span>
            <strong className="text-slate-900">{formatDate(selectedLaw.effectiveFrom)}</strong>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span>Účinnost do:</span>
            <strong className="text-slate-900">{selectedLaw.effectiveTo ? formatDate(selectedLaw.effectiveTo) : 'doposud platný'}</strong>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span>Vyhlášeno ve Sbírce:</span>
            <strong className="text-slate-900">{formatDate(selectedLaw.promulgationDate)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Poslední synchronizace:</span>
            <strong className="text-slate-900">{formatDateTime(selectedLaw.lastSyncedAt)}</strong>
          </div>
        </div>
      </div>

      {/* 3-WAY VIEW SWITCHER BAR */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-sm flex flex-col sm:flex-row gap-2">
        <button
          onClick={() => handleModeChange('current')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            wordingMode === 'current'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Aktuální znění (platné dnes)</span>
        </button>

        <button
          onClick={() => handleModeChange('date')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            wordingMode === 'date'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Calendar className="w-4 h-4 shrink-0" />
          <span>Znění k vybranému datu</span>
        </button>

        <button
          onClick={() => handleModeChange('history')}
          className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
            wordingMode === 'history'
              ? 'bg-blue-900 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <History className="w-4 h-4 shrink-0" />
          <span>Historie znění ({selectedLaw.versions?.length || 1})</span>
        </button>
      </div>

      {wordingMode === 'date' && <DateWordingPanel stateLaws={stateLaws} />}

      {wordingMode === 'history' && !selectedHistoricalVersion && (
        <HistoryTimeline stateLaws={stateLaws} selectedLaw={selectedLaw} />
      )}

      {(wordingMode === 'current' || (wordingMode === 'date' && dateWordingResult) || (wordingMode === 'history' && selectedHistoricalVersion)) && (
        <SectionsBrowser stateLaws={stateLaws} selectedLaw={selectedLaw} />
      )}
    </div>
  );
};
