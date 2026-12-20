import React from 'react';
import {
  Filter,
  AlertTriangle,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsFunnelsTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, funnelData, selectedFunnelId, setSelectedFunnelId, fetchFunnelStats } = analytics;
  return (
    <>
      {/* TAB 3: FUNNEL ANALYTICS */}
      {activeTab === 'funnels' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-blue-900" />
                Konverzní trychtýře (Funnel Analytics)
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Krok za krokem analýza dokončení a opuštění klíčových generátorů a formulářů.
              </p>
            </div>

            {/* Funnel Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Zvolit funkci:</span>
              <select
                value={selectedFunnelId}
                onChange={(e) => {
                  setSelectedFunnelId(e.target.value);
                  fetchFunnelStats(e.target.value);
                }}
                className="bg-slate-50 border border-slate-300 rounded-2xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-900"
              >
                <option value="generator_podani">Generátor podání k soudu</option>
                <option value="alimony_calculator">Kalkulačka výživného</option>
                <option value="care_simulator">Plánovač střídavé péče</option>
                <option value="consultation_booking">Rezervace konzultace</option>
              </select>
            </div>
          </div>

          {/* Funnel Summary Header */}
          {funnelData && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-500 uppercase">Zahájení trychtýře</span>
                <p className="text-2xl font-black text-slate-900 mt-1">{funnelData.totalStarts}</p>
              </div>
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-500 uppercase">Dokončení trychtýře</span>
                <p className="text-2xl font-black text-emerald-700 mt-1">{funnelData.totalCompletions}</p>
              </div>
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-500 uppercase">Míra dokončení (Completion Rate)</span>
                <p className="text-2xl font-black text-blue-900 mt-1">{funnelData.completionRate === null ? '—' : `${funnelData.completionRate} %`}</p>
              </div>
              <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm">
                <span className="text-xs font-bold text-slate-500 uppercase">Míra opuštění (Abandonment)</span>
                <p className="text-2xl font-black text-rose-600 mt-1">{funnelData.abandonmentRate === null ? '—' : `${funnelData.abandonmentRate} %`}</p>
              </div>
            </div>
          )}

          {/* Funnel Step-by-Step Visualization */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h4 className="text-sm font-black text-slate-900 mb-6">
              Průchod jednotlivými kroky: {funnelData?.title}
            </h4>

            {funnelData?.biggestDropOffStep && (
              <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3 text-amber-900 text-xs">
                <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <div>
                  <strong className="font-bold">Kritické místo odchodu (Drop-off bottleneck):</strong> Největší
                  procento uživatelů ({funnelData.biggestDropOffStep.dropOffRate === null ? '—' : `${funnelData.biggestDropOffStep.dropOffRate} %`}, tj.{' '}
                  {funnelData.biggestDropOffStep.dropOffCount} uživatelů) opouští proces v kroku č.{' '}
                  {funnelData.biggestDropOffStep.stepIndex} ({funnelData.biggestDropOffStep.stepName}).
                </div>
              </div>
            )}

            <div className="space-y-6">
              {funnelData?.steps.map((step, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-bold gap-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-blue-900 text-white flex items-center justify-center text-xs">
                        {step.stepIndex}
                      </span>
                      <span className="text-slate-900 text-sm font-bold">{step.stepName}</span>
                    </div>
                    <div className="flex items-center gap-3 text-slate-600">
                      <span>{step.count} uživatelů</span>
                      <span className="text-blue-900 font-bold">({step.conversionFromFirstStep === null ? '—' : `${step.conversionFromFirstStep} % z celku`})</span>
                      {step.dropOffCount > 0 && (
                        <span className="text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded-md">
                          - {step.dropOffCount} odchodů ({step.dropOffRate === null ? '—' : `${step.dropOffRate} %`})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex">
                    <div
                      className="bg-blue-900 h-full transition-all duration-500 rounded-l-full"
                      style={{ width: `${step.conversionFromFirstStep === null ? 0 : Math.max(2, step.conversionFromFirstStep)}%` }}
                    ></div>
                    {(step.dropOffRate ?? 0) > 0 && (
                      <div
                        className="bg-rose-400 h-full opacity-60"
                        style={{ width: `${Math.max(1, (step.dropOffCount / (funnelData.totalStarts || 1)) * 100)}%` }}
                      ></div>
                    )}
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
