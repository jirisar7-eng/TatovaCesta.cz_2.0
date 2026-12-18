import React from 'react';
import type { AiControlCenterState } from './useAiModelControlCenter';
import { ConfirmModal } from './ConfirmModal';

export const AiControlModals: React.FC<{ c: AiControlCenterState }> = ({ c }) => {
  const { editingRoleModel, setEditingRoleModel, roleForm, setRoleForm, modalConfig, setModalConfig, editingModel, setEditingModel, editForm, setEditForm, handleSaveModelConfig, handleSaveRoleOverride } = c;
  return (
    <>
      {/* EDIT ROLE / POLICY OVERRIDE MODAL */}
      {editingRoleModel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-base text-slate-100">Role & Policy Override: {editingRoleModel.displayName}</h3>
              <button onClick={() => setEditingRoleModel(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Architektonická Role</label>
                <select
                  value={roleForm.role}
                  onChange={(e) => setRoleForm(p => ({ ...p, role: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 text-amber-300 font-bold rounded-xl p-2.5"
                >
                  <option value="PRIMARY_ORCHESTRATOR">PRIMARY_ORCHESTRATOR (Hlavní řídicí entita)</option>
                  <option value="SECONDARY_ORCHESTRATOR">SECONDARY_ORCHESTRATOR (Sekundární koordinátor)</option>
                  <option value="SPECIALIST">SPECIALIST (Specializovaný modul/analytik)</option>
                  <option value="WORKER">WORKER (Běžný výpočetní worker)</option>
                  <option value="EVALUATOR">EVALUATOR (Oponentura / Audit / Kontrola)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Max Hloubka Delegace</label>
                <input
                  type="number"
                  value={roleForm.maxDelegationDepth}
                  onChange={(e) => setRoleForm(p => ({ ...p, maxDelegationDepth: Number(e.target.value) }))}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl p-2.5"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-slate-800">
                <button onClick={() => setEditingRoleModel(null)} className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl">Zrušit</button>
                <button onClick={handleSaveRoleOverride} className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl shadow-lg">Uložit Override</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT MODEL MODAL */}
      {editingModel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-100">Konfigurace Modelu</h3>
              <button
                onClick={() => setEditingModel(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Zobrazovaný Název</label>
                <input
                  type="text"
                  value={editForm.displayName}
                  onChange={(e) => setEditForm((p) => ({ ...p, displayName: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Routing Priority</label>
                  <input
                    type="number"
                    value={editForm.routingPriority}
                    onChange={(e) => setEditForm((p) => ({ ...p, routingPriority: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Fallback Priority</label>
                  <input
                    type="number"
                    value={editForm.fallbackPriority}
                    onChange={(e) => setEditForm((p) => ({ ...p, fallbackPriority: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Input Cena za 1M ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.inputPricePer1M}
                    onChange={(e) => setEditForm((p) => ({ ...p, inputPricePer1M: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Output Cena za 1M ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.outputPricePer1M}
                    onChange={(e) => setEditForm((p) => ({ ...p, outputPricePer1M: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.legalDataAllowed}
                    onChange={(e) => setEditForm((p) => ({ ...p, legalDataAllowed: e.target.checked }))}
                    className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-200">
                    🛡️ Povolit spracování právních / citlivých dat (legalDataAllowed)
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.zeroDataRetention}
                    onChange={(e) => setEditForm((p) => ({ ...p, zeroDataRetention: e.target.checked }))}
                    className="rounded bg-slate-800 border-slate-700 text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                  />
                  <span className="font-semibold text-slate-200">🔒 Zero-Data Retention Policy</span>
                </label>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Poznámka / Popis</label>
                <textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                onClick={() => setEditingModel(null)}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 rounded-xl"
              >
                Zrušit
              </button>
              <button
                onClick={handleSaveModelConfig}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg"
              >
                Uložit Konfiguraci
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      <ConfirmModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        variant={modalConfig.variant}
        onConfirm={modalConfig.onConfirm}
        onCancel={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </>
  );
};
