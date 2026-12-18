import React from 'react';
import {
  MapPin,
  Star,
  Phone,
  Mail,
  Globe,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { ENTITY_CONFIG } from '../../../config/entityConfig';
import type { MapaState } from './useMapaSubjektu';

export const MapaDetailHeader: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    setSelectedSubjektId,
    detailSubjekt,
    setDetailSubjekt,
    setShowReviewModal,
  } = mapa;
  return (
    <>
            {/* Header info */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                    (ENTITY_CONFIG[detailSubjekt.type] || ENTITY_CONFIG.SOUD).badgeBg
                  }`}
                >
                  {(ENTITY_CONFIG[detailSubjekt.type] || ENTITY_CONFIG.SOUD).badgeText}
                </span>
                {detailSubjekt.verifiedProfile?.status === 'VERIFIED' && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Ověřený subjekt</span>
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                {detailSubjekt.titleBefore && (
                  <span className="text-slate-500 font-medium mr-1.5">
                    {detailSubjekt.titleBefore}
                  </span>
                )}
                {detailSubjekt.name}
              </h2>

              {detailSubjekt.position && (
                <p className="text-sm font-semibold text-indigo-600 mt-1">{detailSubjekt.position}</p>
              )}
              {detailSubjekt.institution && (
                <p className="text-xs text-slate-500 mt-0.5">{detailSubjekt.institution}</p>
              )}
            </div>

            {/* Rating Summary Bar & Action */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-amber-500">
                  <Star className="w-7 h-7 fill-amber-400 text-amber-400" />
                  <span className="text-2xl font-black text-slate-900">
                    {detailSubjekt.avgRating > 0 ? detailSubjekt.avgRating.toFixed(1) : '–'}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">/ 5.0</span>
                </div>
                <div className="text-xs text-slate-500">
                  <span className="font-bold text-slate-800 block">
                    {detailSubjekt.reviewCount} recenzí
                  </span>
                  <span>od reálných rodičů</span>
                </div>
              </div>

              <button
                onClick={() => {
                  setShowReviewModal(detailSubjekt);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md transition-all cursor-pointer whitespace-nowrap"
              >
                + Přidat hodnocení
              </button>
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 bg-white border border-slate-200 rounded-2xl p-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{detailSubjekt.address || `${detailSubjekt.city}, ${detailSubjekt.region}`}</span>
                </div>
                {typeof detailSubjekt.lat === 'number' &&
                typeof detailSubjekt.lng === 'number' &&
                !isNaN(detailSubjekt.lat) &&
                !isNaN(detailSubjekt.lng) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjektId(detailSubjekt.id);
                      setDetailSubjekt(null);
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

              {detailSubjekt.phone && (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`tel:${detailSubjekt.phone.replace(/\s+/g, '')}`} className="text-indigo-600 hover:underline">
                    {detailSubjekt.phone}
                  </a>
                </div>
              )}

              {detailSubjekt.email && (
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <a href={`mailto:${detailSubjekt.email}`} className="truncate text-indigo-600 hover:underline">
                    {detailSubjekt.email}
                  </a>
                </div>
              )}

              {detailSubjekt.website && (
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                  <a
                    href={detailSubjekt.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 hover:underline truncate"
                  >
                    {detailSubjekt.website}
                  </a>
                </div>
              )}
            </div>
    </>
  );
};
