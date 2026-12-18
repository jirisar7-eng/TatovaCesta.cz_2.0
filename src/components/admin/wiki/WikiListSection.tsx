import React from 'react';
import { BookOpen, Plus, Search, Edit, Trash2, Eye, CheckCircle, Archive, Tag, Scale, AlertCircle } from 'lucide-react';
import { CATEGORIES } from './useWikiManager';
import type { WikiManagerState } from './useWikiManager';

export const WikiListSection: React.FC<{ c: WikiManagerState }> = ({ c }) => {
  const {
    terms, loading, search, setSearch, statusFilter, setStatusFilter,
    categoryFilter, setCategoryFilter, letterFilter, setLetterFilter,
    uniqueLetters, filteredTerms,
    handleOpenCreate, handleOpenEdit, handleOpenPreview, handleDelete,
  } = c;
  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">Správa Encyklopedie & Právní Wiki</h2>
          </div>
          <p className="text-sm text-slate-500">
            Spravujte abecední výkladový slovník právních a opatrovnických pojmů bez zásahu do zdrojového kódu.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          id="btn-create-wiki-term"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Přidat nový pojem
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Hledat v pojmech, definicích, paragrafech..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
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
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            >
              <option value="all">Všechny stavy publikace</option>
              <option value="PUBLISHED">Publikováno (PUBLISHED)</option>
              <option value="DRAFT">Koncept (DRAFT)</option>
              <option value="ARCHIVED">Archivováno (ARCHIVED)</option>
            </select>
          </div>
        </div>

        {/* Alphabet Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-xs font-semibold text-slate-400 mr-2">Písmeno:</span>
          <button
            onClick={() => setLetterFilter('all')}
            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
              letterFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            VŠE ({terms.length})
          </button>
          {uniqueLetters.map((l) => {
            const count = terms.filter((t) => t.firstLetter.toUpperCase() === l).length;
            return (
              <button
                key={l}
                onClick={() => setLetterFilter(l)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                  letterFilter === l
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {l} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Table of Terms */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-slate-700">
            Nalezeno {filteredTerms.length} {filteredTerms.length === 1 ? 'pojem' : 'pojmů'}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400">Načítání encyklopedických hesel...</div>
        ) : filteredTerms.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            Žádné pojmy neodpovídají zadaným filtrům.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 font-semibold text-xs border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4 w-12 text-center">Písmeno</th>
                  <th className="py-3.5 px-4">Pojem a zákonná citace</th>
                  <th className="py-3.5 px-4">Kategorie</th>
                  <th className="py-3.5 px-4">Tipy & Souvislosti</th>
                  <th className="py-3.5 px-4">Stav</th>
                  <th className="py-3.5 px-4 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTerms.map((term) => (
                  <tr key={term.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-sm">
                        {term.firstLetter}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{term.term}</div>
                      {term.citation && (
                        <div className="text-xs text-indigo-600 flex items-center gap-1 mt-0.5">
                          <Scale className="w-3 h-3" />
                          {term.citation}
                        </div>
                      )}
                      <p className="text-xs text-slate-500 line-clamp-1 mt-1">{term.definition}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {term.categoryLabel || term.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs text-slate-600 space-y-0.5">
                        <div>💡 {term.practicalTips?.length || 0} praktických tipů</div>
                        <div>🔗 {term.relatedTerms?.length || 0} souvisejících hesel</div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {term.status === 'PUBLISHED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> Publikováno
                        </span>
                      ) : term.status === 'DRAFT' ? (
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
                          onClick={() => handleOpenPreview(term)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Náhled"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(term)}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          title="Upravit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(term.id, term.term)}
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
