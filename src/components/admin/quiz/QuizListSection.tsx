import React from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Archive,
  Award,
} from 'lucide-react';
import type { QuizManagerState } from './useQuizManager';

const CATEGORIES = [
  { id: 'all', label: 'Všechny kategorie' },
  { id: 'Právní povědomí', label: 'Právní povědomí' },
  { id: 'Komunikace', label: 'Komunikace & BIFF' },
  { id: 'Péče & Zázemí', label: 'Péče & Zázemí' },
  { id: 'Psychologie rodiny', label: 'Psychologie rodiny' },
];

export const QuizListSection: React.FC<{ c: QuizManagerState }> = ({ c }) => {
  const {
    loading, search, setSearch, statusFilter, setStatusFilter,
    categoryFilter, setCategoryFilter, filteredQuizzes,
    handleOpenCreate, handleOpenEdit, handleOpenPreview, handleDelete,
  } = c;
  return (
    <>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-6 h-6 text-emerald-600" />
            Kvízy & Interaktivní trenažéry (CMS)
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Správa vědomostních kvízů, modelových procesních scénářů, otázek s odůvodněním a doporučených studijních cest.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          id="btn-create-quiz"
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-xs flex items-center gap-2 shadow-xs transition-all shrink-0"
        >
          <Plus className="w-4 h-4" /> Vytvořit kvíz
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Hledat kvízy podle názvu..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-hidden"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-hidden"
          >
            <option value="all">Všechny stavy</option>
            <option value="PUBLISHED">Publikováno</option>
            <option value="DRAFT">Koncept</option>
            <option value="ARCHIVED">Archivováno</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Nalezeno: <strong className="text-slate-900">{filteredQuizzes.length}</strong> kvízů
        </div>
      </div>

      {/* Quizzes List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs font-medium">Načítání kvízů...</div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs font-medium">
            Nebyly nalezeny žádné kvízy.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredQuizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="p-5 hover:bg-slate-50/80 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 flex-1">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                    <Award className="w-6 h-6" />
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                        {quiz.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {quiz.badge || `${quiz.questions?.length || 0} Otázek`}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800">
                        {quiz.difficulty}
                      </span>

                      {quiz.status === 'PUBLISHED' && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle className="w-3 h-3" /> Publikováno
                        </span>
                      )}
                      {quiz.status === 'DRAFT' && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                          <XCircle className="w-3 h-3" /> Koncept
                        </span>
                      )}
                      {quiz.status === 'ARCHIVED' && (
                        <span className="flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                          <Archive className="w-3 h-3" /> Archiv
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900">{quiz.title}</h3>
                    <p className="text-xs text-slate-500 line-clamp-1">{quiz.description}</p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium">
                      <span>Otázek v testu: {quiz.questions?.length || 0}</span>
                      <span>•</span>
                      <span>Slug: /{quiz.slug}</span>
                      <span>•</span>
                      <span>Doporučení: {quiz.recommendedStudyPath}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <button
                    onClick={() => handleOpenPreview(quiz)}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
                    title="Spustit a otestovat kvíz"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleOpenEdit(quiz)}
                    className="p-2 rounded-xl text-blue-600 hover:text-blue-800 hover:bg-blue-50 transition-colors"
                    title="Upravit kvíz"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(quiz.id, quiz.title)}
                    className="p-2 rounded-xl text-rose-600 hover:text-rose-800 hover:bg-rose-50 transition-colors"
                    title="Smazat kvíz"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
};
