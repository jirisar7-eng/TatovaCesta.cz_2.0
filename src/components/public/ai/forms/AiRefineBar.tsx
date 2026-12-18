import React from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { AiFormsState } from './useAiForms';

type AiRefineBarProps = Pick<AiFormsState, 'customPrompt' | 'setCustomPrompt' | 'loadingAi' | 'aiRefineError' | 'lastCustomPrompt' | 'handleAiRefine'>;

export const AiRefineBar: React.FC<AiRefineBarProps> = ({ customPrompt, setCustomPrompt, loadingAi, aiRefineError, lastCustomPrompt, handleAiRefine }) => (
  <>
    {/* AI Refine Prompt Bar */}
    <div className="bg-slate-900 text-white p-5 rounded-3xl space-y-3 shadow-sm border border-slate-800">
      <h4 className="font-bold text-xs flex items-center gap-1.5 text-amber-300">
        <Sparkles className="w-4 h-4 text-amber-400" />
        Upravit nebo doplnit text pomocí AI
      </h4>
      <p className="text-[11px] text-slate-300 leading-relaxed">
        Zadejte požadavek na úpravu (např. "Přidej důraz na mou profesní stabilitu a flexibilní pracovní dobu", "Rozšiř argumentaci o střídavé péči z nálezu ÚS").
      </p>
      {aiRefineError && (
        <div className="p-3 bg-red-900/40 border border-red-700/60 rounded-xl text-xs text-red-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span>{aiRefineError}</span>
          <button
            onClick={() => handleAiRefine(lastCustomPrompt)}
            disabled={loadingAi}
            className="px-3 py-1 bg-red-800 hover:bg-red-700 text-white font-bold rounded-lg text-xs transition-colors shrink-0 cursor-pointer flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${loadingAi ? 'animate-spin' : ''}`} />
            Zkusit znovu
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="Napište instrukci pro AI..."
          className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none"
        />
        <button
          onClick={() => handleAiRefine()}
          disabled={loadingAi || !customPrompt.trim()}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 font-extrabold text-xs rounded-xl transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
        >
          {loadingAi ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Upravit AI'}
        </button>
      </div>
    </div>
  </>
);
