import React from 'react';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrDetailReviews: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    selectedSubjekt,
  } = registr;
  return (
    <>
            {/* Reviews list */}
            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider">
                Věcné zkušenosti a hodnocení rodičů ({selectedSubjekt.reviews?.length || 0})
              </h3>

              {!selectedSubjekt.reviews || selectedSubjekt.reviews.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4">Zatím nebyly přidány žádné ověřené zkušenosti. Buďte první, kdo napíše hodnocení!</p>
              ) : (
                <div className="space-y-3">
                  {selectedSubjekt.reviews.map((rev) => (
                    <div key={rev.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-bold text-slate-800">
                          <span className="text-amber-500 font-black">{rev.rating} ★</span>
                          <span>{rev.isAnonymous ? 'Anonymní rodič' : 'Ověřený rodič'}</span>
                        </div>
                        <span className="text-slate-400">{new Date(rev.createdAt).toLocaleDateString('cs-CZ')}</span>
                      </div>

                      {/* Criteria breakdown */}
                      <div className="grid grid-cols-3 gap-2 py-1.5 border-y border-slate-200/60 text-[11px] text-slate-600">
                        <div>
                          <span className="text-slate-400 block">Střídavá péče:</span>
                          <span className="font-bold text-slate-800">{rev.supportSharedCare}/5</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Odbornost:</span>
                          <span className="font-bold text-slate-800">{rev.professionalism}/5</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Rychlost/lhůty:</span>
                          <span className="font-bold text-slate-800">{rev.speedAndDeadlines}/5</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed italic">"{rev.comment}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
    </>
  );
};
