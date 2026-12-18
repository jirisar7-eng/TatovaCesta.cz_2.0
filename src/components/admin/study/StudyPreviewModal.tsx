import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { StudyManagerState } from './useStudyManager';

export const StudyPreviewModal: React.FC<{ c: StudyManagerState }> = ({ c }) => {
  const {
    isPreviewModalOpen, setIsPreviewModalOpen, selectedStudy,
  } = c;
  return (
    <>
      {/* Preview Modal */}
      {isPreviewModalOpen && selectedStudy && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 my-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between border-b pb-4 border-slate-200">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600">
                  {selectedStudy.category}
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-1">{selectedStudy.title}</h3>
                {selectedStudy.originalTitle && (
                  <p className="text-xs text-slate-500 italic mt-0.5">{selectedStudy.originalTitle}</p>
                )}
              </div>
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-700">
              <div className="flex flex-wrap gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div>
                  <span className="font-bold text-slate-500 block">Autoři:</span>
                  <span className="font-bold text-slate-900">{selectedStudy.authors}</span>
                </div>
                {selectedStudy.publicationYear && (
                  <div>
                    <span className="font-bold text-slate-500 block">Rok:</span>
                    <span className="font-bold text-slate-900">{selectedStudy.publicationYear}</span>
                  </div>
                )}
                {selectedStudy.publisher && (
                  <div>
                    <span className="font-bold text-slate-500 block">Vydavatel:</span>
                    <span className="font-bold text-slate-900">{selectedStudy.publisher}</span>
                  </div>
                )}
                {selectedStudy.doi && (
                  <div>
                    <span className="font-bold text-slate-500 block">DOI:</span>
                    <span className="font-mono text-blue-600">{selectedStudy.doi}</span>
                  </div>
                )}
              </div>

              {selectedStudy.abstract && (
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm mb-1">Abstrakt:</h4>
                  <p className="leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                    {selectedStudy.abstract}
                  </p>
                </div>
              )}

              {selectedStudy.summary && (
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm mb-1">Shrnutí:</h4>
                  <p className="leading-relaxed bg-blue-50/50 p-3 rounded-xl border border-blue-100 text-blue-950">
                    {selectedStudy.summary}
                  </p>
                </div>
              )}

              {selectedStudy.findings && (
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm mb-1">Hlavní zjištění:</h4>
                  <pre className="whitespace-pre-wrap font-sans leading-relaxed bg-emerald-50/50 p-3 rounded-xl border border-emerald-100 text-emerald-950">
                    {selectedStudy.findings}
                  </pre>
                </div>
              )}

              {selectedStudy.pdfUrl && (
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm mb-2 flex items-center justify-between">
                    <span>PDF Dokument:</span>
                    <a
                      href={selectedStudy.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 font-bold"
                    >
                      Otevřít v nové záložce <ExternalLink className="w-3 h-3" />
                    </a>
                  </h4>
                  <iframe
                    src={selectedStudy.pdfUrl}
                    className="w-full h-80 rounded-xl border border-slate-300"
                    title={selectedStudy.title}
                  />
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-200">
              <button
                onClick={() => setIsPreviewModalOpen(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-colors"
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
