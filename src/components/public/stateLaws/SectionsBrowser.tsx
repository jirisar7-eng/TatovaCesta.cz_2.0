import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Info,
  Scale,
  Search,
} from 'lucide-react';
import { formatDate } from './helpers';
import type { LegalAct } from './types';
import type { StateLawsState } from './useStateLaws';

interface SectionsBrowserProps {
  stateLaws: StateLawsState;
  selectedLaw: LegalAct;
}

// SECTIONS BROWSER
export const SectionsBrowser: React.FC<SectionsBrowserProps> = ({ stateLaws, selectedLaw }) => {
  const {
    wordingMode,
    selectedHistoricalVersion,
    setSelectedHistoricalVersion,
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
    categories,
    filteredSections,
    getSectionCategory,
    handleCopyCitation,
    copiedId,
  } = stateLaws;

  return (
    <div className="space-y-6">
      {/* Historical Warning Banner if inspecting historical version */}
      {wordingMode === 'history' && selectedHistoricalVersion && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-2xl flex items-center justify-between gap-4 text-amber-950">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs space-y-0.5">
              <strong className="font-bold">Prohlížíte historické znění verze {selectedHistoricalVersion.versionNumber}</strong>
              <p className="text-[11px] text-amber-800">
                Účinnost od {formatDate(selectedHistoricalVersion.effectiveFrom)} {selectedHistoricalVersion.effectiveTo ? `do ${formatDate(selectedHistoricalVersion.effectiveTo)}` : ''}.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedHistoricalVersion(null)}
            className="px-3 py-1.5 bg-amber-200/80 text-amber-950 text-xs font-bold rounded-lg hover:bg-amber-300 transition-all shrink-0 cursor-pointer"
          >
            Zavřít náhled verze
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="relative md:col-span-2">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Hledat v paragrafu, textu ustanovení či výkladu..."
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-medium text-slate-800"
          />
        </div>

        <div className="relative">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-slate-50 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition-all font-bold text-slate-700 cursor-pointer"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Sections List */}
      <div className="space-y-6">
        {filteredSections.map((sec, idx) => (
          <div
            key={sec.id || `sec-${idx}`}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
          >
            {/* Section Header */}
            <div className="bg-slate-50/80 px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-blue-900 text-white font-black text-xs rounded-lg shadow-sm">
                  {sec.sectionNumber}
                </span>
                <h3 className="text-sm font-black text-slate-900">
                  {sec.title || `Ustanovení zákona č. ${selectedLaw.actCode} Sb.`}
                </h3>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                {sec.isKeySection && (
                  <span className="px-2 py-0.5 bg-rose-50 text-rose-800 border border-rose-100 text-[10px] font-bold rounded">
                    Klíčový paragraf
                  </span>
                )}
                <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded">
                  {getSectionCategory(sec.sectionNumber)}
                </span>
                <button
                  onClick={() => handleCopyCitation(sec, wordingMode !== 'current', selectedHistoricalVersion?.versionNumber)}
                  className="flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 rounded text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition-all shadow-sm cursor-pointer"
                >
                  {copiedId === (sec.id || sec.sectionNumber) ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700 text-[10px]">Zkopírováno</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-500" />
                      <span>Kopírovat citaci</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Section Body */}
            <div className="p-6 space-y-4">
              {/* Official Content */}
              <div className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono leading-relaxed border border-slate-800">
                „{sec.content}“
              </div>

              {/* Practical Note for Fathers */}
              {sec.practicalNote && (
                <div className="bg-amber-50/50 border-l-4 border-amber-500 p-4 rounded-r-xl space-y-1">
                  <span className="text-xs font-bold text-amber-900 flex items-center gap-1">
                    <Info className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    Výklad a lidský překlad pro opatrovnickou praxi:
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed pl-4.5">
                    {sec.practicalNote}
                  </p>
                </div>
              )}

              {/* Court Relevance */}
              {sec.courtRelevance && (
                <div className="bg-blue-50/40 border border-blue-200/60 p-4 rounded-xl space-y-1">
                  <span className="text-xs font-bold text-blue-900 flex items-center gap-1">
                    <Scale className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                    Jak paragraf efektivně uplatnit u soudu:
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed pl-4.5">
                    {sec.courtRelevance}
                  </p>
                </div>
              )}
            </div>
          </div>
        ))}

        {filteredSections.length === 0 && (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">Paragraf nebyl nalezen</h3>
            <p className="text-xs text-slate-500">Zkuste upřesnit vyhledávací text nebo změnit kategorii předpisu.</p>
          </div>
        )}
      </div>
    </div>
  );
};
