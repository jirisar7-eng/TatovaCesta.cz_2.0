import React from 'react';
import {
  Trash2,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsCategoriesTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    categories,
    newCategory,
    setNewCategory,
    handleCreateCategory,
    handleDeleteCategory,
  } = cms;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-3">
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">Název</th>
                <th className="p-3.5">Slug</th>
                <th className="p-3.5">Typ</th>
                <th className="p-3.5">Popis</th>
                <th className="p-3.5 text-right">Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-bold text-slate-900">{c.name}</td>
                  <td className="p-3.5 font-mono text-slate-500">/{c.slug}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px] uppercase">
                      {c.type}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600">{c.description || '-'}</td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => handleDeleteCategory(c.id)}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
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

      <form onSubmit={handleCreateCategory} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs h-fit">
        <h3 className="font-black text-slate-900 text-base border-b pb-2">Přidat novou kategorii</h3>

        <div>
          <label className="block font-semibold mb-1">Název kategorie:</label>
          <input
            type="text"
            required
            value={newCategory.name}
            onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Slug:</label>
          <input
            type="text"
            required
            value={newCategory.slug}
            onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
            className="w-full p-2.5 border rounded-xl font-mono"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Typ:</label>
          <select
            value={newCategory.type}
            onChange={(e) => setNewCategory({ ...newCategory, type: e.target.value })}
            className="w-full p-2.5 border rounded-xl bg-white font-semibold"
          >
            <option value="article">Články (article)</option>
            <option value="faq">FAQ (faq)</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Popis:</label>
          <textarea
            value={newCategory.description}
            onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
            rows={2}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <button type="submit" className="w-full py-3 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950">
          Přidat kategorii
        </button>
      </form>
    </div>
  );
};
