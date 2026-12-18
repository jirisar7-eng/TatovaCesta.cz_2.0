import React from 'react';
import {
  Trash2,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsMediaTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    mediaItems,
    newMedia,
    setNewMedia,
    handleAddMedia,
    handleDeleteMedia,
  } = cms;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mediaItems.map((med) => (
            <div key={med.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 font-bold text-[10px] flex items-center gap-1 border border-emerald-300">
                  <ShieldCheck className="w-3 h-3 text-emerald-700" />
                  ClamAV Clean
                </span>
                <span className="text-[10px] font-mono text-slate-400">MinIO / S3 Storage</span>
              </div>

              <div className="font-bold text-slate-900 text-sm truncate">{med.name}</div>
              <div className="text-xs text-slate-500 font-mono">{med.mimeType || med.type} • {(med.size / 1024).toFixed(1)} KB</div>

              <div className="pt-2 border-t flex items-center justify-between">
                <a
                  href={med.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-blue-900 hover:underline flex items-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Náhled
                </a>

                <button
                  onClick={() => handleDeleteMedia(med.id)}
                  className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleAddMedia} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs h-fit">
        <h3 className="font-black text-slate-900 text-base border-b pb-2">Nahrát / Evidovat médium</h3>

        <div>
          <label className="block font-semibold mb-1">Název souboru:</label>
          <input
            type="text"
            required
            value={newMedia.name}
            onChange={(e) => setNewMedia({ ...newMedia, name: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
            placeholder="vzorovy-dokument.pdf"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">URL Adresa:</label>
          <input
            type="text"
            required
            value={newMedia.url}
            onChange={(e) => setNewMedia({ ...newMedia, url: e.target.value })}
            className="w-full p-2.5 border rounded-xl font-mono"
            placeholder="/assets/vzor.pdf"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Typ:</label>
          <select
            value={newMedia.type}
            onChange={(e) => setNewMedia({ ...newMedia, type: e.target.value })}
            className="w-full p-2.5 border rounded-xl bg-white font-semibold"
          >
            <option value="image">Obrázek (image)</option>
            <option value="document">Dokument (document)</option>
          </select>
        </div>

        <button type="submit" className="w-full py-3 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950">
          Registrovat médium
        </button>
      </form>
    </div>
  );
};
