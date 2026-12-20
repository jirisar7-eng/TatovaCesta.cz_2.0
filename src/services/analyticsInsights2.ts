import { dbStore } from './dbStore';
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

import { FEATURE_LABELS, REGISTERED_FUNNELS } from './analyticsConstants';

export interface AnalyticsDeps {
  getAllEvents(): Promise<AnalyticsEvent[]>;
  filterEventsByTimeRange(events: AnalyticsEvent[], timeRange: AnalyticsTimeRange): AnalyticsEvent[];
}

export async function getSearchIntelligenceImpl(svc: AnalyticsDeps, 
  timeRange: AnalyticsTimeRange = '30d',
  eventsParam?: AnalyticsEvent[]
): Promise<SearchIntelligenceStats> {
  const rawEvents = eventsParam || (await svc.getAllEvents());
  const filteredEvents = svc.filterEventsByTimeRange(rawEvents, timeRange);

  const searchEvents = filteredEvents.filter((e) => e.eventType === 'search' && e.metadata?.query);

  const queryAgg: Record<
    string,
    {
      count: number;
      totalResults: number;
      zeroResultsCount: number;
      lastSearchedAt: string;
    }
  > = {};

  const dailyAgg: Record<string, { total: number; zeroResults: number }> = {};

  for (const evt of searchEvents) {
    const q = String(evt.metadata!.query).toLowerCase().trim();
    if (q.length < 2) continue;

    const resultsCount = typeof evt.metadata?.resultsCount === 'number' ? evt.metadata.resultsCount : 1;
    const isZero = resultsCount === 0 || evt.metadata?.hasResults === false;

    if (!queryAgg[q]) {
      queryAgg[q] = {
        count: 0,
        totalResults: 0,
        zeroResultsCount: 0,
        lastSearchedAt: evt.timestamp,
      };
    }

    queryAgg[q].count++;
    queryAgg[q].totalResults += resultsCount;
    if (isZero) {
      queryAgg[q].zeroResultsCount++;
    }
    if (new Date(evt.timestamp).getTime() > new Date(queryAgg[q].lastSearchedAt).getTime()) {
      queryAgg[q].lastSearchedAt = evt.timestamp;
    }

    const dayKey = evt.timestamp.substring(0, 10);
    if (!dailyAgg[dayKey]) {
      dailyAgg[dayKey] = { total: 0, zeroResults: 0 };
    }
    dailyAgg[dayKey].total++;
    if (isZero) {
      dailyAgg[dayKey].zeroResults++;
    }
  }

  const totalSearches = searchEvents.length;
  const uniqueQueriesCount = Object.keys(queryAgg).length;

  let totalZeroResults = 0;
  let sumResults = 0;

  const topQueries: SearchQueryStat[] = [];
  const zeroResultQueries: SearchQueryStat[] = [];

  for (const q in queryAgg) {
    const item = queryAgg[q];
    totalZeroResults += item.zeroResultsCount;
    sumResults += item.totalResults;

    const avgResults = item.count > 0 ? Math.round((item.totalResults / item.count) * 10) / 10 : 0;
    const hasResults = item.zeroResultsCount < item.count;

    const statObj: SearchQueryStat = {
      query: q,
      count: item.count,
      resultsCountAvg: avgResults,
      hasResults,
      lastSearchedAt: item.lastSearchedAt,
    };

    topQueries.push(statObj);

    if (item.zeroResultsCount > 0) {
      zeroResultQueries.push({
        query: q,
        count: item.zeroResultsCount,
        resultsCountAvg: 0,
        hasResults: false,
        lastSearchedAt: item.lastSearchedAt,
      });
    }
  }

  topQueries.sort((a, b) => b.count - a.count);
  zeroResultQueries.sort((a, b) => b.count - a.count);

  const zeroResultsRate = totalSearches > 0 ? Math.round((totalZeroResults / totalSearches) * 1000) / 10 : 0;
  const avgResultsCount = totalSearches > 0 ? Math.round((sumResults / totalSearches) * 10) / 10 : 0;

  const searchesByDay = Object.entries(dailyAgg)
    .map(([date, counts]) => ({
      date,
      total: counts.total,
      zeroResults: counts.zeroResults,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    timeRange,
    totalSearches,
    uniqueQueriesCount,
    zeroResultsCount: totalZeroResults,
    zeroResultsRate,
    avgResultsCount,
    topQueries: topQueries.slice(0, 20),
    zeroResultQueries: zeroResultQueries.slice(0, 20),
    searchesByDay,
  };
}

/**
 * Computes deep analytics for all interactive features/modules.
 */
export async function getFeatureDeepAnalyticsImpl(svc: AnalyticsDeps, 
  timeRange: AnalyticsTimeRange = '30d',
  eventsParam?: AnalyticsEvent[]
): Promise<FeatureAnalyticsDeepStat[]> {
  const rawEvents = eventsParam || (await svc.getAllEvents());
  const filteredEvents = svc.filterEventsByTimeRange(rawEvents, timeRange);

  const featureStatsMap: Record<
    string,
    {
      openCount: number;
      useCount: number;
      completeCount: number;
      durations: number[];
      users: Set<string>;
    }
  > = {};

  // Initialize all registered features
  for (const fId in FEATURE_LABELS) {
    featureStatsMap[fId] = {
      openCount: 0,
      useCount: 0,
      completeCount: 0,
      durations: [],
      users: new Set(),
    };
  }

  // Map of sessionId to associated userId (for identity merging)
  const sessionIdToUserId = new Map<string, string>();
  for (const evt of filteredEvents) {
    if (evt.userId && evt.sessionId) {
      sessionIdToUserId.set(evt.sessionId, evt.userId);
    }
  }

  for (const evt of filteredEvents) {
    if (!evt.featureId) continue;
    const fId = evt.featureId;
    if (!featureStatsMap[fId]) {
      featureStatsMap[fId] = {
        openCount: 0,
        useCount: 0,
        completeCount: 0,
        durations: [],
        users: new Set(),
      };
    }

    if (evt.eventType === 'feature_open' || evt.eventType === 'form_start') {
      featureStatsMap[fId].openCount++;
    } else if (evt.eventType === 'feature_use') {
      featureStatsMap[fId].useCount++;
    } else if (evt.eventType === 'feature_complete' || evt.eventType === 'form_complete') {
      featureStatsMap[fId].completeCount++;
      if (evt.metadata?.durationSeconds) {
        featureStatsMap[fId].durations.push(Number(evt.metadata.durationSeconds));
      }
    }

    let userIdentifier = evt.userId;
    if (!userIdentifier && evt.sessionId) {
      userIdentifier = sessionIdToUserId.get(evt.sessionId) || evt.sessionId;
    } else if (!userIdentifier) {
      userIdentifier = 'anonymous_unknown';
    }
    featureStatsMap[fId].users.add(userIdentifier);
  }

  const results: FeatureAnalyticsDeepStat[] = Object.entries(featureStatsMap).map(([featureId, stats]) => {
    const totalStarts = stats.openCount > 0 ? stats.openCount : stats.useCount + stats.completeCount;
    const completionRate = totalStarts > 0 ? Math.round((stats.completeCount / totalStarts) * 1000) / 10 : null;
    const abandonmentRate = completionRate === null ? null : Math.round((100 - completionRate) * 10) / 10;
    const avgDuration =
      stats.durations.length > 0
        ? Math.round(stats.durations.reduce((a, b) => a + b, 0) / stats.durations.length)
        : null;

    return {
      featureId,
      label: FEATURE_LABELS[featureId] || featureId,
      openCount: stats.openCount,
      useCount: stats.useCount,
      completeCount: stats.completeCount,
      completionRate,
      abandonmentRate,
      avgDurationSeconds: avgDuration,
      uniqueUsersCount: stats.users.size,
    };
  });

  results.sort((a, b) => b.openCount + b.useCount - (a.openCount + a.useCount));
  return results;
}

/**
 * Retrieves individual user analytics history with mandatory audit logging.
 * Never leaks passwords, tokens, or legal case files.
 */
export async function getUserIndividualHistoryImpl(svc: AnalyticsDeps, 
  userId: string,
  timeRange: AnalyticsTimeRange = 'all',
  adminUser?: { id: string; email: string }
): Promise<UserAnalyticsHistory> {
  if (!userId) {
    throw new Error('Chybí povinný identifikátor uživatele');
  }

  // MANDATORY AUDIT LOG
  dbStore.logAudit(
    'VIEW_USER_ANALYTICS_HISTORY',
    'ANALYTICS',
    `Admin accessed analytics history for userId=${userId}`,
    adminUser as any
  );

  const rawEvents = await svc.getAllEvents();
  const userEvents = rawEvents
    .filter((e) => e.userId === userId)
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const filtered = svc.filterEventsByTimeRange(userEvents, timeRange);

  const sessions = new Set<string>();
  const featureCountMap: Record<string, number> = {};
  let totalDurationSeconds = 0;

  const timeline: UserTimelineEvent[] = filtered.map((evt) => {
    sessions.add(evt.sessionId);
    if (evt.featureId) {
      featureCountMap[evt.featureId] = (featureCountMap[evt.featureId] || 0) + 1;
    }
    if (evt.metadata?.durationSeconds) {
      totalDurationSeconds += Number(evt.metadata.durationSeconds);
    }

    let desc = `Zobrazení stránky ${evt.route}`;
    if (evt.eventType === 'feature_open') {
      desc = `Otevření nástroje: ${FEATURE_LABELS[evt.featureId || ''] || evt.featureId}`;
    } else if (evt.eventType === 'feature_complete') {
      desc = `Dokončení akce v nástroji: ${FEATURE_LABELS[evt.featureId || ''] || evt.featureId}`;
    } else if (evt.eventType === 'search') {
      desc = `Hledání výrazu: "${evt.metadata?.query || ''}"`;
    } else if (evt.eventType === 'document_download') {
      desc = `Stažení dokumentu: ${evt.metadata?.docType || evt.route}`;
    } else if (evt.eventType === 'login') {
      desc = `Přihlášení do systému`;
    } else if (evt.eventType === 'logout') {
      desc = `Odhlášení ze systému`;
    }

    return {
      id: evt.id,
      timestamp: evt.timestamp,
      eventType: evt.eventType,
      route: evt.route,
      featureId: evt.featureId,
      durationSeconds: evt.metadata?.durationSeconds ? Number(evt.metadata.durationSeconds) : undefined,
      safeDescription: desc,
      metadata: evt.metadata || undefined,
    };
  });

  // Reverse for UI (newest first)
  timeline.reverse();

  const topUsedFeatures = Object.entries(featureCountMap)
    .map(([fId, count]) => ({
      featureId: fId,
      label: FEATURE_LABELS[fId] || fId,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    userId,
    totalSessions: sessions.size,
    totalEvents: filtered.length,
    firstSeenAt: userEvents.length > 0 ? userEvents[0].timestamp : new Date().toISOString(),
    lastSeenAt: userEvents.length > 0 ? userEvents[userEvents.length - 1].timestamp : new Date().toISOString(),
    totalDurationMinutes: Math.round(totalDurationSeconds / 60),
    topUsedFeatures,
    timeline,
  };
}

/**
 * Prepares structured aggregated data for future AI Studio analysis without sending raw data to external services.
 */
