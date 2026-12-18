import React from 'react';
import {
  Star,
  MapPin,
  Mail,
  Phone,
  Globe,
} from 'lucide-react';
import { ENTITY_CONFIG } from '../../../config/entityConfig';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrDetailHeader: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    onNavigate,
    selectedSubjekt,
    setSelectedSubjekt,
    setShowReviewModal,
  } = registr;
  return (
    <>
            {/* Header detail */}
            <div className="space-y-2 pr-8">
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${ENTITY_CONFIG[selectedSubjekt.type].badgeBg}`}>
                  {ENTITY_CONFIG[selectedSubjekt.type].badgeText}
                </span>
                <span className="text-xs text-slate-500">{selectedSubjekt.region}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                {selectedSubjekt.titleBefore} {selectedSubjekt.name}
              </h2>
              {selectedSubjekt.position && <p className="text-sm font-semibold text-slate-700">{selectedSubjekt.position}</p>}
              {selectedSubjekt.institution && <p className="text-xs text-slate-500">{selectedSubjekt.institution}</p>}
            </div>

            {/* Rating Overview */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-3xl font-black text-slate-900">{selectedSubjekt.avgRating > 0 ? selectedSubjekt.avgRating.toFixed(1) : '—'}</span>
                  <div className="flex items-center text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= Math.round(selectedSubjekt.avgRating) ? 'fill-amber-400' : 'text-slate-300'}`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">Celkové hodnocení na základě {selectedSubjekt.reviewCount} recenzí</p>
              </div>

              <button
                onClick={() => {
                  const item = selectedSubjekt;
                  setSelectedSubjekt(null);
                  setShowReviewModal(item);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer whitespace-nowrap"
              >
                + Přidat hodnocení
              </button>
            </div>

            {/* Contact Info (Základní údaje) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 bg-white border border-slate-200 rounded-2xl p-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{selectedSubjekt.address || `${selectedSubjekt.city}, ${selectedSubjekt.region}`}</span>
                </div>
                {typeof selectedSubjekt.lat === 'number' &&
                typeof selectedSubjekt.lng === 'number' &&
                !isNaN(selectedSubjekt.lat) &&
                !isNaN(selectedSubjekt.lng) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjekt(null);
                      if (onNavigate) {
                        onNavigate(`/mapa-subjektu?subject=${selectedSubjekt.id}`);
                      } else {
                        window.history.pushState({}, '', `/mapa-subjektu?subject=${selectedSubjekt.id}`);
                        window.dispatchEvent(new Event('popstate'));
                      }
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors ml-6.5 mt-0.5 cursor-pointer group text-left"
                  >
                    <MapPin className="w-3.5 h-3.5 text-indigo-600 group-hover:scale-110 transition-transform" />
                    <span className="underline decoration-indigo-300 hover:decoration-indigo-600">
                      Zobrazit na mapě
                    </span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400 italic ml-6.5 mt-0.5">
                    Poloha tohoto subjektu zatím není dostupná.
                  </span>
                )}
              </div>
              {selectedSubjekt.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{selectedSubjekt.phone}</span>
                </div>
              )}
              {selectedSubjekt.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{selectedSubjekt.email}</span>
                </div>
              )}
              {selectedSubjekt.website && (
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={selectedSubjekt.website} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline truncate">
                    {selectedSubjekt.website}
                  </a>
                </div>
              )}
            </div>
    </>
  );
};
