import React from 'react';
import {
  Plus,
  Trash2,
  Save,
  X,
  Award,
  Layers,
} from 'lucide-react';
import type { QuizManagerState } from './useQuizManager';

export const QuizEditModal: React.FC<{ c: QuizManagerState }> = ({ c }) => {
  const {
    isEditModalOpen, setIsEditModalOpen, selectedQuiz,
    formData, setFormData, handleSave,
    handleAddQuestion, handleRemoveQuestion, handleUpdateQuestion,
    handleAddOptionToQuestion, handleRemoveOptionFromQuestion,
  } = c;
  return (
    <>
      {/* Edit / Create Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-150">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-emerald-600" />
                {selectedQuiz ? 'Upravit kvíz & otázky' : 'Vytvořit nový interaktivní kvíz'}
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                    Název kvízu <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title || ''}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Např. Test právního povědomí: Práva rodičů v soudním řízení"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={formData.slug || ''}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="automaticky-z-nazvu"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-mono text-slate-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Kategorie</label>
                  <select
                    value={formData.category || 'Právní povědomí'}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    <option value="Právní povědomí">Právní povědomí</option>
                    <option value="Komunikace">Komunikace & BIFF</option>
                    <option value="Péče & Zázemí">Péče & Zázemí</option>
                    <option value="Psychologie rodiny">Psychologie rodiny</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Obtížnost</label>
                  <select
                    value={formData.difficulty || 'MEDIUM'}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    <option value="EASY">EASY (Základní)</option>
                    <option value="MEDIUM">MEDIUM (Střední)</option>
                    <option value="HARD">HARD (Pokročilá)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Stav publikace</label>
                  <select
                    value={formData.status || 'PUBLISHED'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold"
                  >
                    <option value="PUBLISHED">Publikováno</option>
                    <option value="DRAFT">Koncept (Draft)</option>
                    <option value="ARCHIVED">Archivováno</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Odznak / Badge</label>
                  <input
                    type="text"
                    value={formData.badge || '10 Otázek'}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="10 Otázek / Diagnostický Test"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Doporučená studijní cesta (URL)</label>
                  <input
                    type="text"
                    value={formData.recommendedStudyPath || '/studia'}
                    onChange={(e) => setFormData({ ...formData, recommendedStudyPath: e.target.value })}
                    placeholder="/studia nebo /wiki nebo /pruvodce"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Popis trenažéru</label>
                  <textarea
                    rows={2}
                    value={formData.description || ''}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Co se uživatel v testu naučí a jaké principy prověří..."
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              {/* Questions Builder */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-600" />
                    Otázky a možnosti odpovědí ({formData.questions?.length || 0})
                  </h4>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Přidat otázku
                  </button>
                </div>

                <div className="space-y-4">
                  {formData.questions?.map((q, qIdx) => (
                    <div key={qIdx} className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center shrink-0">
                            {qIdx + 1}
                          </span>
                          <input
                            type="text"
                            value={q.questionText}
                            onChange={(e) => handleUpdateQuestion(qIdx, { questionText: e.target.value })}
                            placeholder="Znění otázky..."
                            className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(qIdx)}
                          className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50"
                          title="Smazat otázku"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Options */}
                      <div className="pl-8 space-y-2">
                        <div className="text-[11px] font-bold text-slate-500 uppercase">
                          Možnosti odpovědí (zaškrtněte správnou):
                        </div>
                        {q.options.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct_${qIdx}`}
                              checked={q.correctAnswerIndex === optIdx}
                              onChange={() => handleUpdateQuestion(qIdx, { correctAnswerIndex: optIdx })}
                              className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                              title="Označit jako správnou odpověď"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...q.options];
                                newOpts[optIdx] = e.target.value;
                                handleUpdateQuestion(qIdx, { options: newOpts });
                              }}
                              className={`flex-1 px-3 py-1.5 border rounded-xl text-xs ${
                                q.correctAnswerIndex === optIdx
                                  ? 'border-emerald-500 bg-emerald-50/50 font-semibold'
                                  : 'border-slate-200'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveOptionFromQuestion(qIdx, optIdx)}
                              className="text-slate-400 hover:text-rose-500 p-1"
                              title="Odstranit možnost"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => handleAddOptionToQuestion(qIdx)}
                          className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 mt-1"
                        >
                          <Plus className="w-3 h-3" /> Přidat možnost odpovědi
                        </button>
                      </div>

                      {/* Explanation */}
                      <div className="pl-8 pt-2">
                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                          Právní / Psychologické odůvodnění správné odpovědi:
                        </label>
                        <textarea
                          rows={2}
                          value={q.explanation || ''}
                          onChange={(e) => handleUpdateQuestion(qIdx, { explanation: e.target.value })}
                          placeholder="Např. Podle § 907 odst. 2 občanského zákoníku..."
                          className="w-full px-3 py-1.5 border border-slate-200 rounded-xl text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SEO Meta */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase">SEO Metadata</h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">SEO Title</label>
                    <input
                      type="text"
                      value={formData.seoTitle || ''}
                      onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })}
                      placeholder="Titulek pro vyhledávače"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">SEO Description</label>
                    <textarea
                      rows={2}
                      value={formData.seoDescription || ''}
                      onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })}
                      placeholder="Meta popis pro vyhledávače"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-5 py-2.5 border border-slate-200 text-slate-700 font-bold rounded-xl text-xs hover:bg-slate-50"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-xs"
                >
                  <Save className="w-4 h-4" /> Uložit kvíz
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
