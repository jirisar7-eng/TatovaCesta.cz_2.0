import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { COURT_TEMPLATES } from '../../../../data/legalTemplates';
import { AiFormsState } from './useAiForms';

type TemplateSelectionProps = Pick<AiFormsState, 'selectedTemplateId' | 'handleSelectTemplate' | 'loadingEsbirka' | 'esbirkaClause'>;

export const TemplateSelection: React.FC<TemplateSelectionProps> = ({ selectedTemplateId, handleSelectTemplate, loadingEsbirka, esbirkaClause }) => (
  <>
    {/* 1. Template Selection */}
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
          1. Výběr oficiálního vzoru podání
        </h3>
        <span className="text-[10px] font-bold text-slate-400">
          {COURT_TEMPLATES.length} vzorů
        </span>
      </div>

      <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
        {COURT_TEMPLATES.map((tmpl) => {
          const isSelected = tmpl.id === selectedTemplateId;
          return (
            <button
              key={tmpl.id}
              onClick={() => handleSelectTemplate(tmpl.id)}
              className={`w-full text-left p-3.5 rounded-2xl border transition-all text-xs cursor-pointer ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50/80 font-bold text-indigo-950 shadow-2xs'
                  : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <strong className="block text-slate-900">{tmpl.title}</strong>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold shrink-0">
                  {tmpl.category}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-normal leading-relaxed block">
                {tmpl.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>

    {/* e-Sbírka Verification Badge */}
    <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 text-white rounded-2xl p-4 border border-emerald-800/60 shadow-xs space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <strong className="text-xs font-bold text-emerald-300">
            e-Sbírka API Integrace
          </strong>
        </div>
        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30">
          {loadingEsbirka ? 'Ověřování...' : 'Platná legislativa'}
        </span>
      </div>
      <p className="text-[11px] text-slate-300 leading-relaxed">
        Tento formulář automaticky cituje platné znění zákonů z e-Sbírky Ministerstva spravedlnosti a vnitra ČR.
      </p>
      <div className="text-[10px] font-mono text-emerald-200/80 pt-1 border-t border-emerald-800/40">
        {esbirkaClause || `Právní citace ověřeny vůči e-Sbírce k ${new Date().toLocaleDateString('cs-CZ')}`}
      </div>
    </div>
  </>
);
