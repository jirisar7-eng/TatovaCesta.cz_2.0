import React from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  XCircle,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { MarkdownEditor } from '../../MarkdownEditor';
import type { CmsState } from './useCmsManager';

export const CmsPagesTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    onNavigate,
    pages,
    selectedPageId,
    setSelectedPageId,
    selectedPage,
    setEditingPage,
    newPage,
    setNewPage,
    newSection,
    setNewSection,
    handleSyncPages,
    handleCreatePage,
    handleTogglePublishPage,
    handleDeletePage,
    handleCreateSection,
    handleDeleteSection,
  } = cms;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Legacy Notice Banner */}
      <div className="lg:col-span-3 bg-amber-50 border border-amber-200 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 shadow-2xs">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <span className="font-bold block">Archivní sekční editor stránek (Legacy)</span>
            <span className="text-[11px] text-amber-800">
              Hlavní a doporučená správa stránek probíhá v moderním <strong>Vizuálním Editoru Puck</strong> (/admin/pages). Tento sekční editor je plně funkční a zachován pro zpětnou kompatibilitu a archivní data.
            </span>
          </div>
        </div>
        <button
          onClick={() => {
            if (onNavigate) onNavigate('/admin/pages');
            else {
              window.history.pushState({}, '', '/admin/pages');
              window.dispatchEvent(new Event('popstate'));
            }
          }}
          className="px-4 py-2 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950 transition-all shrink-0 text-center cursor-pointer shadow-xs"
        >
          Přejít do Vizuálního Puck Editoru
        </button>
      </div>

      {/* Pages List & Sections Editor */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">Seznam stránek ({pages.length})</h3>
            <button
              onClick={handleSyncPages}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Obnovit / Synchronizovat všech 33 stránek z menu"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Obnovit / Synchronizovat všech 33 stránek z menu</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[500px]">
            <thead className="bg-slate-50/50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">Název</th>
                <th className="p-3.5">Slug</th>
                <th className="p-3.5">Sekce</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pages.map((pg) => (
                <tr
                  key={pg.id}
                  className={`hover:bg-slate-50 transition-all cursor-pointer ${
                    selectedPageId === pg.id ? 'bg-blue-50/60 font-semibold' : ''
                  }`}
                  onClick={() => setSelectedPageId(pg.id)}
                >
                  <td className="p-3.5 font-bold text-slate-900">{pg.title}</td>
                  <td className="p-3.5 font-mono text-slate-500">/{pg.slug}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                      {pg.sections?.length || 0} sekcí
                    </span>
                  </td>
                  <td className="p-3.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTogglePublishPage(pg);
                      }}
                      className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] flex items-center gap-1 ${
                        pg.published
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                      }`}
                    >
                      {pg.published ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Publikováno
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" /> Koncept
                        </>
                      )}
                    </button>
                  </td>
                  <td className="p-3.5 text-right space-x-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => setEditingPage(pg)}
                      className="p-1.5 text-slate-600 hover:bg-slate-200 rounded-lg"
                      title="Upravit stránku"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeletePage(pg.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      title="Smazat stránku"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>

        {/* Selected Page Section Management Panel */}
        {selectedPage && (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block">
                  Správa sekcí stránky
                </span>
                <h3 className="text-xl font-black text-slate-900">{selectedPage.title}</h3>
              </div>

              <span className="text-xs font-mono bg-slate-100 px-3 py-1 rounded-xl text-slate-600">
                /{selectedPage.slug}
              </span>
            </div>

            {/* Section List for Selected Page */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase">
                Existující PageSections ({selectedPage.sections?.length || 0})
              </h4>

              {!selectedPage.sections || selectedPage.sections.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  Tato stránka zatím nemá žádné PageSections. Přidejte sekci níže.
                </div>
              ) : (
                selectedPage.sections.map((sec) => (
                  <div
                    key={sec.id}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {sec.order}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-bold text-[10px] uppercase">
                            {sec.sectionKey}
                          </span>
                          <span className="font-bold text-slate-900 text-xs">
                            {sec.title || '(Bez nadpisu)'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                          {sec.content || 'Bez obsahu'}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteSection(sec.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Add New Section to Selected Page */}
            <form onSubmit={handleCreateSection} className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3 text-xs">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" />
                Přidat novou PageSection na tuto stránku
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Typ sekce:</label>
                  <select
                    value={newSection.sectionKey}
                    onChange={(e) => setNewSection({ ...newSection, sectionKey: e.target.value })}
                    className="w-full p-2 border rounded-xl bg-white font-semibold"
                  >
                    <option value="hero">Hero (Banner + CTA)</option>
                    <option value="text">Text (Odmrážkový / Zvýrazněný text)</option>
                    <option value="cards">Cards (Mřížka karet s popisem)</option>
                    <option value="faq">FAQ (Časté dotazy)</option>
                    <option value="cta">CTA (Výzva k akci)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Pořadí:</label>
                  <input
                    type="number"
                    value={newSection.order}
                    onChange={(e) => setNewSection({ ...newSection, order: Number(e.target.value) })}
                    className="w-full p-2 border rounded-xl bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Nadpis sekce:</label>
                <input
                  type="text"
                  value={newSection.title}
                  onChange={(e) => setNewSection({ ...newSection, title: e.target.value })}
                  className="w-full p-2 border rounded-xl bg-white"
                  placeholder="Např. Hlavní pilíře nebo Právní tipy"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Obsah sekce:</label>
                <textarea
                  value={newSection.content}
                  onChange={(e) => setNewSection({ ...newSection, content: e.target.value })}
                  rows={2}
                  className="w-full p-2 border rounded-xl bg-white"
                  placeholder="Popisný text sekce..."
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Přidat sekci
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Form to Create New Page */}
      <form onSubmit={handleCreatePage} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs h-fit">
        <h3 className="font-black text-slate-900 text-base border-b pb-3 flex items-center gap-2">
          <Plus className="w-5 h-5 text-blue-600" />
          Vytvořit novou stránku
        </h3>

        <div>
          <label className="block font-semibold mb-1">Název stránky:</label>
          <input
            type="text"
            required
            value={newPage.title}
            onChange={(e) => setNewPage({ ...newPage, title: e.target.value })}
            className="w-full p-2.5 border rounded-xl focus:ring-2 focus:ring-blue-600"
            placeholder="Např. Ochrana práv rodiny"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">URL Slug:</label>
          <input
            type="text"
            required
            value={newPage.slug}
            onChange={(e) => setNewPage({ ...newPage, slug: e.target.value })}
            placeholder="ochrana-prav-rodiny"
            className="w-full p-2.5 border rounded-xl focus:ring-2 focus:ring-blue-600 font-mono"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">SEO Title:</label>
          <input
            type="text"
            value={newPage.seoTitle}
            onChange={(e) => setNewPage({ ...newPage, seoTitle: e.target.value })}
            placeholder="Meta titulek pro vyhledávače"
            className="w-full p-2.5 border rounded-xl focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">SEO Popis:</label>
          <textarea
            value={newPage.seoDescription}
            onChange={(e) => setNewPage({ ...newPage, seoDescription: e.target.value })}
            rows={2}
            placeholder="Meta popis pro vyhledávače"
            className="w-full p-2.5 border rounded-xl focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div>
          <MarkdownEditor
            label="Základní textový obsah"
            value={newPage.content}
            onChange={(val) => setNewPage({ ...newPage, content: val })}
            rows={5}
            placeholder="Obsah stránky v Markdown formátu..."
          />
        </div>

        <button type="submit" className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-black transition-all">
          Uložit novou stránku
        </button>
      </form>
    </div>
  );
};
