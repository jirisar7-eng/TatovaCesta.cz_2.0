import React from 'react';
import { Scale, X } from 'lucide-react';
import type { WikiManagerState } from './useWikiManager';

export const WikiPreviewModal: React.FC<{ c: WikiManagerState }> = ({ c }) => {
  const {
    isPreviewModalOpen, setIsPreviewModalOpen, selectedTerm,
  } = c;
  return (
    <>
      {/* Preview Modal */}
      {isPreviewModalOpen && selectedTerm && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 my-8">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50 rounded-t-2xl">
              <div>
                <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                  {selectedTerm.categoryLabel || selectedTerm.category}
                </span>
                <h3 className="text-2xl font-black text-slate-900">{selectedTerm.term}</h3>
                {selectedTerm.citation && (
                  <p className="text-xs text-indigo-600 flex items-center gap-1 mt-1 font-medium">
                    <Scale className="w-3.5 h-3.5" />
                    {selectedTerm.citation}
                  </p>
                )}
              </div>
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm text-slate-700">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Definice</h4>
                <p className="leading-relaxed">{selectedTerm.definition}</p>
              </div>

              {selectedTerm.practicalTips && selectedTerm.practicalTips.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    💡 Praktické tipy pro rodiče
                  </h4>
                  <div className="space-y-2">
                    {selectedTerm.practicalTips.map((tip, i) => (
                      <div key={i} className="p-3 bg-amber-50/60 border border-amber-200/60 rounded-xl text-amber-950 text-xs">
                        {tip}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedTerm.relatedTerms && selectedTerm.relatedTerms.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Související hesla</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedTerm.relatedTerms.map((rel, i) => (
                      <span key={i} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-medium">
                        {rel}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 flex justify-end bg-slate-50 rounded-b-2xl">
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-xl text-xs"
              >
                Zavřít náhled
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
