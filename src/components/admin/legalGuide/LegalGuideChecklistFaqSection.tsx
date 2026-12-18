import React from 'react';
import { X, HelpCircle, CheckSquare } from 'lucide-react';
import type { LegalGuideManagerState } from './useLegalGuideManager';

export const LegalGuideChecklistFaqSection: React.FC<{ c: LegalGuideManagerState }> = ({ c }) => {
  const {
    formData, newChecklist, setNewChecklist, newFaqQ, setNewFaqQ, newFaqA, setNewFaqA,
    addChecklistItem, removeChecklistItem, addFaqItem, removeFaqItem,
  } = c;
  return (
    <>
      {/* Checklist & FAQs Builder */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Checklist */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <CheckSquare className="w-4 h-4 text-emerald-600" />
            Kontrolní seznam kroků (Checklist)
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {(formData.checklist || []).map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-slate-100"
              >
                <span>☑️ {typeof item === 'string' ? item : item.label}</span>
                <button
                  type="button"
                  onClick={() => removeChecklistItem(idx)}
                  className="text-slate-400 hover:text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newChecklist}
              onChange={(e) => setNewChecklist(e.target.value)}
              placeholder="Přidat položku do checklistu..."
              className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
            <button
              type="button"
              onClick={addChecklistItem}
              className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs rounded-lg font-semibold"
            >
              +
            </button>
          </div>
        </div>

        {/* FAQs */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <HelpCircle className="w-4 h-4 text-indigo-600" />
            Často kladené otázky k tématu (FAQ)
          </div>
          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {(formData.faqs || []).map((faq, idx) => (
              <div
                key={idx}
                className="text-xs bg-white p-2 rounded-lg border border-slate-100 relative group"
              >
                <div className="font-semibold text-slate-900 pr-6">❓ {faq.question}</div>
                <div className="text-slate-500 text-[11px] mt-0.5">{faq.answer}</div>
                <button
                  type="button"
                  onClick={() => removeFaqItem(idx)}
                  className="absolute top-2 right-2 text-slate-400 hover:text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <input
              type="text"
              value={newFaqQ}
              onChange={(e) => setNewFaqQ(e.target.value)}
              placeholder="Otázka..."
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={newFaqA}
                onChange={(e) => setNewFaqA(e.target.value)}
                placeholder="Odpověď..."
                className="flex-1 px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
              />
              <button
                type="button"
                onClick={addFaqItem}
                className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs rounded-lg font-semibold"
              >
                + FAQ
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
