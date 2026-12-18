import React from 'react';
import {
  Star,
} from 'lucide-react';
import type { MapaState } from './useMapaSubjektu';

export const MapaDetailReviews: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    detailSubjekt,
  } = mapa;
  return (
    <>
            {/* Reviews Section */}
            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>Věcné zkušenosti a hodnocení rodičů ({detailSubjekt.reviews?.length || 0})</span>
              </h3>

              {!detailSubjekt.reviews || detailSubjekt.reviews.length === 0 ? (
                <p className="text-xs text-slate-500 italic py-4">
                  Zatím nebyly přidány žádné ověřené zkušenosti. Buďte první, kdo napíše hodnocení!
                </p>
              ) : (
                <div className="space-y-3">
                  {detailSubjekt.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-bold text-slate-800">
                          <span className="text-amber-500 font-black">{rev.rating} ★</span>
                          <span>{rev.isAnonymous ? 'Anonymní rodič' : 'Ověřený rodič'}</span>
                        </div>
                        <span className="text-slate-400">
                          {new Date(rev.createdAt).toLocaleDateString('cs-CZ')}
                        </span>
                      </div>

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
                          <span className="text-slate-400 block">Lhůty & rychlost:</span>
                          <span className="font-bold text-slate-800">{rev.speedAndDeadlines}/5</span>
                        </div>
                      </div>

                      {rev.comment && (
                        <p className="text-xs text-slate-700 leading-relaxed pt-1">{rev.comment}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
    </>
  );
};
