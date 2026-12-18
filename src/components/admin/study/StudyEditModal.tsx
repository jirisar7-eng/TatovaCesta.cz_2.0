import React from 'react';
import { BookOpen, FileText, Upload, ShieldCheck } from 'lucide-react';
import { StudyStatus } from '../../../types';
import type { StudyManagerState } from './useStudyManager';

export const StudyEditModal: React.FC<{ c: StudyManagerState }> = ({ c }) => {
  const {
    isEditModalOpen, setIsEditModalOpen, selectedStudy, formData, setFormData,
    uploadingPdf, uploadError, uploadSuccess, handleTitleChange,
    handlePdfFileUpload, handleSubmit,
  } = c;
  return (
    <>
      {/* Edit / Create Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 my-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-6">
            <div className="flex items-center justify-between border-b pb-4 border-slate-200">
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                {selectedStudy ? 'Upravit vědeckou studii' : 'Přidat novou vědeckou studii'}
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 text-xs text-slate-800">
              {/* Basic Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Český název studie *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title || ''}
                    onChange={handleTitleChange}
                    placeholder="např. Frekvence přespávání kojenců u otců v rámci střídavé péče"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Původní originální název (EN)</label>
                  <input
                    type="text"
                    value={formData.originalTitle || ''}
                    onChange={(e) => setFormData({ ...formData, originalTitle: e.target.value })}
                    placeholder="Should Infants and Toddlers Have Frequent Overnight..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">URL Slug (SEO)</label>
                  <input
                    type="text"
                    value={formData.slug || ''}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="fabricius-warshak-2017-prespavani"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Autoři *</label>
                  <input
                    type="text"
                    required
                    value={formData.authors || ''}
                    onChange={(e) => setFormData({ ...formData, authors: e.target.value })}
                    placeholder="William V. Fabricius, Go Woon Suh, Richard A. Warshak"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Rok publikace</label>
                    <input
                      type="number"
                      value={formData.publicationYear || ''}
                      onChange={(e) => setFormData({ ...formData, publicationYear: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kategorie</label>
                    <select
                      value={formData.category || 'stridava_pece'}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="stridava_pece">Střídavá péče</option>
                      <option value="pripoutaci_vazba">Citová vazba (Attachment)</option>
                      <option value="konflikt_rodicu">Rodičovský konflikt</option>
                      <option value="soudni_praxe">Soudní praxe & OSPOD</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Vydavatel / Časopis</label>
                  <input
                    type="text"
                    value={formData.publisher || ''}
                    onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                    placeholder="Psychology, Public Policy, and Law (APA)"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">DOI kód</label>
                  <input
                    type="text"
                    value={formData.doi || ''}
                    onChange={(e) => setFormData({ ...formData, doi: e.target.value })}
                    placeholder="10.1037/law0000108"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Odkaz na původní zdroj (Source URL)</label>
                  <input
                    type="url"
                    value={formData.sourceUrl || ''}
                    onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
                    placeholder="https://doi.org/10.1037/law0000108"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Status & Options */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-800">Stav publikace:</span>
                  <select
                    value={formData.status || 'DRAFT'}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as StudyStatus })}
                    className="bg-white border border-slate-300 text-xs font-bold rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="DRAFT">Koncept (DRAFT)</option>
                    <option value="PUBLISHED">Publikováno (PUBLISHED)</option>
                    <option value="ARCHIVED">Archivováno (ARCHIVED)</option>
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.featured || false}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                  />
                  Zobrazit jako Doporučenou studii
                </label>
              </div>

              {/* PDF Upload Section */}
              <div className="p-4 bg-blue-50/60 rounded-2xl border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-blue-900 flex items-center gap-2 text-xs">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    PDF Dokument (MinIO / S3 s kontrolou ClamAV)
                  </span>
                  {formData.pdfUrl && (
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                      ✓ PDF nahráno
                    </span>
                  )}
                </div>

                {formData.pdfUrl && (
                  <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-blue-200 text-xs">
                    <FileText className="w-5 h-5 text-blue-600" />
                    <span className="font-mono text-slate-700 text-[11px] truncate flex-1">{formData.pdfUrl}</span>
                    <a
                      href={formData.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 font-bold hover:underline"
                    >
                      Otevřít
                    </a>
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <label className="cursor-pointer inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-blue-700 border border-blue-300 font-bold px-3 py-2 rounded-xl text-xs transition-colors">
                    <Upload className="w-4 h-4" />
                    {uploadingPdf ? 'Nahrávám a kontroluji PDF...' : 'Nahrát / Nahradit PDF z počítače'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={handlePdfFileUpload}
                      disabled={uploadingPdf}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] text-slate-500">MIME: application/pdf | max 50 MB</span>
                </div>

                {uploadError && <div className="text-rose-600 text-xs font-bold">{uploadError}</div>}
                {uploadSuccess && <div className="text-emerald-700 text-xs font-bold">{uploadSuccess}</div>}
              </div>

              {/* Text Fields */}
              <div className="space-y-4">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Abstrakt (Abstrakt studie)</label>
                  <textarea
                    rows={3}
                    value={formData.abstract || ''}
                    onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                    placeholder="Stručný oficiální abstrakt studie..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Shrnutí pro praxi (Summary)</label>
                  <textarea
                    rows={3}
                    value={formData.summary || ''}
                    onChange={(e) => setFormData({ ...formData, summary: e.target.value })}
                    placeholder="Srozumitelné shrnutí hlavních myšlenek..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Metodologie (Methodology)</label>
                  <textarea
                    rows={2}
                    value={formData.methodology || ''}
                    onChange={(e) => setFormData({ ...formData, methodology: e.target.value })}
                    placeholder="Popis výzkumného vzorku, metod a longitudinálního sledování..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hlavní zjištění (Findings)</label>
                  <textarea
                    rows={4}
                    value={formData.findings || ''}
                    onChange={(e) => setFormData({ ...formData, findings: e.target.value })}
                    placeholder="1. Klíčový výsledek...\n2. Další zjištění..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono text-[11px]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Omezení studie (Limitations)</label>
                    <textarea
                      rows={2}
                      value={formData.limitations || ''}
                      onChange={(e) => setFormData({ ...formData, limitations: e.target.value })}
                      placeholder="Identifikovaná metodologická omezení..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Relevance pro soudy / OSPOD</label>
                    <textarea
                      rows={2}
                      value={formData.relevance || ''}
                      onChange={(e) => setFormData({ ...formData, relevance: e.target.value })}
                      placeholder="Doporučení pro rozhodování soudů a znalecké posudky..."
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Klíčová slova (Keywords, oddělená čárkou)</label>
                  <input
                    type="text"
                    value={formData.keywords || ''}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                    placeholder="střídavá péče, přespávání kojenců, vazba s otcem, rodičovský konflikt"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-bold transition-colors"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors shadow-md shadow-blue-100"
                >
                  {selectedStudy ? 'Uložit změny' : 'Vytvořit studii'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
