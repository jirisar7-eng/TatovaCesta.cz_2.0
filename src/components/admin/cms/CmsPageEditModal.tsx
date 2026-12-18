import React from 'react';
import {
  Save,
  X,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsPageEditModal: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    editingPage,
    setEditingPage,
    handleUpdatePage,
  } = cms;
  if (!editingPage) return null;
  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="font-black text-slate-900 text-base">Upravit stránku</h3>
          <button onClick={() => setEditingPage(null)} className="p-1 hover:bg-slate-100 rounded-lg">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Název:</label>
            <input
              type="text"
              value={editingPage.title || ''}
              onChange={(e) => setEditingPage({ ...editingPage, title: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Slug:</label>
            <input
              type="text"
              value={editingPage.slug || ''}
              onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
              className="w-full p-2.5 border rounded-xl font-mono"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">SEO Title:</label>
            <input
              type="text"
              value={editingPage.seoTitle || ''}
              onChange={(e) => setEditingPage({ ...editingPage, seoTitle: e.target.value })}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">SEO Popis:</label>
            <textarea
              value={editingPage.seoDescription || ''}
              onChange={(e) => setEditingPage({ ...editingPage, seoDescription: e.target.value })}
              rows={2}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>

          <div>
            <label className="block font-semibold mb-1">Obsah:</label>
            <textarea
              value={editingPage.content || ''}
              onChange={(e) => setEditingPage({ ...editingPage, content: e.target.value })}
              rows={4}
              className="w-full p-2.5 border rounded-xl"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            onClick={() => setEditingPage(null)}
            className="px-4 py-2 border rounded-xl font-bold text-xs hover:bg-slate-50"
          >
            Zrušit
          </button>
          <button
            onClick={() => handleUpdatePage(editingPage.id!, editingPage)}
            className="px-5 py-2 bg-blue-900 text-white rounded-xl font-bold text-xs hover:bg-blue-950 flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Uložit změny
          </button>
        </div>
      </div>
    </div>
  );
};
