import React from 'react';
import { Folder, Backpack, BookOpen } from 'lucide-react';
import type { CoParentState } from './useCoParent';

export const DocumentsItemsDailySection: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, space } = cp;
  return (
    <>
      {/* TAB 8: DOCUMENTS */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Folder className="w-5 h-5 text-blue-900" />
            Dokumentový trezor pro děti
          </h2>
          <p className="text-xs text-slate-600">Zde jsou uložena rodná listy, soudní rozhodnutí a lékařské zprávy.</p>
          <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
            <Folder className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-800">Žádné dokumenty v trezoru</p>
          </div>
        </div>
      )}

      {/* TAB 9: ITEMS */}
      {activeTab === 'items' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Backpack className="w-5 h-5 text-blue-900" />
            Sledování věcí dítěte (Batůžek, oblečení, hračky)
          </h2>
          <p className="text-xs text-slate-600">Přehled toho, kde se nachází důležité věci při předávání dětí.</p>
        </div>
      )}

      {/* TAB 10: DAILY */}
      {activeTab === 'daily' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-900" />
            Denní záznamy o stavu dětí
          </h2>
          <p className="text-xs text-slate-600">Nálada, spánek, školní úkoly a zdravotní stav sdílený mezi rodiči.</p>
        </div>
      )}
    </>
  );
};
