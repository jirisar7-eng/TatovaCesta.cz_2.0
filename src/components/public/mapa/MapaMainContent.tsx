import React from 'react';
import {
  MapPin,
  Star,
  Building2,
  Layers,
  Accessibility,
  CalendarOff,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import { ENTITY_CONFIG } from '../../../config/entityConfig';
import { SubjektyMap } from '../SubjektyMap';
import type { MapaState } from './useMapaSubjektu';
import { distanceKm, formatDistanceKm, directionsUrl, hasValidCoords } from '../../../utils/mapaSubjektu';

export const MapaMainContent: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    subjekty,
    loading,
    selectedRegion,
    selectedSubjektId,
    setSelectedSubjektId,
    setDetailSubjekt,
    sidebarOpen,
    setSidebarOpen,
    filteredSubjekty,
    mapSubjekty,
    handleSelectSubjektFromMap,
    loadError,
    fetchSubjekty,
    userLocation,
    visibleCount,
    setVisibleCount,
    resetAllFilters,
    hasAnyFilter,
  } = mapa;
  const visibleSubjekty = filteredSubjekty.slice(0, visibleCount);
  return (
    <>
      {/* MAIN CONTENT AREA: MAP & SIDEBAR LIST */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {loadError && (
          <div role="alert" className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
            <span>{loadError}</span>
            <button type="button" onClick={() => fetchSubjekty()} className="min-h-11 px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer">
              Zkusit znovu
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start h-[calc(100vh-280px)] min-h-[550px]">
          {/* MAP CONTAINER (8 or 12 cols) */}
          <div className="lg:col-span-8 h-full flex flex-col space-y-2">
            <div className="flex items-center justify-between text-sm text-slate-500 font-medium px-1">
              <span>
                Na mapě <strong>{mapSubjekty.length}</strong> z celkem{' '}
                <strong>{filteredSubjekty.length}</strong> subjektů
                {filteredSubjekty.length > mapSubjekty.length &&
                  ` (${filteredSubjekty.length - mapSubjekty.length} bez souřadnic je jen v seznamu)`}
              </span>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-400 text-sm">
                  <Layers className="w-3 h-3" />
                  Kliknutím na značku otevřete vizitku · barva značky = druh subjektu
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="lg:hidden px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  <span>{sidebarOpen ? 'Skrýt seznam' : 'Zobrazit seznam'}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-3xl overflow-hidden shadow-sm border border-slate-200 bg-white relative">
              {loading ? (
                <div className="absolute inset-0 bg-slate-50 flex flex-col items-center justify-center space-y-3 z-10">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm font-bold text-slate-600">Načítám mapu a body...</p>
                </div>
              ) : (
                <SubjektyMap
                  subjekty={filteredSubjekty}
                  selectedSubjektId={selectedSubjektId}
                  onSelectSubjekt={handleSelectSubjektFromMap}
                  height="h-full min-h-[480px]"
                />
              )}
            </div>
          </div>

          {/* SIDEBAR LIST (4 cols) */}
          <div
            className={`lg:col-span-4 h-full flex flex-col bg-white rounded-3xl border border-slate-200 shadow-sm p-4 overflow-hidden ${
              sidebarOpen ? 'block' : 'hidden lg:flex'
            }`}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span>Seznam subjektů ({filteredSubjekty.length})</span>
              </h3>
              <span className="text-sm font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                {selectedRegion !== 'Všechny kraje' ? selectedRegion : 'Celá ČR'}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 mt-3 scrollbar-thin">
              {filteredSubjekty.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <p className="text-slate-500 text-sm">Nenalezeny žádné subjekty podle zadaných kritérií.</p>
                  {hasAnyFilter && (
                    <button type="button" onClick={resetAllFilters} className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-2xl bg-indigo-600 text-white text-sm font-bold cursor-pointer">
                      <RotateCcw className="w-4 h-4" /> Zrušit všechny filtry
                    </button>
                  )}
                </div>
              ) : (
                visibleSubjekty.map((s) => {
                  const isSelected = s.id === selectedSubjektId;
                  const cfg = ENTITY_CONFIG[s.type] || ENTITY_CONFIG.SOUD;
                  const Icon = cfg.icon;
                  const hasCoords = hasValidCoords(s);
                  const distance =
                    userLocation && hasCoords
                      ? formatDistanceKm(distanceKm(userLocation, { lat: s.lat!, lng: s.lng! }))
                      : null;
                  const navUrl = directionsUrl(s);

                  return (
                    <div
                      key={s.id}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={`${s.name}${s.city ? `, ${s.city}` : ''}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedSubjektId(s.id);
                        }
                      }}
                      onClick={() => setSelectedSubjektId(s.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/80 border-indigo-300 ring-2 ring-indigo-500/20 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span
                          className={`text-sm font-bold px-2 py-0.5 rounded-md border inline-flex items-center gap-1 ${cfg.badgeBg}`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{cfg.badgeText}</span>
                        </span>
                        <div className="flex items-center gap-1 text-sm font-bold text-amber-700">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          <span>{s.avgRating > 0 ? s.avgRating.toFixed(1) : '–'}</span>
                          <span className="text-slate-400 font-normal text-sm">({s.reviewCount})</span>
                        </div>
                      </div>

                      <h4 className="font-bold text-sm sm:text-sm text-slate-900 leading-snug">
                        {s.titleBefore ? `${s.titleBefore} ` : ''}
                        {s.name}
                      </h4>

                      {s.position && (
                        <p className="text-sm text-indigo-600 font-medium mt-0.5 leading-tight">
                          {s.position}
                        </p>
                      )}

                      {s.verifiedProfile &&
                        (s.verifiedProfile.status === 'VERIFIED' || s.verifiedProfile.status === 'STALE') && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {s.verifiedProfile.accessibility && s.verifiedProfile.accessibility.trim().length > 0 && (
                              <span className="text-sm font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60 inline-flex items-center gap-0.5">
                                <Accessibility className="w-2.5 h-2.5" />
                                <span>Bezbariérové</span>
                              </span>
                            )}
                            {s.verifiedProfile.appointmentRequired === false && (
                              <span className="text-sm font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60 inline-flex items-center gap-0.5">
                                <CalendarOff className="w-2.5 h-2.5" />
                                <span>Bez objednání</span>
                              </span>
                            )}
                          </div>
                        )}

                      <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-1 text-slate-600 text-sm truncate">
                          <MapPin className="w-3 h-3 text-indigo-500 shrink-0" />
                          <span className="truncate">{s.city || s.region}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {hasCoords ? (
                            <span className="text-sm font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                              Na mapě
                            </span>
                          ) : (
                            <span className="text-sm text-slate-400 italic">Bez polohy</span>
                          )}

                          {distance && (
                            <span className="text-sm font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-md border border-indigo-200">
                              {distance}
                            </span>
                          )}
                          {navUrl && (
                            <a
                              href={navUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Navigovat k ${s.name}`}
                              title="Navigovat sem"
                              className="inline-flex items-center justify-center min-w-11 min-h-11 text-indigo-600 hover:bg-indigo-100 rounded-lg"
                            >
                              <Navigation className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetailSubjekt(s);
                            }}
                            className="text-sm font-bold text-indigo-600 hover:text-indigo-800 min-h-11 px-3 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                            title="Otevřít detail"
                          >
                            Detail
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {filteredSubjekty.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(visibleCount + 30)}
                  className="w-full min-h-11 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-sm font-bold text-slate-800 cursor-pointer"
                >
                  Zobrazit dalších {Math.min(30, filteredSubjekty.length - visibleCount)} z {filteredSubjekty.length}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
