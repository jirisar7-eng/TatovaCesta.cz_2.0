import React from 'react';
import {
  BookOpen,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  FileText,
  CheckCircle,
  XCircle,
  Archive,
  Tag,
  Filter,
} from 'lucide-react';
import type { StudyManagerState } from './useStudyManager';

export const StudyListSection: React.FC<{ c: StudyManagerState }> = ({ c }) => {
  const {
    studies, loading, search, setSearch, statusFilter, setStatusFilter,
    categoryFilter, setCategoryFilter, handleOpenCreate, handleOpenEdit,
    handleOpenPreview, handleStatusChange, handleDelete,
  } = c;
  return (
    <>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-blue-600" />
            Knihovna vědeckých studií (CMS)
          </h2>
          <p className="text-slate-600 text-sm mt-1">
            Správa vědeckých publikací, výzkumných dat a PDF dokumentů o opatrovnictví a střídavé péči.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-all shadow-md shadow-blue-100"
        >
          <Plus className="w-4 h-4" />
          Přidat studii
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Hledat v náznazích, autorech, klíčových slovech..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-bold text-slate-700">Stav:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-300 text-xs rounded-lg px-2.5 py-1.5 font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Všechny stavy</option>
              <option value="DRAFT">Koncept (DRAFT)</option>
              <option value="PUBLISHED">Publikováno (PUBLISHED)</option>
              <option value="ARCHIVED">Archivováno (ARCHIVED)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Kategorie:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-white border border-slate-300 text-xs rounded-lg px-2.5 py-1.5 font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Všechny kategorie</option>
              <option value="stridava_pece">Střídavá péče</option>
              <option value="pripoutaci_vazba">Citová vazba (Attachment)</option>
              <option value="konflikt_rodicu">Rodičovský konflikt</option>
              <option value="soudni_praxe">Soudní praxe & OSPOD</option>
            </select>
          </div>
        </div>
      </div>

      {/* Studies Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Načítám knihovnu studií...</div>
        ) : studies.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            Nebyly nalezeny žádné vědecké studie odpovídající zadaným filtrům.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Název studie</th>
                  <th className="py-3 px-4">Autoři</th>
                  <th className="py-3 px-4">Rok</th>
                  <th className="py-3 px-4">Kategorie</th>
                  <th className="py-3 px-4">Stav</th>
                  <th className="py-3 px-4">PDF Dokument</th>
                  <th className="py-3 px-4">Datum aktualizace</th>
                  <th className="py-3 px-4 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-800">
                {studies.map((study) => (
                  <tr key={study.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900 max-w-xs">
                      <div>{study.title}</div>
                      {study.originalTitle && (
                        <div className="text-[11px] text-slate-500 font-normal italic truncate mt-0.5">
                          {study.originalTitle}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-xs">{study.authors}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {study.publicationYear || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full text-[11px] font-medium">
                        <Tag className="w-3 h-3 text-slate-500" />
                        {study.category === 'stridava_pece'
                          ? 'Střídavá péče'
                          : study.category === 'pripoutaci_vazba'
                          ? 'Citová vazba'
                          : study.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {study.status === 'PUBLISHED' && (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-extrabold text-[11px]">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          PUBLISHED
                        </span>
                      )}
                      {study.status === 'DRAFT' && (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full font-extrabold text-[11px]">
                          <XCircle className="w-3 h-3 text-amber-600" />
                          DRAFT
                        </span>
                      )}
                      {study.status === 'ARCHIVED' && (
                        <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 border border-slate-300 px-2.5 py-0.5 rounded-full font-extrabold text-[11px]">
                          <Archive className="w-3 h-3 text-slate-500" />
                          ARCHIVED
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {study.pdfUrl ? (
                        <a
                          href={study.pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold hover:underline"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          PDF (MinIO)
                        </a>
                      ) : (
                        <span className="text-slate-400 font-normal italic">Chybí PDF</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                      {new Date(study.updatedAt).toLocaleDateString('cs-CZ')}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      <button
                        onClick={() => handleOpenPreview(study)}
                        title="Náhled"
                        className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(study)}
                        title="Upravit"
                        className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      {study.status !== 'PUBLISHED' && (
                        <button
                          onClick={() => handleStatusChange(study, 'PUBLISHED')}
                          title="Publikovat"
                          className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {study.status === 'PUBLISHED' && (
                        <button
                          onClick={() => handleStatusChange(study, 'ARCHIVED')}
                          title="Archivovat"
                          className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                        >
                          <Archive className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(study)}
                        title="Odstranit"
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
