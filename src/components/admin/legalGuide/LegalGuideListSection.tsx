import React from 'react';
import { Scale, Plus, Search, Edit, Trash2, Eye, CheckCircle, Archive, Tag, AlertCircle } from 'lucide-react';
import { CATEGORIES } from './useLegalGuideManager';
import type { LegalGuideManagerState } from './useLegalGuideManager';

export const LegalGuideListSection: React.FC<{ c: LegalGuideManagerState }> = ({ c }) => {
  const {
    search, setSearch, statusFilter, setStatusFilter, categoryFilter, setCategoryFilter,
    loading, filteredGuides, handleOpenCreate, handleOpenEdit, handleOpenPreview, handleDelete,
  } = c;
  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Scale className="w-6 h-6 text-amber-600" />
            <h2 className="text-xl font-bold text-slate-900">Správa Právních průvodců & Rádců</h2>
          </div>
          <p className="text-sm text-slate-500">
            Spravujte podrobné metodické návody (OSPOD, soud, posudky, výživné) s kapitolami, checklisty a FAQ.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          id="btn-create-legal-guide"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Přidat nového průvodce
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Hledat v názvech, popisech, kapitolách..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>

          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            >
              <option value="all">Všechny stavy publikace</option>
              <option value="PUBLISHED">Publikováno (PUBLISHED)</option>
              <option value="DRAFT">Koncept (DRAFT)</option>
              <option value="ARCHIVED">Archivováno (ARCHIVED)</option>
            </select>
          </div>
        </div>
      </div>

      {/* List of Guides */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700">
            Nalezeno {filteredGuides.length} {filteredGuides.length === 1 ? 'průvodce' : 'průvodců'}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">Načítání právních průvodců...</div>
        ) : filteredGuides.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            Žádní průvodci neodpovídají zadaným filtrům.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold text-xs border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">Pořadí</th>
                  <th className="py-3.5 px-4">Název a podtitul</th>
                  <th className="py-3.5 px-4">Kategorie</th>
                  <th className="py-3.5 px-4">Struktura obsahu</th>
                  <th className="py-3.5 px-4">Stav</th>
                  <th className="py-3.5 px-4 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGuides.map((guide) => (
                  <tr key={guide.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-center font-bold text-slate-500">
                      {guide.order}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{guide.title}</div>
                      {guide.subtitle && (
                        <div className="text-xs text-slate-500 mt-0.5">{guide.subtitle}</div>
                      )}
                      <p className="text-xs text-slate-500 line-clamp-1 mt-1">{guide.excerpt}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/50">
                        <Tag className="w-3 h-3 text-amber-500" />
                        {guide.categoryLabel || guide.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs text-slate-600 space-y-0.5">
                        <div>📖 {guide.chapters?.length || 0} kapitol</div>
                        <div>✅ {guide.checklist?.length || 0} položek checklistu</div>
                        <div>❓ {guide.faqs?.length || 0} FAQ otázek</div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {guide.status === 'PUBLISHED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> Publikováno
                        </span>
                      ) : guide.status === 'DRAFT' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          <AlertCircle className="w-3 h-3" /> Koncept
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                          <Archive className="w-3 h-3" /> Archiv
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenPreview(guide)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Náhled"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(guide)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          title="Upravit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(guide.id, guide.title)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Smazat"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};
