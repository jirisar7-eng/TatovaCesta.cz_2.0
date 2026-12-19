import React, { useEffect, useState } from 'react';
import {
  Star,
  MapPin,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
  ChevronRight,
  Building2,
  AlertCircle,
} from 'lucide-react';
import { ENTITY_CONFIG } from '../../../config/entityConfig';
import { SubjektyMap } from '../SubjektyMap';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrList: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    subjekty,
    loading,
    selectedRegion,
    viewMode,
    setViewMode,
    selectedSubjekt,
    setSelectedSubjekt,
    setShowAddSubjektModal,
    setShowReviewModal,
    sortMode,
    onlyWithContact,
  } = registr;
  const PAGE_SIZE = 24;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [subjekty, selectedRegion, viewMode]);
  return (
    <>
      {/* Subjekty List */}
      {(() => {
        const filteredSubjekty = subjekty
          .filter((item) => {
            if (onlyWithContact && !item.phone && !item.email) return false;
            if (!selectedRegion || selectedRegion === "Všechny kraje") return true;
            const selectedNorm = selectedRegion.trim().toLowerCase();
            const itemRegion = (item.region || "").trim().toLowerCase();
            return itemRegion === selectedNorm || itemRegion.includes(selectedNorm);
          })
          .sort((a, b) => {
            if (sortMode === 'NAME') return a.name.localeCompare(b.name, 'cs');
            if (sortMode === 'REVIEWS') return (b.reviewCount || 0) - (a.reviewCount || 0) || a.name.localeCompare(b.name, 'cs');
            return (b.avgRating || 0) - (a.avgRating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0) || a.name.localeCompare(b.name, 'cs');
          });

        return (
          <div className="space-y-4">
            <div className="flex justify-end">
              <div className="bg-slate-100 p-1 rounded-xl flex items-center shadow-inner inline-flex">
                <button
                  onClick={() => setViewMode("LIST")}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${viewMode === "LIST" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Seznam
                </button>
                <button
                  onClick={() => setViewMode("MAP")}
                  className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${viewMode === "MAP" ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  Mapa
                </button>
              </div>
            </div>
            {loading ? (
              <div className="py-16 text-center text-slate-500 flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-medium">Načítám registr subjektů...</p>
              </div>
            ) : viewMode === "MAP" ? (
              <SubjektyMap
                subjekty={filteredSubjekty}
                selectedSubjektId={selectedSubjekt?.id}
                onSelectSubjekt={(subj) => setSelectedSubjekt(subj)}
              />
            ) : filteredSubjekty.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center space-y-4">
                <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="text-lg font-bold text-slate-900">Nenalezeny žádné zadané subjekty</h3>
                <p className="text-slate-500 text-sm max-w-md mx-auto">
                  Zkus upravit vyhledávací dotaz nebo filtr krajů. Můžeš také do registru vložit nový subjekt.
                </p>
                <button
                  onClick={() => setShowAddSubjektModal(true)}
                  className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2.5 rounded-2xl shadow-xs transition-all text-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Přidat nový subjekt</span>
                </button>
              </div>
            ) : (
              <>
              <p className="text-sm text-slate-600" role="status">
                Zobrazeno {Math.min(visibleCount, filteredSubjekty.length)} z {filteredSubjekty.length} subjektů.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredSubjekty.slice(0, visibleCount).map((item) => {
                  const cfg = ENTITY_CONFIG[item.type] || ENTITY_CONFIG.SOUD;
                  const Icon = cfg.icon;
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between space-y-5 group"
                    >
                <div className="space-y-3">
                  {/* Category Badge & Rating */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.badgeBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                      <span>{cfg.badgeText}</span>
                    </span>

                    {/* Rating badge */}
                    <div className="flex items-center gap-1 bg-amber-50 text-amber-900 border border-amber-200 px-2.5 py-1 rounded-full text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{item.avgRating > 0 ? item.avgRating.toFixed(1) : 'Nové'}</span>
                      <span className="text-slate-400 font-normal">({item.reviewCount})</span>
                    </div>
                  </div>

                  {/* Verified Profile status badge if available */}
                  {item.verifiedProfile &&
                    (item.verifiedProfile.status === 'VERIFIED' || item.verifiedProfile.status === 'STALE') && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {item.verifiedProfile.status === 'VERIFIED' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Aktivně ověřeno</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertCircle className="w-3 h-3" />
                            <span>K přezkoumání</span>
                          </span>
                        )}
                        {item.verifiedProfile.dataBoxId && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 text-slate-700 border border-slate-200">
                            ISDS: {item.verifiedProfile.dataBoxId}
                          </span>
                        )}
                      </div>
                    )}

                  {/* Title & Position */}
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {item.titleBefore && <span className="font-medium text-slate-500 mr-1">{item.titleBefore}</span>}
                      {item.name}
                    </h3>
                    {item.position && <p className="text-xs text-slate-600 font-medium mt-0.5">{item.position}</p>}
                    {item.institution && <p className="text-xs text-slate-500 mt-0.5">{item.institution}</p>}
                  </div>

                  {/* Contact details */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600">
                    <div className="flex items-center gap-2 text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                      <span className="truncate">{item.city}, {item.region}</span>
                    </div>
                    {item.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.phone}</span>
                      </div>
                    )}
                    {item.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{item.email}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedSubjekt(item)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 hover:text-indigo-600 transition-colors cursor-pointer"
                  >
                    <span>Detail a recenze</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>

                  <button
                    onClick={() => setShowReviewModal(item)}
                    className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-indigo-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs transition-colors cursor-pointer shadow-2xs"
                  >
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>Hodnotit</span>
                  </button>
                </div>
              </div>
            );
          })}
              </div>
              {visibleCount < filteredSubjekty.length && (
                <div className="text-center pt-2">
                  <button
                    onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
                    className="min-h-11 px-6 py-2.5 rounded-2xl bg-slate-900 hover:bg-indigo-600 text-white font-bold text-sm cursor-pointer"
                  >
                    Zobrazit další subjekty ({filteredSubjekty.length - visibleCount} zbývá)
                  </button>
                </div>
              )}
              </>
            )}
          </div>
        );
      })()}
    </>
  );
};
