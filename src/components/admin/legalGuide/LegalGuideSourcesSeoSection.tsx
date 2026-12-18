import React from 'react';
import { X, FileText } from 'lucide-react';
import type { LegalGuideManagerState } from './useLegalGuideManager';

export const LegalGuideSourcesSeoSection: React.FC<{ c: LegalGuideManagerState }> = ({ c }) => {
  const {
    formData, setFormData, newSource, setNewSource, addSource, removeSource,
  } = c;
  return (
    <>
      {/* Disclaimer & Sources */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Právní upozornění / Disclaimer
          </label>
          <textarea
            rows={2}
            value={formData.disclaimer || ''}
            onChange={(e) => setFormData({ ...formData, disclaimer: e.target.value })}
            className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Zdroje a právní předpisy
          </label>
          <div className="space-y-1 mb-2">
            {(formData.sources || []).map((src, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 p-1.5 rounded-lg"
              >
                <span className="truncate">{src}</span>
                <button
                  type="button"
                  onClick={() => removeSource(idx)}
                  className="text-slate-400 hover:text-red-600"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSource}
              onChange={(e) => setNewSource(e.target.value)}
              placeholder="Přidat zdroj / zákon..."
              className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
            <button
              type="button"
              onClick={addSource}
              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-xl font-semibold"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* SEO metadata */}
      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
        <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-amber-600" />
          SEO Metadata (Vyhledávače & OpenGraph)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">SEO Title</label>
            <input
              type="text"
              value={formData.seoTitle || ''}
              onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })}
              placeholder="Průvodce: [Název] | Táta má právo"
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">SEO Description</label>
            <input
              type="text"
              value={formData.seoDescription || ''}
              onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })}
              placeholder="Kompletní metodický přehled a doporučené kroky..."
              className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
            />
          </div>
        </div>
      </div>
    </>
  );
};
