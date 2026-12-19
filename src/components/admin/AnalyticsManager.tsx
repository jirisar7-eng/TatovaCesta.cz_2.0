import React from 'react';
import { useAnalyticsManager } from './analytics/useAnalyticsManager';
import { AnalyticsHeader } from './analytics/AnalyticsHeader';
import { AnalyticsDetailedTab } from './analytics/AnalyticsDetailedTab';
import { AnalyticsOverviewTab } from './analytics/AnalyticsOverviewTab';
import { AnalyticsJourneyTab } from './analytics/AnalyticsJourneyTab';
import { AnalyticsFunnelsTab } from './analytics/AnalyticsFunnelsTab';
import { AnalyticsSearchTab } from './analytics/AnalyticsSearchTab';
import { AnalyticsZeroResultsTab } from './analytics/AnalyticsZeroResultsTab';
import { AnalyticsFeaturesTab } from './analytics/AnalyticsFeaturesTab';
import { AnalyticsUserHistoryTab } from './analytics/AnalyticsUserHistoryTab';
import { AnalyticsAiInsightsTab } from './analytics/AnalyticsAiInsightsTab';
import { AnalyticsSimulationTab } from './analytics/AnalyticsSimulationTab';

export const AnalyticsManager: React.FC = () => {
  const analytics = useAnalyticsManager();
  const { loading, overviewData } = analytics;

  if (loading && !overviewData) {
    return (
      <div className="min-h-[400px] flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-900"></div>
          <span className="text-sm font-semibold text-slate-600">Načítání analytického dashboardu 2.0...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AnalyticsHeader analytics={analytics} />
      <AnalyticsDetailedTab analytics={analytics} />
      <AnalyticsOverviewTab analytics={analytics} />
      <AnalyticsJourneyTab analytics={analytics} />
      <AnalyticsFunnelsTab analytics={analytics} />
      <AnalyticsSearchTab analytics={analytics} />
      <AnalyticsZeroResultsTab analytics={analytics} />
      <AnalyticsFeaturesTab analytics={analytics} />
      <AnalyticsUserHistoryTab analytics={analytics} />
      <AnalyticsAiInsightsTab analytics={analytics} />
      <AnalyticsSimulationTab analytics={analytics} />
    </div>
  );
};
