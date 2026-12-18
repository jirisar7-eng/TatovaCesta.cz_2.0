import React from 'react';
import {
  TrendingUp,
  Compass,
  ArrowRight,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsJourneyTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, journeyData } = analytics;
  return (
    <>
      {/* TAB 2: USER JOURNEY */}
      {activeTab === 'journey' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-900" />
              Rekonstrukce cest návštěvníků (User Journey)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Agregovaná analýza anonymních průchodů webem: vstupní a výstupní stránky, tranzice a nejčastější sekvence.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Analyzovaných relací</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{journeyData?.totalSessionsAnalyzed || 0}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Průměrně kroků na návštěvu</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{journeyData?.avgStepsPerSession || 0}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500 uppercase">Průměrná délka session</span>
                <p className="text-2xl font-black text-slate-900 mt-1">
                  {journeyData?.avgSessionDurationSeconds
                    ? `${Math.floor(journeyData.avgSessionDurationSeconds / 60)}m ${journeyData.avgSessionDurationSeconds % 60}s`
                    : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Entry Pages */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h4 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-emerald-600" />
                Nejčastější vstupní stránky (Landing pages)
              </h4>
              <div className="space-y-2">
                {journeyData?.entryPages.map((entry, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                    <code className="font-bold text-slate-800">{entry.route}</code>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-500">{entry.count}×</span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold">
                        {entry.percentage} %
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Exit Pages */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h4 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-2">
                <ArrowRight className="w-4 h-4 text-rose-600" />
                Nejčastější výstupní stránky (Exit pages)
              </h4>
              <div className="space-y-2">
                {journeyData?.exitPages.map((exit, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                    <code className="font-bold text-slate-800">{exit.route}</code>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-500">{exit.count}×</span>
                      <span className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 font-bold">
                        {exit.percentage} %
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Top User Journey Paths */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h4 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-900" />
              Nejčastější kompletní sekvence (Top Flow Paths)
            </h4>
            <div className="space-y-3">
              {journeyData?.topPaths.map((p, idx) => (
                <div key={idx} className="p-3 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-800">
                    {p.path.map((step, sIdx) => (
                      <React.Fragment key={sIdx}>
                        <span className="px-2 py-1 bg-white rounded-lg border border-slate-200 shadow-2xs">
                          {step}
                        </span>
                        {sIdx < p.path.length - 1 && <ArrowRight className="w-3 h-3 text-slate-400" />}
                      </React.Fragment>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 self-end md:self-center">
                    <span className="text-xs text-slate-500 font-bold">{p.count} relací</span>
                    <span className="text-xs px-2 py-0.5 rounded-lg bg-blue-100 text-blue-900 font-black">
                      {p.percentage} %
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
