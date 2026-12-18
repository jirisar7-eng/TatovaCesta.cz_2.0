import React from 'react';
import {
  MapPin,
  X,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import type { MapaState } from './useMapaSubjektu';

export const MapaNotices: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    selectedSubjektId,
    setSelectedSubjektId,
    setDetailSubjekt,
    successMessage,
    setSuccessMessage,
    targetedSubject,
    targetedSubjectHasCoords,
  } = mapa;
  return (
    <>
      {/* TARGETED SUBJECT NOTICE / ALERT */}
      {selectedSubjektId && targetedSubject && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          {targetedSubjectHasCoords ? (
            <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 text-xs text-indigo-950">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-extrabold text-indigo-900 block sm:inline mr-2">
                    Vycentrováno na subjekt:
                  </span>
                  <span className="font-bold">{targetedSubject.name}</span>
                  {targetedSubject.address && (
                    <span className="text-indigo-700 ml-1">({targetedSubject.address})</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailSubjekt(targetedSubject)}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Otevřít detail
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSubjektId(null)}
                  className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
                  title="Zrušit zaměření"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start justify-between gap-3 text-xs text-amber-900">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-amber-950 text-sm">
                    Poloha tohoto subjektu zatím není dostupná.
                  </h4>
                  <p className="text-amber-800 mt-0.5">
                    Subjekt <strong>{targetedSubject.name}</strong> nemá v databázi zadané geografické
                    souřadnice (lat/lng). Pro tento subjekt proto nevzniká bod na mapě.
                  </p>
                  {targetedSubject.address && (
                    <p className="text-amber-700 mt-1">
                      Adresa: <strong>{targetedSubject.address}</strong>
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailSubjekt(targetedSubject)}
                  className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Zobrazit kontakty
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSubjektId(null)}
                  className="p-1.5 text-amber-600 hover:bg-amber-100 rounded-xl transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-2xl flex items-center justify-between text-xs font-bold">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
            <button onClick={() => setSuccessMessage(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
