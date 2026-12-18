import React from 'react';
import { X, HelpCircle, CheckSquare } from 'lucide-react';
import type { LegalGuideManagerState } from './useLegalGuideManager';

export const LegalGuidePreviewModal: React.FC<{ c: LegalGuideManagerState }> = ({ c }) => {
  const {
    isPreviewModalOpen, setIsPreviewModalOpen, selectedGuide,
  } = c;
  return (
    <>
      {/* Preview Modal */}
      {isPreviewModalOpen && selectedGuide && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 my-8">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-amber-50/50 rounded-t-2xl">
              <div>
                <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                  {selectedGuide.categoryLabel || selectedGuide.category}
                </span>
                <h3 className="text-2xl font-black text-slate-900">{selectedGuide.title}</h3>
                {selectedGuide.subtitle && (
                  <p className="text-xs text-slate-600 mt-1">{selectedGuide.subtitle}</p>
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
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Anotace</h4>
                <p className="leading-relaxed text-slate-800">{selectedGuide.excerpt}</p>
              </div>

              {selectedGuide.chapters && selectedGuide.chapters.length > 0 && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Kapitoly ({selectedGuide.chapters.length})
                  </h4>
                  {selectedGuide.chapters.map((ch, i) => (
                    <div key={i} className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
                      <h5 className="font-bold text-slate-900 text-sm mb-2">{ch.title}</h5>
                      <div className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                        {ch.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {selectedGuide.checklist && selectedGuide.checklist.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                    <CheckSquare className="w-4 h-4" /> Doporučený kontrolní seznam
                  </h4>
                  <div className="space-y-1.5">
                    {selectedGuide.checklist.map((item, i) => (
                      <div key={i} className="p-2.5 bg-emerald-50/60 border border-emerald-200/60 rounded-xl text-emerald-950 text-xs">
                        ☑️ {typeof item === 'string' ? item : item.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedGuide.faqs && selectedGuide.faqs.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-2 flex items-center gap-1">
                    <HelpCircle className="w-4 h-4" /> Často kladené otázky
                  </h4>
                  <div className="space-y-2">
                    {selectedGuide.faqs.map((faq, i) => (
                      <div key={i} className="p-3 bg-indigo-50/60 border border-indigo-200/60 rounded-xl text-xs">
                        <div className="font-bold text-indigo-950 mb-1">❓ {faq.question}</div>
                        <div className="text-indigo-900">{faq.answer}</div>
                      </div>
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
