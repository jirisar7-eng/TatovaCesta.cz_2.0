import React from 'react';
import {
  Search,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsSearchTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, searchData } = analytics;
  return (
    <>
      {/* TAB 4: SEARCH INTELLIGENCE */}
      {activeTab === 'search' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Search className="w-5 h-5 text-blue-900" />
              Search Intelligence (Analýza vyhledávání)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Statistika hledaných právních výrazů a judikatury v portálu. Dotazy jsou striktně sanitizovány bez PII.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-6">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Celkem hledání</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{searchData?.totalSearches || 0}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Unikátních výrazů</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{searchData?.uniqueQueriesCount || 0}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Průměrně výsledků</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{searchData?.avgResultsCount || 0}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Podíl bez výsledku</span>
                <p className="text-2xl font-black text-rose-600 mt-1">{searchData?.zeroResultsRate || 0} %</p>
              </div>
            </div>
          </div>

          {/* Top Search Queries Table */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h4 className="text-sm font-black text-slate-900 mb-4">Nejčastější vyhledávané výrazy</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <th className="pb-3">Hledaný výraz</th>
                    <th className="pb-3">Počet hledání</th>
                    <th className="pb-3">Průměr výsledků</th>
                    <th className="pb-3">Stav výsledků</th>
                    <th className="pb-3">Naposledy hledáno</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {searchData?.topQueries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        Zatím žádné vyhledávací dotazy.
                      </td>
                    </tr>
                  ) : (
                    searchData?.topQueries.map((q, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 font-bold text-slate-900">"{q.query}"</td>
                        <td className="py-3 font-semibold text-slate-700">{q.count}×</td>
                        <td className="py-3 text-slate-600">{q.resultsCountAvg}</td>
                        <td className="py-3">
                          {q.hasResults ? (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md font-bold">
                              Nalezeno
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-md font-bold">
                              0 výsledků
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-slate-400">
                          {new Date(q.lastSearchedAt).toLocaleString('cs-CZ')}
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
