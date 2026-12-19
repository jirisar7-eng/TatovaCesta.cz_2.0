import React from 'react';
import {
  RefreshCw,
  Layers,
} from 'lucide-react';
import type { QADashboardState } from './useQADashboard';

export const QARegistryTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    registryItems, fetchRegistry,
  } = qa;
  return (
    <>
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-purple-600" />
              Persistentní QA Registr & Graf Závislostí (PostgreSQL)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Sledování stavů prvků: VERIFIED, CHANGED, INVALIDATED, NOT_TESTED, FAILED, SKIPPED, DISCOVERED. NOT_TESTED znamená neověřeno (prvek se jednotlivě netestoval), FAILED jen skutečné selhání konkrétního prvku.
            </p>
          </div>
          <button
            onClick={fetchRegistry}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer border border-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Obnovit Registr
          </button>
        </div>

        {/* Status counts summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-2 border-t border-slate-100">
          <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 text-center">
            <span className="text-[10px] font-bold text-emerald-800 uppercase">VERIFIED</span>
            <div className="text-xl font-black text-emerald-700">
              {registryItems.filter(i => i.status === 'VERIFIED').length}
            </div>
          </div>
          <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 text-center">
            <span className="text-[10px] font-bold text-amber-800 uppercase">CHANGED</span>
            <div className="text-xl font-black text-amber-700">
              {registryItems.filter(i => i.status === 'CHANGED').length}
            </div>
          </div>
          <div className="bg-orange-50 p-3 rounded-2xl border border-orange-200 text-center">
            <span className="text-[10px] font-bold text-orange-800 uppercase">INVALIDATED</span>
            <div className="text-xl font-black text-orange-700">
              {registryItems.filter(i => i.status === 'INVALIDATED').length}
            </div>
          </div>
          <div className="bg-slate-100 p-3 rounded-2xl border border-slate-300 text-center">
            <span className="text-[10px] font-bold text-slate-700 uppercase">NOT_TESTED</span>
            <div className="text-xl font-black text-slate-600">
              {registryItems.filter(i => i.status === 'NOT_TESTED').length}
            </div>
          </div>
          <div className="bg-rose-50 p-3 rounded-2xl border border-rose-200 text-center">
            <span className="text-[10px] font-bold text-rose-800 uppercase">FAILED</span>
            <div className="text-xl font-black text-rose-700">
              {registryItems.filter(i => i.status === 'FAILED').length}
            </div>
          </div>
          <div className="bg-blue-50 p-3 rounded-2xl border border-blue-200 text-center">
            <span className="text-[10px] font-bold text-blue-800 uppercase">SKIPPED</span>
            <div className="text-xl font-black text-blue-700">
              {registryItems.filter(i => i.status === 'SKIPPED').length}
            </div>
          </div>
          <div className="bg-purple-50 p-3 rounded-2xl border border-purple-200 text-center">
            <span className="text-[10px] font-bold text-purple-800 uppercase">DISCOVERED</span>
            <div className="text-xl font-black text-purple-700">
              {registryItems.filter(i => i.status === 'DISCOVERED').length}
            </div>
          </div>
        </div>
      </div>

      {/* Registry Items Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
          Registrované Prvky ({registryItems.length})
        </h4>

        {registryItems.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-8">
            Registr je prázdný. Klikněte na &quot;⚡ SPUSTIT INCREMENTAL QA&quot; nebo &quot;▶ SPUSTIT FULL QA&quot; pro inicializaci.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500 bg-slate-50">
                  <th className="p-3 rounded-l-xl">Typ</th>
                  <th className="p-3">Klíč Prvku</th>
                  <th className="p-3">Stav Auditu</th>
                  <th className="p-3">Obsahový Hash SHA-256</th>
                  <th className="p-3">Závislosti</th>
                  <th className="p-3 rounded-r-xl">Poslední Ověření</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registryItems.map((item) => (
                  <tr key={item.id || item.key} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono text-[11px] font-bold text-slate-700">
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-800">
                        {item.type}
                      </span>
                    </td>
                    <td className="p-3 font-medium text-slate-900 font-mono">
                      {item.key}
                    </td>
                    <td className="p-3">
                      {item.status === 'VERIFIED' && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                          ✓ VERIFIED
                        </span>
                      )}
                      {item.status === 'CHANGED' && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          ⚡ CHANGED
                        </span>
                      )}
                      {item.status === 'INVALIDATED' && (
                        <span className="px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200 text-[10px] font-bold">
                          ⚠️ INVALIDATED
                        </span>
                      )}
                      {item.status === 'NOT_TESTED' && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 border border-slate-300 text-[10px] font-bold">
                          ? NOT_TESTED
                        </span>
                      )}
                      {item.status === 'FAILED' && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-bold">
                          ✕ FAILED
                        </span>
                      )}
                      {item.status === 'SKIPPED' && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-bold">
                          ⏭ SKIPPED
                        </span>
                      )}
                      {item.status === 'DISCOVERED' && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 text-[10px] font-bold">
                          🔍 DISCOVERED
                        </span>
                      )}
                      {!['VERIFIED','CHANGED','INVALIDATED','NOT_TESTED','FAILED','SKIPPED','DISCOVERED'].includes(item.status) && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-bold">
                          {item.status}
                        </span>
                      )}
                    </td>
                    <td className="p-3 font-mono text-[10px] text-slate-500">
                      {item.contentHash ? `${item.contentHash.slice(0, 16)}...` : '-'}
                    </td>
                    <td className="p-3 font-mono text-[10px] text-slate-600">
                      {item.dependencies?.length || 0} vnějších vazeb
                    </td>
                    <td className="p-3 text-[11px] text-slate-500">
                      {item.lastVerifiedAt ? new Date(item.lastVerifiedAt).toLocaleString('cs-CZ') : 'Zatím neověřeno'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
    </>
  );
};
