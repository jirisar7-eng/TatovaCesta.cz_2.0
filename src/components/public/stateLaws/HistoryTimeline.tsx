import React from 'react';
import { BookOpen } from 'lucide-react';
import { formatDate, renderValidityBadge } from './helpers';
import type { LegalAct } from './types';
import type { StateLawsState } from './useStateLaws';

interface HistoryTimelineProps {
  stateLaws: StateLawsState;
  selectedLaw: LegalAct;
}

// MODE 3: HISTORY LIST & TIMELINE
export const HistoryTimeline: React.FC<HistoryTimelineProps> = ({ stateLaws, selectedLaw }) => {
  const { setSelectedHistoricalVersion } = stateLaws;

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-6">
      <div className="space-y-1">
        <h3 className="text-base font-black text-slate-900">Kompletní historie verzí a časových znění</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Chronologický přehled všech novelizací a evidovaných verzí tohoto právního předpisu. Každá verze uchovává kompletní neměnný otisk paragrafů ze systému e-Sbírka.
        </p>
      </div>

      <div className="relative border-l border-slate-200 pl-6 ml-2 space-y-8">
        {selectedLaw.versions && selectedLaw.versions.length > 0 ? (
          selectedLaw.versions.map((ver) => (
            <div key={ver.id} className="relative space-y-2">
              {/* Bullet circle */}
              <div className="absolute -left-[31px] top-1.5 w-4.5 h-4.5 rounded-full border-4 bg-blue-900 border-blue-100" />

              <div className="flex items-center gap-2 flex-wrap">
                <strong className="text-xs font-bold text-slate-900">Verze {ver.versionNumber}</strong>
                {renderValidityBadge(ver.validityStatus || (ver.effectiveTo ? 'PAST' : 'CURRENT'))}
                <span className="text-[11px] text-slate-500">
                  (Účinná: {formatDate(ver.effectiveFrom)} {ver.effectiveTo ? `– ${formatDate(ver.effectiveTo)}` : ' doposud'})
                </span>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2 max-w-2xl">
                {ver.changeSummary && (
                  <p><strong>Popis novely:</strong> <em>{ver.changeSummary}</em></p>
                )}
                {ver.promulgationDate && (
                  <p className="text-[11px] text-slate-500">Vyhlášeno ve Sbírce: {formatDate(ver.promulgationDate)}</p>
                )}
                <p className="font-mono text-[10px] text-slate-400">HASH: {ver.contentHash?.substring(0, 32)}...</p>

                <button
                  onClick={() => setSelectedHistoricalVersion(ver)}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-all shadow-sm cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-blue-900" />
                  <span>Zobrazit znění této verze</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-xs text-slate-500">
            V databázi je pro tento předpis evidováno základní výchozí znění.
          </div>
        )}
      </div>
    </div>
  );
};
