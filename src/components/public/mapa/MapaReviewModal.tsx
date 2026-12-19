import React from 'react';
import {
  X,
} from 'lucide-react';
import type { MapaState } from './useMapaSubjektu';

export const MapaReviewModal: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    onNavigate,
    currentUser,
    showReviewModal,
    setShowReviewModal,
    reviewForm,
    setReviewForm,
    formSubmitting,
    handleReviewSubmit,
  } = mapa;
  return (
    <>
      {/* ADD REVIEW MODAL */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8">
            <button
              onClick={() => setShowReviewModal(null)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-sm font-bold text-indigo-600 uppercase tracking-wider">
                Věcné hodnocení subjektu
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                {showReviewModal.name}
              </h2>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Celkový dojem (1–5):</label>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                    }
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v} hvězdiček
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Podpora střídavé péče:</label>
                  <select
                    value={reviewForm.supportSharedCare}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, supportSharedCare: Number(e.target.value) })
                    }
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v} / 5 bodů
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Odbornost & objektivita:</label>
                  <select
                    value={reviewForm.professionalism}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, professionalism: Number(e.target.value) })
                    }
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v} / 5 bodů
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Dodržování lhůt & rychlost:</label>
                  <select
                    value={reviewForm.speedAndDeadlines}
                    onChange={(e) =>
                      setReviewForm({ ...reviewForm, speedAndDeadlines: Number(e.target.value) })
                    }
                    className="w-full p-2 bg-white border border-slate-200 rounded-xl font-bold text-slate-900"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v} / 5 bodů
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">
                  Věcný popis vaší zkušenosti (bez vulgarit):
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Popište průběh jednání, přístup k oběma rodičům, objektivitu posudku či zprávy..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="mapReviewAnon"
                  checked={reviewForm.isAnonymous}
                  onChange={(e) => setReviewForm({ ...reviewForm, isAnonymous: e.target.checked })}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                />
                <label htmlFor="mapReviewAnon" className="text-slate-700 font-medium">
                  Zveřejnit jako anonymní rodič (doporučeno z důvodu ochrany soukromí)
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(null)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-colors cursor-pointer"
                >
                  Zrušit
                </button>
                {currentUser ? (
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
                  >
                    {formSubmitting ? 'Odesílám...' : 'Odeslat hodnocení'}
                  </button>
                ) : (
                  <div className="flex flex-col items-end gap-2">
                    <span className="text-amber-600 font-semibold text-sm">Pro přidání hodnocení se musíte přihlásit.</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (onNavigate) {
                          onNavigate('/login');
                        } else {
                          window.location.href = '/login';
                        }
                      }}
                      className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-2xl transition-all shadow-sm cursor-pointer"
                    >
                      Přihlásit se pro přidání hodnocení
                    </button>
                  </div>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
