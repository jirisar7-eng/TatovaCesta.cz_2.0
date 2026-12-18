import React from 'react';
import { X } from 'lucide-react';
import type { LegalDocStatus } from '../../../types';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceNewVersionModal: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { selectedDocKey, showNewVersionModal, setShowNewVersionModal, newVersionData, setNewVersionData, handleCreateVersion } = c;
  return (
    <>
      {/* MODAL: Nová Verze */}
      {showNewVersionModal && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-mono font-bold text-blue-900 uppercase">
                  Dokument: {selectedDocKey}
                </span>
                <h3 className="text-base font-bold text-slate-900">Vytvořit novou verzi dokumentu</h3>
              </div>
              <button onClick={() => setShowNewVersionModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateVersion} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Číslo verze (SemVer):</label>
                  <input
                    type="text"
                    required
                    placeholder="1.1.0"
                    value={newVersionData.version}
                    onChange={(e) => setNewVersionData({ ...newVersionData, version: e.target.value })}
                    className="w-full p-2.5 border border-slate-200 rounded-xl font-mono focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Stav verze:</label>
                  <select
                    value={newVersionData.status}
                    onChange={(e) =>
                      setNewVersionData({ ...newVersionData, status: e.target.value as LegalDocStatus })
                    }
                    className="w-full p-2.5 border border-slate-200 rounded-xl"
                  >
                    <option value="PUBLISHED">PUBLISHED (Ihned publikovat)</option>
                    <option value="DRAFT">DRAFT (Uložit jako koncept)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kompletní znění nové verze:</label>
                <textarea
                  required
                  rows={10}
                  value={newVersionData.content}
                  onChange={(e) => setNewVersionData({ ...newVersionData, content: e.target.value })}
                  className="w-full p-3 border border-slate-200 rounded-xl font-sans leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowNewVersionModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-900 hover:bg-blue-950 text-white rounded-xl font-semibold shadow-xs"
                >
                  Uložit novou verzi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
