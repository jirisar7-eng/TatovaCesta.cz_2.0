import React from 'react';
import {
  MapPin,
  Search,
  Filter,
  ArrowLeft,
  X,
  Clock,
  Accessibility,
  CalendarOff,
  RotateCcw,
  LocateFixed,
  ArrowDownWideNarrow,
} from 'lucide-react';
import { ENTITY_CONFIG } from '../../../config/entityConfig';
import { EntityType } from '../../../types';
import { CZECH_REGIONS } from './useMapaSubjektu';
import type { MapaState } from './useMapaSubjektu';

export const MapaHeader: React.FC<{ mapa: MapaState }> = ({ mapa }) => {
  const {
    onNavigate,
    subjekty,
    activeType,
    setActiveType,
    selectedRegion,
    setSelectedRegion,
    searchQuery,
    setSearchQuery,
    minRatingFilter,
    setMinRatingFilter,
    onlyAccessible,
    setOnlyAccessible,
    noAppointmentNeeded,
    setNoAppointmentNeeded,
    openToday,
    setOpenToday,
    hasActiveAdvancedFilters,
    resetAdvancedFilters,
    filteredSubjekty,
    typeCounts,
    sortBy,
    setSortBy,
    userLocation,
    locating,
    locationError,
    locateUser,
    resetAllFilters,
    hasAnyFilter,
  } = mapa;
  return (
    <>
      {/* HEADER SECTION */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <button
                  type="button"
                  onClick={() => {
                    if (onNavigate) {
                      onNavigate('/registr-subjektu');
                    } else {
                      window.history.pushState({}, '', '/registr-subjektu');
                      window.dispatchEvent(new Event('popstate'));
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Zpět do registru subjektů</span>
                </button>
                <span className="text-slate-300">•</span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                  <MapPin className="w-3 h-3" />
                  <span>Interaktivní mapa ČR</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Mapa subjektů opatrovnictví
              </h1>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Geografický přehled opatrovnických soudů, pracovišť OSPOD, soudních znalců, advokátů a
                poraden se skutečnými souřadnicemi po celé České republice.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (onNavigate) {
                    onNavigate('/registr-subjektu');
                  } else {
                    window.history.pushState({}, '', '/registr-subjektu');
                    window.dispatchEvent(new Event('popstate'));
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-2xl text-xs transition-colors cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-slate-500" />
                <span>Tabulkový seznam</span>
              </button>
            </div>
          </div>

          {/* FILTER BAR */}
          <div className="mt-6 pt-5 border-t border-slate-100 space-y-4">
            {/* Entity category tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <button
                onClick={() => setActiveType('ALL')}
                className={`min-h-11 px-3.5 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeType === 'ALL'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Všechny subjekty ({subjekty.length})
              </button>

              {(Object.keys(ENTITY_CONFIG) as EntityType[]).map((typeKey) => {
                const cfg = ENTITY_CONFIG[typeKey];
                const Icon = cfg.icon;
                const count = typeCounts[typeKey] || 0;
                return (
                  <button
                    key={typeKey}
                    onClick={() => setActiveType(typeKey)}
                    className={`inline-flex items-center gap-1.5 min-h-11 px-3.5 py-2 rounded-xl text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                      activeType === typeKey
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{cfg.badgeText}</span>
                    <span className="opacity-70 font-normal">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Search & Region Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Hledat podle názvu, města, jména znalce či instituce..."
                  className="w-full min-h-11 pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white transition-all"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 min-w-11 min-h-11 flex items-center justify-center cursor-pointer" aria-label="Vymazat hledání"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="sm:col-span-3">
                <select
                  value={selectedRegion}
                  onChange={(e) => setSelectedRegion(e.target.value)}
                  aria-label="Filtrovat podle kraje"
                  className="w-full min-h-11 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white cursor-pointer"
                >
                  {CZECH_REGIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-3 flex items-center justify-between sm:justify-end gap-2">
                <select
                  value={minRatingFilter}
                  onChange={(e) => setMinRatingFilter(Number(e.target.value))}
                  aria-label="Filtrovat podle minimálního hodnocení"
                  className="w-full sm:w-auto min-h-11 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white cursor-pointer"
                >
                  <option value={0}>Všechna hodnocení</option>
                  <option value={4}>4.0+ ★★★★★</option>
                  <option value={3}>3.0+ ★★★★☆</option>
                  <option value={2}>2.0+ ★★★☆☆</option>
                </select>
              </div>
            </div>

            {/* Řazení a nejbližší subjekty podle polohy */}
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 text-sm font-bold text-slate-600">
                <ArrowDownWideNarrow className="w-4 h-4 text-slate-400" />
                Řadit:
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Řazení seznamu subjektů"
                  className="min-h-11 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
                >
                  <option value="nazev">Podle názvu</option>
                  <option value="hodnoceni">Podle hodnocení</option>
                  <option value="nejblizsi" disabled={!userLocation}>
                    Nejbližší{userLocation ? '' : ' (nejdřív poloha)'}
                  </option>
                </select>
              </label>
              <button
                type="button"
                onClick={locateUser}
                disabled={locating}
                className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-2xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white transition-colors cursor-pointer"
              >
                <LocateFixed className="w-4 h-4" />
                <span>{locating ? 'Zjišťuji polohu…' : userLocation ? 'Aktualizovat polohu' : 'Najít nejbližší podle polohy'}</span>
              </button>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-2xl text-sm font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Zrušit všechny filtry</span>
                </button>
              )}
              {locationError && (
                <span role="alert" className="text-sm font-medium text-rose-600">{locationError}</span>
              )}
              {userLocation && !locationError && (
                <span className="text-sm text-slate-500">Seznam je seřazený od nejbližšího. Poloha se nikam neposílá.</span>
              )}
            </div>

            {/* ADVANCED VERIFIED FILTERS (GAP-02) */}
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1 flex items-center gap-1">
                <Filter className="w-3 h-3 text-slate-400" />
                <span>Ověřené filtry:</span>
              </span>

              <button
                type="button"
                id="filter-only-accessible"
                onClick={() => setOnlyAccessible(!onlyAccessible)}
                className={`inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  onlyAccessible
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                title="Filtrovat pouze subjekty s ověřeným bezbariérovým přístupem"
              >
                <Accessibility className="w-3.5 h-3.5" />
                <span>Pouze bezbariérové</span>
              </button>

              <button
                type="button"
                id="filter-no-appointment"
                onClick={() => setNoAppointmentNeeded(!noAppointmentNeeded)}
                className={`inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  noAppointmentNeeded
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                title="Filtrovat instituce, kde není nutné se předem objednávat"
              >
                <CalendarOff className="w-3.5 h-3.5" />
                <span>Bez nutnosti objednání</span>
              </button>

              <button
                type="button"
                id="filter-open-today"
                onClick={() => setOpenToday(!openToday)}
                className={`inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-xl text-sm font-bold transition-all cursor-pointer ${
                  openToday
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                title="Filtrovat instituce, které mají dnes úřední hodiny (dle času v ČR)"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Otevřeno dnes</span>
              </button>

              {hasActiveAdvancedFilters && (
                <button
                  type="button"
                  id="filter-reset-advanced"
                  onClick={resetAdvancedFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors cursor-pointer ml-auto sm:ml-2"
                  title="Resetovat pokročilé filtry"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Resetovat filtry</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
