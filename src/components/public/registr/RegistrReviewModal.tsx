import React from 'react';
import {
  Star,
  X,
} from 'lucide-react';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrReviewModal: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    onNavigate,
    currentUser,
    showReviewModal,
    setShowReviewModal,
    reviewForm,
    setReviewForm,
    formSubmitting,
    handleAddReview,
  } = registr;
  return (
    <>
      {/* REVIEW FORM MODAL */}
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
              <span className="text-sm font-bold text-indigo-600 uppercase tracking-wider">Věcné hodnocení</span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                Hodnocení: {showReviewModal.name}
              </h2>
            </div>

            <form onSubmit={handleAddReview} className="space-y-4 text-sm">
              {/* Overall rating */}
              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Celkové hodnocení (1-5 hvězdiček):</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setReviewForm({ ...reviewForm, rating: num })}
                      className={`p-2 rounded-xl transition-all cursor-pointer ${
                        reviewForm.rating >= num ? 'text-amber-400 bg-amber-50' : 'text-slate-300 bg-slate-100'
                      }`}
                    >
                      <Star className={`w-6 h-6 ${reviewForm.rating >= num ? 'fill-amber-400' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Criteria Ratings */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>Podpora střídavé/společné péče:</span>
                    <span className="font-bold text-indigo-600">{reviewForm.supportSharedCare} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={reviewForm.supportSharedCare}
                    onChange={(e) => setReviewForm({ ...reviewForm, supportSharedCare: Number(e.target.value) })}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>Věcnost a odbornost:</span>
                    <span className="font-bold text-indigo-600">{reviewForm.professionalism} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={reviewForm.professionalism}
                    onChange={(e) => setReviewForm({ ...reviewForm, professionalism: Number(e.target.value) })}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-slate-700">
                    <span>Dodržování lhůt a rychlost:</span>
                    <span className="font-bold text-indigo-600">{reviewForm.speedAndDeadlines} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    value={reviewForm.speedAndDeadlines}
                    onChange={(e) => setReviewForm({ ...reviewForm, speedAndDeadlines: Number(e.target.value) })}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Comment */}
              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Slovní zkušenost / komentář:</label>
                <textarea
                  required
                  rows={4}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="Popište věcně svou zkušenost s tímto subjektu (např. průběh jednání, přístup k dítěti)..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>

              {/* Anonymous Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={reviewForm.isAnonymous}
                  onChange={(e) => setReviewForm({ ...reviewForm, isAnonymous: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Zveřejnit hodnocení jako Anonymní rodič</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowReviewModal(null)}
                  className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Zrušit
                </button>
                {currentUser ? (
                  <button
                    type="submit"
                    disabled={formSubmitting}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
                  >
                    {formSubmitting ? 'Ukládám...' : 'Odeslat hodnocení'}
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
                      className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer"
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
