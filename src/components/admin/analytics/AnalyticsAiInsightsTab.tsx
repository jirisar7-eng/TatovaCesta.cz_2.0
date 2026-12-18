import React from 'react';
import {
  Sparkles,
  AlertTriangle,
  BrainCircuit,
} from 'lucide-react';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsAiInsightsTab: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, aiInsights } = analytics;
  return (
    <>
      {/* TAB 8: AI INSIGHTS DATA PREPARATION */}
      {activeTab === 'ai_insights' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-purple-700 uppercase tracking-wider bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200 flex items-center gap-1.5">
                <BrainCircuit className="w-3.5 h-3.5" />
                Aggregated AI-Ready Data Layer
              </span>
            </div>
            <h3 className="text-lg font-black text-slate-900">Příprava pro AI Studio & Automatická doporučení</h3>
            <p className="text-xs text-slate-500 mt-1">
              Bezpečně agregovaná data připravená pro budoucí lokální nebo AI analýzu. Žádná surová uživatelská data
              nejsou odesílána externím službám.
            </p>
          </div>

          {aiInsights && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Content Gaps */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Identifikované obsahové mezery
                </h4>
                <div className="space-y-2">
                  {aiInsights.missingContentTopics.length === 0 ? (
                    <p className="text-xs text-slate-500">Žádné identifikované mezery.</p>
                  ) : (
                    aiInsights.missingContentTopics.map((m, idx) => (
                      <div key={idx} className="p-3 bg-amber-50 border border-amber-100 rounded-2xl text-xs">
                        <div className="flex items-center justify-between font-bold text-amber-900">
                          <span>Téma: "{m.topic}"</span>
                          <span>{m.queryCount} neúspěšných hledání</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Funnel Bottlenecks */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
                <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Kritická místa procesů (Bottlenecks)
                </h4>
                <div className="space-y-2">
                  {aiInsights.funnelBottlenecks.length === 0 ? (
                    <p className="text-xs text-slate-500">Žádné kritické bottlenecks nebyly detekovány.</p>
                  ) : (
                    aiInsights.funnelBottlenecks.map((b, idx) => (
                      <div key={idx} className="p-3 bg-rose-50 border border-rose-100 rounded-2xl text-xs space-y-1">
                        <div className="font-bold text-rose-900">
                          {b.funnelTitle} → Krok "{b.dropOffStep}" ({b.dropOffPercentage} % odchodů)
                        </div>
                        <p className="text-slate-600 font-medium">{b.recommendation}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
};
