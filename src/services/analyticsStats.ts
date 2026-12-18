import {
  AnalyticsEvent,
  AnalyticsEventType,
  AnalyticsSetting,
  PublicActivitySummary,
  AdminAnalyticsStats,
  AnalyticsTimeRange,
  UserJourneyStats,
  UserJourneyPath,
  UserJourneyTransition,
  FunnelStats,
  FunnelStepStats,
  SearchIntelligenceStats,
  SearchQueryStat,
  FeatureAnalyticsDeepStat,
  UserAnalyticsHistory,
  UserTimelineEvent,
  AnalyticsAiInsightsData,
} from '../types';

// Human-friendly labels for feature IDs
import { FEATURE_LABELS } from './analyticsConstants';

export interface AnalyticsDeps {
  getAllEvents(): Promise<AnalyticsEvent[]>;
  filterEventsByTimeRange(events: AnalyticsEvent[], timeRange: AnalyticsTimeRange): AnalyticsEvent[];
}

export async function computeRealStatsImpl(svc: AnalyticsDeps, eventsParam?: AnalyticsEvent[], now: Date = new Date()) {
  const events: AnalyticsEvent[] = eventsParam || (await svc.getAllEvents());
  const nowMs = now.getTime();
  const fifteenMinutesAgoMs = nowMs - 15 * 60 * 1000;

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const sevenDaysAgo = startOfToday - 7 * 24 * 60 * 60 * 1000;
  const thirtyDaysAgo = startOfToday - 30 * 24 * 60 * 60 * 1000;

  // Map of sessionId to associated userId (for identity merging)
  const sessionIdToUserId = new Map<string, string>();
  for (const evt of events) {
    if (evt.userId && evt.sessionId) {
      sessionIdToUserId.set(evt.sessionId, evt.userId);
    }
  }

  const activeSessions = new Set<string>();
  const todaySessions = new Set<string>();
  const todayUniqueUsers = new Set<string>();
  const yesterdaySessions = new Set<string>();
  const last7DaysSessions = new Set<string>();
  const last30DaysSessions = new Set<string>();

  let pageViewsTotal = 0;
  let pageViewsToday = 0;
  let anonymousVisitsToday = 0;
  let registeredVisitsToday = 0;

  const sectionCounts: Record<string, number> = {};
  const featureCounts: Record<string, { count: number; completedCount: number; durations: number[] }> = {};
  const searchQueries: Record<string, number> = {};
  const entryPageCounts: Record<string, number> = {};
  const exitPageCounts: Record<string, number> = {};

  // Group events by session to calculate entry/exit pages
  const sessionEventsMap: Record<string, AnalyticsEvent[]> = {};
  const hourBuckets: { hour: number; visits: number; pageViews: number }[] = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    visits: 0,
    pageViews: 0,
  }));

  for (const evt of events) {
    const evtTime = new Date(evt.timestamp).getTime();

    if (evtTime >= fifteenMinutesAgoMs) {
      activeSessions.add(evt.sessionId);
    }

    if (evtTime >= startOfToday) {
      todaySessions.add(evt.sessionId);
      let userIdentifier = evt.userId;
      if (!userIdentifier && evt.sessionId) {
        userIdentifier = sessionIdToUserId.get(evt.sessionId) || evt.sessionId;
      } else if (!userIdentifier) {
        userIdentifier = 'anonymous_unknown';
      }
      todayUniqueUsers.add(userIdentifier);

      if (evt.userId) {
        registeredVisitsToday++;
      } else {
        anonymousVisitsToday++;
      }

      if (evt.eventType === 'page_view') {
        pageViewsToday++;
        const h = new Date(evt.timestamp).getHours();
        if (hourBuckets[h]) {
          hourBuckets[h].pageViews++;
        }
      }

      // Section counts
      const route = evt.route || '/';
      sectionCounts[route] = (sectionCounts[route] || 0) + 1;

      // Feature counts
      if (evt.featureId) {
        if (!featureCounts[evt.featureId]) {
          featureCounts[evt.featureId] = { count: 0, completedCount: 0, durations: [] };
        }
        if (evt.eventType === 'feature_open' || evt.eventType === 'feature_use' || evt.eventType === 'form_start') {
          featureCounts[evt.featureId].count++;
        } else if (evt.eventType === 'feature_complete' || evt.eventType === 'form_complete') {
          featureCounts[evt.featureId].completedCount++;
          if (evt.metadata?.durationSeconds) {
            featureCounts[evt.featureId].durations.push(Number(evt.metadata.durationSeconds));
          }
        }
      }

      // Search query count
      if (evt.eventType === 'search' && evt.metadata?.query) {
        const q = String(evt.metadata.query).toLowerCase().trim();
        if (q.length >= 2) {
          searchQueries[q] = (searchQueries[q] || 0) + 1;
        }
      }
    }

    if (evtTime >= startOfYesterday && evtTime < startOfToday) {
      yesterdaySessions.add(evt.sessionId);
    }

    if (evtTime >= sevenDaysAgo) {
      last7DaysSessions.add(evt.sessionId);
    }

    if (evtTime >= thirtyDaysAgo) {
      last30DaysSessions.add(evt.sessionId);
    }

    if (evt.eventType === 'page_view') {
      pageViewsTotal++;
    }

    // Group for entry/exit
    if (!sessionEventsMap[evt.sessionId]) {
      sessionEventsMap[evt.sessionId] = [];
    }
    sessionEventsMap[evt.sessionId].push(evt);
  }

  // Process entry & exit pages from session groups
  for (const sId in sessionEventsMap) {
    const sEvents = sessionEventsMap[sId].sort(
      (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    if (sEvents.length > 0) {
      const first = sEvents[0];
      const last = sEvents[sEvents.length - 1];
      entryPageCounts[first.route] = (entryPageCounts[first.route] || 0) + 1;
      exitPageCounts[last.route] = (exitPageCounts[last.route] || 0) + 1;

      const firstTime = new Date(first.timestamp).getTime();
      if (firstTime >= startOfToday) {
        const h = new Date(first.timestamp).getHours();
        if (hourBuckets[h]) {
          hourBuckets[h].visits++;
        }
      }
    }
  }

  // Top Sections sorted
  const topSections = Object.entries(sectionCounts)
    .map(([route, count]) => ({ route, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Top Features sorted
  const topFeatures = Object.entries(featureCounts)
    .map(([featureId, stats]) => ({
      featureId,
      label: FEATURE_LABELS[featureId] || featureId,
      count: stats.count,
      completedCount: stats.completedCount,
    }))
    .sort((a, b) => b.count - a.count);

  let completedFeaturesCount = 0;
  let uncompletedFeaturesCount = 0;
  let totalDuration = 0;
  let durationItemsCount = 0;

  for (const fId in featureCounts) {
    completedFeaturesCount += featureCounts[fId].completedCount;
    const uncompleted = Math.max(0, featureCounts[fId].count - featureCounts[fId].completedCount);
    uncompletedFeaturesCount += uncompleted;
    for (const d of featureCounts[fId].durations) {
      totalDuration += d;
      durationItemsCount++;
    }
  }

  const avgTimeInFeatureSeconds = durationItemsCount > 0 ? Math.round(totalDuration / durationItemsCount) : undefined;

  // Top Searches
  const topQueries = Object.entries(searchQueries)
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const totalSearchCount = Object.values(searchQueries).reduce((acc, c) => acc + c, 0);

  // Top Entry / Exit Pages
  const entryPages = Object.entries(entryPageCounts)
    .map(([route, count]) => ({ route, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const exitPages = Object.entries(exitPageCounts)
    .map(([route, count]) => ({ route, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    activeVisitorsNow: activeSessions.size,
    visitsToday: todaySessions.size,
    uniqueVisitorsToday: todayUniqueUsers.size,
    visitsYesterday: yesterdaySessions.size,
    visitsLast7Days: last7DaysSessions.size,
    visitsLast30Days: last30DaysSessions.size,
    pageViewsTotal,
    pageViewsToday,
    anonymousVisitsToday,
    registeredVisitsToday,
    topSections,
    topFeatures,
    searches: {
      totalCount: totalSearchCount,
      topQueries,
    },
    completedFeaturesCount,
    uncompletedFeaturesCount,
    avgTimeInFeatureSeconds,
    entryPages,
    exitPages,
    activityByHour: hourBuckets,
  };
}

/**
 * Retrieves full admin analytics payload with separated real vs simulated views.
 */
