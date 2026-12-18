import React from 'react';
import { Plus, Trash2, Layers, ChevronDown, ChevronUp } from 'lucide-react';
import type { LegalGuideManagerState } from './useLegalGuideManager';

export const LegalGuideChaptersSection: React.FC<{ c: LegalGuideManagerState }> = ({ c }) => {
  const {
    formData, expandedChapterIdx, setExpandedChapterIdx, addChapter, updateChapter, removeChapter,
  } = c;
  return (
    <>
      {/* Chapters Builder */}
      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-600" />
            <h4 className="text-sm font-bold text-slate-900">
              Kapitoly průvodce ({(formData.chapters || []).length})
            </h4>
          </div>
          <button
            type="button"
            onClick={addChapter}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Přidat kapitolu
          </button>
        </div>

        <div className="space-y-3">
          {(formData.chapters || []).map((chapter, idx) => (
            <div
              key={chapter.id || idx}
              className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs"
            >
              <div
                className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-50"
                onClick={() => setExpandedChapterIdx(expandedChapterIdx === idx ? null : idx)}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-lg bg-amber-50 text-amber-800 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-xs text-slate-900">
                    {chapter.title || `Kapitola ${idx + 1}`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeChapter(idx);
                    }}
                    className="text-slate-400 hover:text-red-600 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {expandedChapterIdx === idx ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </div>

              {expandedChapterIdx === idx && (
                <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/50">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Název kapitoly
                    </label>
                    <input
                      type="text"
                      value={chapter.title}
                      onChange={(e) => updateChapter(idx, { title: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Typ boxu
                      </label>
                      <select
                        value={chapter.type || 'info'}
                        onChange={(e) => updateChapter(idx, { type: e.target.value as any })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      >
                        <option value="info">Informativní (Modrý)</option>
                        <option value="warning">Upozornění (Jantarový)</option>
                        <option value="success">Doporučený postup (Zelený)</option>
                        <option value="danger">Rizika a sankce (Červený)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pořadí
                      </label>
                      <input
                        type="number"
                        value={chapter.order}
                        onChange={(e) => updateChapter(idx, { order: parseInt(e.target.value) || 1 })}
                        className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Obsah kapitoly (Markdown / Text)
                    </label>
                    <textarea
                      rows={5}
                      value={chapter.content}
                      onChange={(e) => updateChapter(idx, { content: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                      placeholder="Detailní obsah kapitoly, paragrafy, doporučení..."
                    />
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};
