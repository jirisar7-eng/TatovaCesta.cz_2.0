import React from 'react';
import { FolderOpen } from 'lucide-react';
import type { useMyCasePage } from './useMyCasePage';

type MyCasePageState = ReturnType<typeof useMyCasePage>;

type CreateCaseFormProps = Pick<
  MyCasePageState,
  | 'handleCreateCase'
  | 'setIsCreatingCase'
  | 'newCaseTitle'
  | 'setNewCaseTitle'
  | 'newCaseNumber'
  | 'setNewCaseNumber'
  | 'newCourt'
  | 'setNewCourt'
  | 'newCareType'
  | 'setNewCareType'
>;

export const CreateCaseForm: React.FC<CreateCaseFormProps> = ({
  handleCreateCase,
  setIsCreatingCase,
  newCaseTitle,
  setNewCaseTitle,
  newCaseNumber,
  setNewCaseNumber,
  newCourt,
  setNewCourt,
  newCareType,
  setNewCareType,
}) => {
  return (
    <form
      onSubmit={handleCreateCase}
      className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-blue-600 shadow-xl space-y-4 animate-in fade-in duration-200"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-blue-600" />
          Založit nový právní spis
        </h3>
        <button
          type="button"
          onClick={() => setIsCreatingCase(false)}
          className="text-slate-400 hover:text-slate-600 p-1"
        >
          ✕
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            Název spisu *
          </label>
          <input
            type="text"
            required
            value={newCaseTitle}
            onChange={(e) => setNewCaseTitle(e.target.value)}
            placeholder="např. Opatrovnické řízení o péči – syn Jakub"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            Spisová značka
          </label>
          <input
            type="text"
            value={newCaseNumber}
            onChange={(e) => setNewCaseNumber(e.target.value)}
            placeholder="např. 15 P 12/2026"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
            Příslušný soud
          </label>
          <input
            type="text"
            value={newCourt}
            onChange={(e) => setNewCourt(e.target.value)}
            placeholder="např. Obvodní soud pro Prahu 4"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Režim péče</label>
          <select value={newCareType} onChange={(e) => setNewCareType(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium">
            <option value="">Zatím nevyplněno</option>
            <option value="STRIDAVA">Střídavá péče</option>
            <option value="SPOLECNA">Společná péče</option>
            <option value="VYHRADNI_OTEC">Výhradní péče otce</option>
            <option value="VYHRADNI_MATKA">Péče matky s úpravou styku</option>
            <option value="UPRAVA_STYKU">Úprava styku</option>
            <option value="JINE">Jiné</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setIsCreatingCase(false)}
          className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Zrušit
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-xl bg-blue-900 text-white text-xs font-bold hover:bg-blue-800 cursor-pointer"
        >
          Vytvořit spis
        </button>
      </div>
    </form>
  );
};
