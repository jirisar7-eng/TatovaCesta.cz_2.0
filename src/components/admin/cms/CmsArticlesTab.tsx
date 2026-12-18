import React from 'react';
import {
  Trash2,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsArticlesTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    articles,
    categories,
    newArticle,
    setNewArticle,
    handleCreateArticle,
    handleTogglePublishArticle,
    handleDeleteArticle,
  } = cms;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">Název článku</th>
                <th className="p-3.5">Kategorie</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Datum</th>
                <th className="p-3.5 text-right">Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {articles.map((art) => (
                <tr key={art.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-bold text-slate-900">{art.title}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-900 font-bold text-[10px]">
                      {art.category}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <button
                      onClick={() => handleTogglePublishArticle(art)}
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        art.published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {art.published ? 'Publikováno' : 'Koncept'}
                    </button>
                  </td>
                  <td className="p-3.5 text-slate-500 font-mono">
                    {new Date(art.createdAt).toLocaleDateString('cs-CZ')}
                  </td>
                  <td className="p-3.5 text-right">
                    <button
                      onClick={() => handleDeleteArticle(art.id)}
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

      <form onSubmit={handleCreateArticle} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs h-fit">
        <h3 className="font-black text-slate-900 text-base border-b pb-2">Vytvořit nový článek</h3>

        <div>
          <label className="block font-semibold mb-1">Název článku:</label>
          <input
            type="text"
            required
            value={newArticle.title}
            onChange={(e) => setNewArticle({ ...newArticle, title: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">URL Slug:</label>
          <input
            type="text"
            required
            value={newArticle.slug}
            onChange={(e) => setNewArticle({ ...newArticle, slug: e.target.value })}
            className="w-full p-2.5 border rounded-xl font-mono"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Kategorie:</label>
          <select
            value={newArticle.category}
            onChange={(e) => setNewArticle({ ...newArticle, category: e.target.value })}
            className="w-full p-2.5 border rounded-xl bg-white font-semibold"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Stručné shrnutí:</label>
          <input
            type="text"
            value={newArticle.summary}
            onChange={(e) => setNewArticle({ ...newArticle, summary: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Obsah článku:</label>
          <textarea
            value={newArticle.content}
            onChange={(e) => setNewArticle({ ...newArticle, content: e.target.value })}
            rows={5}
            className="w-full p-2.5 border rounded-xl"
          />
        </div>

        <button type="submit" className="w-full py-3 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950">
          Uložit článek
        </button>
      </form>
    </div>
  );
};
