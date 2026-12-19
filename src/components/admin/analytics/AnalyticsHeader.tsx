import React from 'react';
import {
  BarChart2,
  Sliders,
  ShieldCheck,
  Search,
  CheckCircle2,
  Layers,
  Compass,
  Filter,
  AlertTriangle,
  UserCheck,
  Calendar,
  RefreshCw,
  HelpCircle,
  BrainCircuit,
} from 'lucide-react';
import { AnalyticsTimeRange } from '../../../types';
import type { AnalyticsState } from './useAnalyticsManager';

export const AnalyticsHeader: React.FC<{ analytics: AnalyticsState }> = ({ analytics }) => {
  const { activeTab, setActiveTab, timeRange, setTimeRange, successMessage, errorMessage, fetchOverviewStats, fetchDetailedStats, fetchJourneyStats, fetchFunnelStats, fetchSearchStats, fetchFeatureStats, fetchAiInsights } = analytics;
  return (
    <>
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Analytics 2.0 • User Journey & Search Intelligence
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Analytika a Návštěvnost Portálu
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Sledování reálného chování návštěvníků, konverzních trychtýřů, vyhledávání a funkčních mezer s absolutním
            dodržením Zero-PII soukromí.
          </p>
        </div>

        {/* Global Time Range Filter */}
        <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
          <Calendar className="w-4 h-4 text-slate-500 ml-2" />
          <span className="text-xs font-semibold text-slate-600 mr-1 hidden sm:inline">Období:</span>
          {(
            [
              { id: 'today', label: 'Dnes' },
              { id: '7d', label: '7 dní' },
              { id: '30d', label: '30 dní' },
              { id: 'all', label: 'Vše' },
            ] as { id: AnalyticsTimeRange; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTimeRange(t.id)}
              className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                timeRange === t.id
                  ? 'bg-blue-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            onClick={() => {
              fetchOverviewStats();
              fetchDetailedStats();
              fetchJourneyStats();
              fetchFunnelStats();
              fetchSearchStats();
              fetchFeatureStats();
              fetchAiInsights();
            }}
            title="Aktualizovat data"
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors ml-1"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800 text-sm font-medium">
          <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: 'detailed', label: 'Detailní statistiky', icon: BarChart2 },
          { id: 'overview', label: '1. Přehled & Realita', icon: BarChart2 },
          { id: 'journey', label: '2. User Journey (Cesty)', icon: Compass },
          { id: 'funnels', label: '3. Konverzní Funnels', icon: Filter },
          { id: 'search', label: '4. Vyhledávání', icon: Search },
          { id: 'zero_results', label: '5. Hledání bez výsledku', icon: HelpCircle },
          { id: 'features', label: '6. Nástroje & Moduly', icon: Layers },
          { id: 'user_history', label: '7. Uživatelé & Historie', icon: UserCheck },
          { id: 'ai_insights', label: '8. AI Příprava & Mezery', icon: BrainCircuit },
          { id: 'simulation', label: '9. Nastavení & Simulace', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`min-h-11 flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all ${
                isActive
                  ? 'bg-blue-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>
    </>
  );
};
