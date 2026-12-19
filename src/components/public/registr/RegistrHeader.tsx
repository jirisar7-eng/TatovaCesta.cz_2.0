import React from 'react';
import {
  Search,
  MapPin,
  Filter,
  Plus,
  CheckCircle2,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { ENTITY_CONFIG } from '../../../config/entityConfig';
import { EntityType } from '../../../types';
import { CZECH_REGIONS } from './useRegistrSubjektu';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrHeader: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    subjekty,
    activeType,
    setActiveType,
    selectedRegion,
    setSelectedRegion,
    searchQuery,
    setSearchQuery,
    minRatingFilter,
    setMinRatingFilter,
    counts,
    sortMode,
    setSortMode,
    onlyWithContact,
    setOnlyWithContact,
    setShowAddSubjektModal,
    successMessage,
  } = registr;
  return (
    <>
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Ověřené zkušenosti rodičů & Transparentní registr</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
            Registr & Hodnocení Opatrovnických Subjektů
          </h1>
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Vyhledávejte opatrovnické soudy, orgány OSPOD, soudní znalce, rodinné advokáty, poradny, policii, státní zastupitelství i celostátní instituce pro rodinu (ÚMPOD, ombudsman). Získejte věcnou zpětnou vazbu zaměřenou na podporu rovnocenné péče, odbornost a rychlost jednání.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              onClick={() => setShowAddSubjektModal(true)}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2.5 rounded-2xl shadow-lg transition-all text-sm cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Přidat subjekt / Doporučit odborníka</span>
            </button>
            <a
              href="#metodika"
              onClick={(e) => {
                e.preventDefault();
                alert('Hodnocení vychází z věcných kritérií: 1) Podpora střídavé/společné péče, 2) Věcnost a odbornost, 3) Dodržování lhůt a rychlost.');
              }}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-medium px-4 py-2.5 rounded-2xl transition-all text-sm backdrop-blur-xs"
            >
              <BookOpen className="w-4 h-4 text-indigo-300" />
              <span>Metodika hodnocení</span>
            </a>
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 animate-fade-in shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-sm font-semibold">{successMessage}</span>
        </div>
      )}

      {/* Filter Tabs (Entity Types) */}
      <div className="flex flex-wrap items-center gap-2 pb-2">
        <button
          onClick={() => setActiveType('ALL')}
          className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
            activeType === 'ALL'
              ? 'bg-slate-900 text-white shadow-md'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <MapPin className="w-4 h-4 text-indigo-400" />
          <span>Všechny subjekty{counts ? ` (${counts.total})` : ''}</span>
        </button>

        {(Object.keys(ENTITY_CONFIG) as EntityType[]).map((typeKey) => {
          const cfg = ENTITY_CONFIG[typeKey];
          const Icon = cfg.icon;
          const isActive = activeType === typeKey;
          return (
            <button
              key={typeKey}
              onClick={() => setActiveType(typeKey)}
              className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4 text-indigo-400" />
              <span>{cfg.label}{counts?.byType[typeKey] ? ` (${counts.byType[typeKey]})` : ''}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Bar (Search & Location) */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4 md:space-y-0 md:flex md:items-center md:gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Hledat podle jména, instituce, města nebo pozice..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
          />
        </div>

        {/* Region Dropdown */}
        <div className="w-full md:w-64">
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            {CZECH_REGIONS.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </div>

        {/* Min Rating Filter */}
        <div className="w-full md:w-48">
          <select
            value={minRatingFilter}
            onChange={(e) => setMinRatingFilter(Number(e.target.value))}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            <option value={0}>Libovolné hodnocení</option>
            <option value={4}>4.0+ hvězdiček ★</option>
            <option value={4.5}>4.5+ hvězdiček ★</option>
          </select>
        </div>

        {/* Řazení */}
        <div className="w-full md:w-52">
          <select
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as 'RATING' | 'NAME' | 'REVIEWS')}
            aria-label="Řazení subjektů"
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer"
          >
            <option value="RATING">Řadit podle hodnocení</option>
            <option value="NAME">Řadit podle názvu</option>
            <option value="REVIEWS">Řadit podle počtu recenzí</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-slate-700 min-h-11 cursor-pointer whitespace-nowrap">
          <input
            type="checkbox"
            checked={onlyWithContact}
            onChange={(e) => setOnlyWithContact(e.target.checked)}
            className="w-5 h-5 accent-indigo-600"
          />
          Jen s telefonem nebo e-mailem
        </label>
      </div>
    </>
  );
};
