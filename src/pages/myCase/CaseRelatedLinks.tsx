import React from 'react';
import { ArrowRight } from 'lucide-react';
import { caseTabDef } from './caseTabs';
import type { CaseTabKey } from './types';

interface Props {
  activeTab: CaseTabKey;
  onNavigate?: (path: string) => void;
}

/** Navazující funkce portálu k právě otevřené záložce spisu. */
export const CaseRelatedLinks: React.FC<Props> = ({ activeTab, onNavigate }) => {
  const def = caseTabDef(activeTab);
  if (!onNavigate || def.related.length === 0) return null;
  return (
    <section aria-label="Navazující funkce" className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-3">
      <div>
        <h3 className="text-sm font-bold text-slate-900">Navazující funkce</h3>
        <p className="text-xs text-slate-500">{def.topic}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {def.related.map((link) => (
          <button key={link.path} onClick={() => onNavigate(link.path)} title={link.hint}
            className="px-4 min-h-11 rounded-xl border border-slate-300 hover:border-blue-400 hover:bg-blue-50 text-slate-800 font-bold text-xs flex items-center gap-2 cursor-pointer">
            {link.label}
            <ArrowRight className="w-3.5 h-3.5 text-blue-700" />
          </button>
        ))}
      </div>
    </section>
  );
};
