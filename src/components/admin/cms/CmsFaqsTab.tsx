import React from 'react';
import {
  Trash2,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsFaqsTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    faqs,
    newFaq,
    setNewFaq,
    handleCreateFaq,
    handleDeleteFaq,
  } = cms;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-3">
        {faqs.map((f) => (
          <div key={f.id} className="p-5 bg-white rounded-3xl border border-slate-200 shadow-xs flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 font-bold text-[10px]">
                  {f.category}
                </span>
                <span className="text-xs text-slate-400 font-mono">Pořadí: #{f.order}</span>
              </div>
              <h4 className="font-bold text-slate-900 text-sm">{f.question}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{f.answer}</p>
            </div>

            <button
              onClick={() => handleDeleteFaq(f.id)}
              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <form onSubmit={handleCreateFaq} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs h-fit">
        <h3 className="font-black text-slate-900 text-base border-b pb-2">Přidat FAQ Otázku</h3>

        <div>
          <label className="block font-semibold mb-1">Otázka:</label>
          <input
            type="text"
            required
            value={newFaq.question}
            onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Kategorie:</label>
          <input
            type="text"
            value={newFaq.category}
            onChange={(e) => setNewFaq({ ...newFaq, category: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Odpověď:</label>
          <textarea
            required
            value={newFaq.answer}
            onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })}
            rows={4}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <button type="submit" className="w-full py-3 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950">
          Uložit FAQ
        </button>
      </form>
    </div>
  );
};
