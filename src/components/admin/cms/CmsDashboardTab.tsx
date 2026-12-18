import React from 'react';
import {
  Sparkles,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsDashboardTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    pages,
    articles,
    navItems,
    mediaItems,
  } = cms;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Publikované Stránky</span>
          <span className="text-3xl font-black text-slate-900">
            {pages.filter((p) => p.published).length} / {pages.length}
          </span>
          <span className="text-[11px] text-blue-600 block mt-2 font-semibold">
            S podporou PageSections
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Články v Databázi</span>
          <span className="text-3xl font-black text-slate-900">{articles.length}</span>
          <span className="text-[11px] text-emerald-600 block mt-2 font-semibold">
            Kategorie & SEO meta
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Položky Navigace</span>
          <span className="text-3xl font-black text-slate-900">{navItems.length}</span>
          <span className="text-[11px] text-purple-600 block mt-2 font-semibold">
            Dynamic Main Header Menu
          </span>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <span className="text-xs font-bold text-slate-500 uppercase block mb-1">Soubory v Mědiích</span>
          <span className="text-3xl font-black text-slate-900">{mediaItems.length}</span>
          <span className="text-[11px] text-amber-600 block mt-2 font-semibold">
            MinIO / S3 & ClamAV OK
          </span>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-500" />
          Architektura CMS (Data-Driven Workflow)
        </h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Veškerý obsah portálu je dynamicky řízen databázovými záznamy přes REST API. Stránky se skládají z rozšiřitelných bloků (PageSections) typu <strong>Hero, Text, Image, Cards, FAQ a CTA</strong>.
        </p>
        <div className="flex flex-wrap gap-2 text-[11px] font-mono">
          <span className="px-3 py-1 bg-slate-100 rounded-lg text-slate-700 font-bold border border-slate-200">
            PostgreSQL 16 Schema
          </span>
          <span className="px-3 py-1 bg-blue-50 text-blue-900 rounded-lg font-bold border border-blue-200">
            PageSection Renderer Engine
          </span>
          <span className="px-3 py-1 bg-emerald-50 text-emerald-900 rounded-lg font-bold border border-emerald-200">
            ClamAV Antivirus Scanner
          </span>
        </div>
      </div>
    </div>
  );
};
