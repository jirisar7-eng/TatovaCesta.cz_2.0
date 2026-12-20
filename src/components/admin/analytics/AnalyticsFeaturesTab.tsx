import React from 'react';
import {
  Layers,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsFeaturesTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, featureData } = analytics;
  return (
    <>
      {/* TAB 6: FEATURES DEEP ANALYTICS */}
      {activeTab === 'features' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-900" />
              Kompletní analytika modulů a interaktivních nástrojů
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Podrobný přehled využití jednotlivých funkcí portálu, průměrná doba práce a míra dokončení.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <th className="pb-3">Nástroj / Modul</th>
                    <th className="pb-3">Otevření</th>
                    <th className="pb-3">Interakce</th>
                    <th className="pb-3">Dokončení</th>
                    <th className="pb-3">Míra dokončení</th>
                    <th className="pb-3">Průměrný čas</th>
                    <th className="pb-3">Unikátní uživatelé</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {featureData.map((f, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 font-bold text-slate-900">
                        {f.label}
                        <code className="block text-2xs text-slate-400 font-normal">{f.featureId}</code>
                      </td>
                      <td className="py-3.5 font-semibold text-slate-700">{f.openCount}</td>
                      <td className="py-3.5 text-slate-600">{f.useCount}</td>
                      <td className="py-3.5 font-bold text-emerald-700">{f.completeCount}</td>
                      <td className="py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold ${
                            (f.completionRate ?? -1) >= 50
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {f.completionRate === null ? '—' : `${f.completionRate} %`}
                        </span>
                      </td>
                      <td className="py-3.5 text-slate-600">
                        {f.avgDurationSeconds === null ? '—' : `${f.avgDurationSeconds}s`}
                      </td>
                      <td className="py-3.5 text-slate-600 font-semibold">{f.uniqueUsersCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
