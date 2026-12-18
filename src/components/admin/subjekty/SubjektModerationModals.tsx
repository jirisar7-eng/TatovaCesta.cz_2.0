import React from 'react';
import { Edit2, X, Loader2, AlertCircle } from 'lucide-react';
import { formatFieldKey } from './subjektFormat';
import type { SubjektManagerState } from './useSubjektManager';

export const SubjektModerationModals: React.FC<{ c: SubjektManagerState }> = ({ c }) => {
  const {
    detailSubjekt, reviewLoadingId, rejectModalSource, setRejectModalSource, rejectionReasonInput,
    setRejectionReasonInput, directEditOpen, setDirectEditOpen, directEditForm, setDirectEditForm,
    directEditSaving, handleConfirmRejectProposal, handleSaveDirectEdit,
  } = c;
  return (
    <>
      {/* ========================================================================= */}
      {/* P1 REJECTION MODAL (MANDATORY REASON 5-500 CHARS)                         */}
      {/* ========================================================================= */}
      {rejectModalSource && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl relative border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-rose-600 font-extrabold text-sm">
                <AlertCircle className="w-4 h-4" />
                <span>Zamítnutí návrhu zdroje</span>
              </div>
              <button
                onClick={() => setRejectModalSource(null)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Uveďte věcný důvod zamítnutí pro pole <strong>{formatFieldKey(rejectModalSource.fieldKey)}</strong>.
              Důvod bude uložen do auditu a zobrazen autorovi návrhu.
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Důvod zamítnutí (5–500 znaků):</label>
              <textarea
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                placeholder="Např. Zdrojová stránka neobsahuje aktuální telefonní číslo nebo se jedná o neoficiální blog..."
                rows={4}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-rose-500/20 focus:outline-none"
              />
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Minimálně 5 znaků</span>
                <span className={rejectionReasonInput.trim().length > 500 ? 'text-rose-600 font-bold' : ''}>
                  {rejectionReasonInput.trim().length} / 500
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalSource(null)}
                className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl text-xs"
              >
                Zrušit
              </button>
              <button
                type="button"
                onClick={handleConfirmRejectProposal}
                disabled={
                  reviewLoadingId === rejectModalSource.id ||
                  rejectionReasonInput.trim().length < 5 ||
                  rejectionReasonInput.trim().length > 500
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                {reviewLoadingId === rejectModalSource.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Potvrdit zamítnutí</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* P1 DIRECT ADMIN EDIT MODAL                                                */}
      {/* ========================================================================= */}
      {directEditOpen && detailSubjekt && (
        <div className="fixed inset-0 z-60 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-indigo-700 font-extrabold text-sm">
                <Edit2 className="w-4 h-4" />
                <span>Přímá administrátorská úprava ověřeného profilu</span>
              </div>
              <button
                onClick={() => setDirectEditOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Oficiální webová stránka</label>
                <input
                  type="url"
                  value={directEditForm.officialWebsite}
                  onChange={(e) => setDirectEditForm({ ...directEditForm, officialWebsite: e.target.value })}
                  placeholder="https://..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Oficiální telefon</label>
                  <input
                    type="text"
                    value={directEditForm.officialPhone}
                    onChange={(e) => setDirectEditForm({ ...directEditForm, officialPhone: e.target.value })}
                    placeholder="+420..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Oficiální e-mail</label>
                  <input
                    type="email"
                    value={directEditForm.officialEmail}
                    onChange={(e) => setDirectEditForm({ ...directEditForm, officialEmail: e.target.value })}
                    placeholder="posta@..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">ID Datové schránky</label>
                  <input
                    type="text"
                    value={directEditForm.dataBoxId}
                    onChange={(e) => setDirectEditForm({ ...directEditForm, dataBoxId: e.target.value })}
                    placeholder="7 znaků"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Doba platnosti ověření (dny)</label>
                  <input
                    type="number"
                    value={directEditForm.staleAfterDays}
                    onChange={(e) => setDirectEditForm({ ...directEditForm, staleAfterDays: parseInt(e.target.value) || 180 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Rezervační odkaz / Objednání</label>
                <input
                  type="url"
                  value={directEditForm.bookingUrl}
                  onChange={(e) => setDirectEditForm({ ...directEditForm, bookingUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Bezbariérovost</label>
                <input
                  type="text"
                  value={directEditForm.accessibility}
                  onChange={(e) => setDirectEditForm({ ...directEditForm, accessibility: e.target.value })}
                  placeholder="např. Bezbariérový přístup včetně výtahu..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 pt-1">
                <input
                  type="checkbox"
                  checked={directEditForm.appointmentRequired}
                  onChange={(e) => setDirectEditForm({ ...directEditForm, appointmentRequired: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>Vyžaduje se objednání předem</span>
              </label>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDirectEditOpen(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Zrušit
                </button>
                <button
                  type="button"
                  onClick={handleSaveDirectEdit}
                  disabled={directEditSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white font-bold rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  {directEditSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Uložit změny</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
