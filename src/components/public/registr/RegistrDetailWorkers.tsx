import React from 'react';
import {
  Users,
  Star,
  Mail,
  Phone,
  Plus,
} from 'lucide-react';
import type { RegistrState } from './useRegistrSubjektu';
import { formatZdrojDatum } from '../SubjektZdrojInfo';

export const RegistrDetailWorkers: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    onNavigate,
    currentUser,
    selectedSubjekt,
    setShowAddPracovnikModal,
    setShowPracovnikRatingModal,
    setSelectedPracovnikForRating,
  } = registr;
  return (
    <>
            {/* Workers / Contact Persons Section */}
            <div className="space-y-4 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Konkrétní pracovníci / Kontakty ({selectedSubjekt.pracovnici?.length || 0})</span>
                </h3>
                <button
                  onClick={() => {
                    if (!currentUser) {
                      if (confirm('Pro přidání nebo navržení pracovníka se musíte přihlásit. Chcete přejít na přihlášení?')) {
                        if (onNavigate) onNavigate('/login');
                        else window.location.href = '/login';
                      }
                      return;
                    }
                    setShowAddPracovnikModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-xl text-sm transition-all cursor-pointer border border-indigo-200"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Navrhnout / Přidat pracovníka</span>
                </button>
              </div>

              {!selectedSubjekt.pracovnici || selectedSubjekt.pracovnici.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 text-center text-sm text-slate-500 italic">
                  Zatím zde nejsou evidováni žádní konkrétní pracovníci (sociální pracovníci, soudci, kurátoři).
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedSubjekt.pracovnici.map((prac) => {
                    const pracReviews = prac.reviews || [];
                    const pracAvgRating = pracReviews.length > 0
                      ? (pracReviews.reduce((sum: number, r: any) => sum + r.rating, 0) / pracReviews.length).toFixed(1)
                      : null;

                    return (
                      <div key={prac.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col justify-between space-y-2">
                        <div>
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-bold text-slate-900 text-sm sm:text-sm">{prac.jmeno}</h4>
                              {prac.pozice && <p className="text-sm text-indigo-600 font-semibold">{prac.pozice}</p>}
                              {(prac.sourceUrl || prac.sourceCheckedAt) && (
                                <p className="text-sm text-slate-500">
                                  Zdroj: úřad{formatZdrojDatum(prac.sourceCheckedAt) ? `, ověřeno ${formatZdrojDatum(prac.sourceCheckedAt)}` : ''}
                                </p>
                              )}
                            </div>
                            {prac.kancelar && (
                              <span className="bg-slate-200 text-slate-700 text-sm font-bold px-2 py-0.5 rounded-md">
                                {prac.kancelar}
                              </span>
                            )}
                          </div>

                          <div className="space-y-1 pt-1.5 text-sm text-slate-600">
                            {prac.telefon && (
                              <div className="flex items-center gap-2">
                                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a href={`tel:${prac.telefon}`} className="hover:text-indigo-600 font-medium">{prac.telefon}</a>
                              </div>
                            )}
                            {prac.email && (
                              <div className="flex items-center gap-2">
                                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <a href={`mailto:${prac.email}`} className="hover:text-indigo-600 truncate">{prac.email}</a>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-2 flex items-center justify-between border-t border-slate-200 mt-2">
                          <div className="flex items-center gap-1">
                            {pracAvgRating ? (
                              <span className="inline-flex items-center gap-0.5 bg-amber-50 text-amber-700 font-extrabold text-sm px-2 py-0.5 rounded-lg border border-amber-200">
                                ★ {pracAvgRating} <span className="text-sm font-normal text-slate-500">({pracReviews.length}x)</span>
                              </span>
                            ) : (
                              <span className="text-sm text-slate-400 italic">Zatím nehodnocen</span>
                            )}
                          </div>
                          <button
                            onClick={() => {
                              setSelectedPracovnikForRating(prac);
                              setShowPracovnikRatingModal(true);
                            }}
                            className="text-sm text-indigo-600 hover:text-indigo-800 font-extrabold flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5 shrink-0 text-amber-500 fill-amber-400" />
                            <span>Hodnotit</span>
                          </button>
                        </div>

                        {pracReviews.length > 0 && (
                          <div className="pt-2 mt-2 border-t border-slate-200 space-y-1.5">
                            <span className="text-sm font-bold text-slate-500 uppercase tracking-wider block">Zkušenosti rodičů ({pracReviews.length}):</span>
                            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                              {pracReviews.map((rev: any) => (
                                <div key={rev.id} className="bg-white border border-slate-100 rounded-xl p-2 space-y-1.5 shadow-2xs">
                                  <div className="flex items-center justify-between text-sm">
                                    <span className="font-extrabold text-amber-600">★ {rev.rating}/5</span>
                                    <span className="text-slate-400">{new Date(rev.createdAt).toLocaleDateString('cs-CZ')}</span>
                                  </div>
                                  <div className="grid grid-cols-3 gap-1 text-sm text-slate-500 bg-slate-50 p-1 rounded-md text-center">
                                    <div>
                                      <span className="block font-semibold">Objektivita</span>
                                      <span>{rev.objektivita ?? rev.rating}/5</span>
                                    </div>
                                    <div>
                                      <span className="block font-semibold">Komunikace</span>
                                      <span>{rev.komunikace ?? rev.rating}/5</span>
                                    </div>
                                    <div>
                                      <span className="block font-semibold">Rychlost</span>
                                      <span>{rev.rychlost ?? rev.rating}/5</span>
                                    </div>
                                  </div>
                                  {rev.comment && (
                                    <p className="text-sm text-slate-600 italic leading-snug">
                                      "{rev.comment}"
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
    </>
  );
};
