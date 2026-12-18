import React from 'react';
import { X } from 'lucide-react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceNewDocModal: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { showNewDocModal, setShowNewDocModal, newDocData, setNewDocData, handleCreateDoc } = c;
  return (
    <>
      {/* MODAL: Nový Dokument */}
      {showNewDocModal && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">Vytvořit nový compliance dokument</h3>
              <button onClick={() => setShowNewDocModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDoc} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Unikátní klíč (Slug/Key):</label>
                <input
                  type="text"
                  required
                  placeholder="např. volunteer_code"
                  value={newDocData.key}
                  onChange={(e) => setNewDocData({ ...newDocData, key: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl font-mono focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Název dokumentu:</label>
                <input
                  type="text"
                  required
                  placeholder="např. Dobrovolnický a mentorský kodex"
                  value={newDocData.title}
                  onChange={(e) => setNewDocData({ ...newDocData, title: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Typ dokumentu:</label>
                  <select
                    value={newDocData.type}
                    onChange={(e) => setNewDocData({ ...newDocData, type: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600"
                  >
                    <option value="TERMS">TERMS (Podmínky)</option>
                    <option value="PRIVACY">PRIVACY (GDPR)</option>
                    <option value="COOKIES">COOKIES (Cookies)</option>
                    <option value="LEGAL">LEGAL (Právní výhrada)</option>
                    <option value="VOLUNTEER_CODE">VOLUNTEER_CODE (Kodex)</option>
                    <option value="AI_STATEMENT">AI_STATEMENT (AI Prohlášení)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Počáteční verze:</label>
                  <input
                    type="text"
                    value={newDocData.initialVersion}
                    onChange={(e) => setNewDocData({ ...newDocData, initialVersion: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Stručný popis:</label>
                <input
                  type="text"
                  placeholder="Popis účelu dokumentu..."
                  value={newDocData.description}
                  onChange={(e) => setNewDocData({ ...newDocData, description: e.target.value })}
                  className="w-full p-2.5 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Počáteční textový obsah:</label>
                <textarea
                  rows={5}
                  value={newDocData.initialContent}
                  onChange={(e) => setNewDocData({ ...newDocData, initialContent: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewDocModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl font-semibold shadow-xs"
                >
                  Vytvořit dokument
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
