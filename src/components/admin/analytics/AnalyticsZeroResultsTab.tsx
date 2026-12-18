import React from 'react';
import {
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsZeroResultsTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, searchData } = analytics;
  return (
    <>
      {/* TAB 5: ZERO RESULTS (Hledání bez výsledku) */}
      {activeTab === 'zero_results' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-rose-700 uppercase tracking-wider bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                Obsahové mezery (Content Gaps)
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900">Dotazy s nulovým výsledkem (Zero-Result Searches)</h3>
            <p className="text-xs text-slate-500 mt-1">
              Přehled dotazů, které uživatelé na portálu hledají, ale systém pro ně nenašel žádný relevantní judikát,
              článek ani vzor. Klíčový podklad pro rozvoj obsahu portálu.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <th className="pb-3">Hledaný dotaz</th>
                    <th className="pb-3">Počet neúspěšných hledání</th>
                    <th className="pb-3">Doporučená akce administrátora</th>
                    <th className="pb-3">Naposledy hledáno</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {searchData?.zeroResultQueries.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        Skvělá zpráva! V tomto období nebyly zaznamenány žádné neúspěšné vyhledávací dotazy.
                      </td>
                    </tr>
                  ) : (
                    searchData?.zeroResultQueries.map((zq, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 font-bold text-rose-900">"{zq.query}"</td>
                        <td className="py-3 font-black text-slate-900">{zq.count}×</td>
                        <td className="py-3 text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium bg-blue-50 text-blue-900 px-2 py-0.5 rounded-md border border-blue-100">
                            <Sparkles className="w-3 h-3 text-amber-500" />
                            Doplnit článek / vzor k tématu "{zq.query}"
                          </span>
                        </td>
                        <td className="py-3 text-slate-400">
                          {new Date(zq.lastSearchedAt).toLocaleString('cs-CZ')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
