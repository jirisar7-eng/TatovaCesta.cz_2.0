import React from 'react';
import {
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsNavTab: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    navItems,
    newNavItem,
    setNewNavItem,
    handleCreateNavItem,
    handleDeleteNavItem,
  } = cms;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Navigation Notice Banner */}
      <div className="lg:col-span-3 bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-center gap-3 text-xs text-blue-950 shadow-2xs">
        <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0" />
        <div>
          <span className="font-bold block">Autoritativní zdroj navigace portálu</span>
          <span className="text-[11px] text-blue-800">
            Navigace portálu je autoritativně řízena centrálním konfiguračním souborem <code className="bg-blue-100 px-1 py-0.5 rounded font-mono font-bold">src/config/navigation.ts</code> (Fáze 02). Níže uvedené databázové záznamy jsou archivní a zachovány pro zpětnou kompatibilitu.
          </span>
        </div>
      </div>

      <div className="lg:col-span-2 space-y-3">
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[500px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Pořadí</th>
                  <th className="p-3.5">Klíč / Štítek</th>
                  <th className="p-3.5">Cílová URL</th>
                  <th className="p-3.5">Cíl</th>
                  <th className="p-3.5 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {navItems.map((nav) => (
                  <tr key={nav.id} className="hover:bg-slate-50">
                    <td className="p-3.5 font-bold font-mono text-slate-900">#{nav.order}</td>
                    <td className="p-3.5 font-bold text-slate-900">{nav.labelKey}</td>
                    <td className="p-3.5 font-mono text-slate-500">{nav.url}</td>
                    <td className="p-3.5 text-slate-600">{nav.target}</td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleDeleteNavItem(nav.id)}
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
      </div>

      <form onSubmit={handleCreateNavItem} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4 text-xs h-fit">
        <h3 className="font-black text-slate-900 text-base border-b pb-2">Přidat položku menu</h3>

        <div>
          <label className="block font-semibold mb-1">Štítek / Klíč:</label>
          <input
            type="text"
            required
            value={newNavItem.labelKey}
            onChange={(e) => setNewNavItem({ ...newNavItem, labelKey: e.target.value })}
            className="w-full p-2.5 border rounded-xl"
            placeholder="Např. Ochrana práv"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">URL adresa:</label>
          <input
            type="text"
            required
            value={newNavItem.url}
            onChange={(e) => setNewNavItem({ ...newNavItem, url: e.target.value })}
            className="w-full p-2.5 border rounded-xl font-mono"
            placeholder="/pages/ochrana-prav neboli #oddil"
          />
        </div>

        <div>
          <label className="block font-semibold mb-1">Cíl okna (Target):</label>
          <select
            value={newNavItem.target}
            onChange={(e) => setNewNavItem({ ...newNavItem, target: e.target.value })}
            className="w-full p-2.5 border rounded-xl bg-white font-semibold"
          >
            <option value="_self">Stejné okno (_self)</option>
            <option value="_blank">Nové okno (_blank)</option>
          </select>
        </div>

        <button type="submit" className="w-full py-3 bg-blue-900 text-white rounded-xl font-bold hover:bg-blue-950">
          Přidat do navigace
        </button>
      </form>
    </div>
  );
};
