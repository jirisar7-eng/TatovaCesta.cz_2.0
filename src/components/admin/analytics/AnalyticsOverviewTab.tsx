import React from 'react';
import {
  Users,
  Eye,
  TrendingUp,
  Layers,
  ToggleLeft,
  Zap,
  Activity,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsOverviewTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, real, sim, pub, handleDisableSimulationImmediate } = analytics;
  return (
    <>
      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && real && (
        <div className="space-y-6">
          {/* Top Key Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Aktivní právě teď</span>
                <span className="p-2.5 bg-emerald-50 rounded-2xl text-emerald-600 border border-emerald-100">
                  <Activity className="w-5 h-5 animate-pulse" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{real.activeVisitorsNow}</span>
                <span className="text-xs text-slate-500 font-medium">posledních 15 min</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">Unikátních aktivních relací v reálném čase</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Návštěvy dnes</span>
                <span className="p-2.5 bg-blue-50 rounded-2xl text-blue-900 border border-blue-100">
                  <Users className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{real.visitsToday}</span>
                <span className="text-xs text-slate-500 font-medium">relací</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500 mt-2">
                <span>Anonymní: {real.anonymousVisitsToday}</span>
                <span>Registrovaní: {real.registeredVisitsToday}</span>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Zobrazení stránek</span>
                <span className="p-2.5 bg-purple-50 rounded-2xl text-purple-700 border border-purple-100">
                  <Eye className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{real.pageViewsToday}</span>
                <span className="text-xs text-slate-500 font-medium">dnes</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">Celkem v historii: {real.pageViewsTotal}</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Úspěšnost nástrojů</span>
                <span className="p-2.5 bg-amber-50 rounded-2xl text-amber-600 border border-amber-100">
                  <TrendingUp className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{real.completedFeaturesCount}</span>
                <span className="text-xs text-slate-500 font-medium">dokončení</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Průměrný čas: {real.avgTimeInFeatureSeconds ? `${real.avgTimeInFeatureSeconds}s` : 'N/A'}
              </p>
            </div>
          </div>

          {/* Real vs Public Comparison Banner */}
          <div className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                    Dual-View Architecture
                  </span>
                  <span className="text-xs text-slate-400">
                    Simulace veřejné aktivity:{' '}
                    <strong className={sim?.enabled ? 'text-amber-400' : 'text-emerald-400'}>
                      {sim?.enabled ? 'AKTIVNÍ' : 'VYPNUTÁ'}
                    </strong>
                  </span>
                </div>
                <h3 className="text-lg font-black mt-1">Porovnání: Reálná data vs. Veřejný widget</h3>
              </div>
              {sim?.enabled && (
                <button
                  onClick={handleDisableSimulationImmediate}
                  className="px-4 py-2 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs transition-colors flex items-center gap-2"
                >
                  <ToggleLeft className="w-4 h-4" />
                  Okamžitý Killswitch simulace
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-800 text-xs">
              <div>
                <span className="text-slate-400">Aktivní (Realita / Widget):</span>
                <p className="text-base font-bold text-white mt-0.5">
                  {real.activeVisitorsNow} <span className="text-slate-400">/</span> {pub?.activeVisitorsNow}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Návštěvy dnes (Realita / Widget):</span>
                <p className="text-base font-bold text-white mt-0.5">
                  {real.visitsToday} <span className="text-slate-400">/</span> {pub?.visitsToday}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Zobrazení stránek (Realita / Widget):</span>
                <p className="text-base font-bold text-white mt-0.5">
                  {real.pageViewsToday} <span className="text-slate-400">/</span> {pub?.pageViewsToday}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Využití nástrojů (Realita / Widget):</span>
                <p className="text-base font-bold text-white mt-0.5">
                  {real.completedFeaturesCount} <span className="text-slate-400">/</span> {pub?.featureUsesToday}
                </p>
              </div>
            </div>
          </div>

          {/* Section & Feature Top Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Sections */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-4">
                <Layers className="w-4 h-4 text-blue-900" />
                Nejnavštěvovanější sekce portálu
              </h3>
              <div className="space-y-3">
                {real.topSections.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Zatím žádná zaznamenaná data.</p>
                ) : (
                  real.topSections.map((sec, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-900 font-bold text-xs flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <code className="text-xs font-semibold text-slate-800">{sec.route}</code>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 bg-white border border-slate-200 rounded-xl text-slate-700">
                        {sec.count} zobrazení
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Top Features */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-amber-500" />
                Využívání interaktivních nástrojů
              </h3>
              <div className="space-y-3">
                {real.topFeatures.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Zatím žádné spuštění nástrojů.</p>
                ) : (
                  real.topFeatures.map((feat, idx) => (
                    <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900">{feat.label}</span>
                        <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">
                          {feat.completedCount} dokončeno
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Otevření: {feat.count}</span>
                        <span>
                          Úspěšnost:{' '}
                          {feat.count > 0 ? `${Math.round((feat.completedCount / feat.count) * 100)} %` : '0 %'}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
