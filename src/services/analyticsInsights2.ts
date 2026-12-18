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

export async function getUserJourneyStatsImpl(svc: AnalyticsDeps, 
  timeRange: AnalyticsTimeRange = '30d',
  eventsParam?: AnalyticsEvent[]
): Promise<UserJourneyStats> {
  const rawEvents = eventsParam || (await svc.getAllEvents());
  const filteredEvents = svc.filterEventsByTimeRange(rawEvents, timeRange);

  // Group events by session
  const sessionMap = new Map<string, AnalyticsEvent[]>();
  for (const evt of filteredEvents) {
    if (!sessionMap.has(evt.sessionId)) {
      sessionMap.set(evt.sessionId, []);
    }
    sessionMap.get(evt.sessionId)!.push(evt);
  }

  const entryCounts: Record<string, number> = {};
  const exitCounts: Record<string, number> = {};
  const pathCounts: Record<string, number> = {};
  const transitionCounts: Record<string, number> = {};
  const featureComboCounts: Record<string, number> = {};

  let totalSteps = 0;
  let totalDurationSeconds = 0;
  let validDurationCount = 0;

  sessionMap.forEach((sessionEvents) => {
    // Sort chronologically
    sessionEvents.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    if (sessionEvents.length === 0) return;

    const firstEvt = sessionEvents[0];
    const lastEvt = sessionEvents[sessionEvents.length - 1];

    entryCounts[firstEvt.route] = (entryCounts[firstEvt.route] || 0) + 1;
    exitCounts[lastEvt.route] = (exitCounts[lastEvt.route] || 0) + 1;

    totalSteps += sessionEvents.length;

    const durationSec = Math.round(
      (new Date(lastEvt.timestamp).getTime() - new Date(firstEvt.timestamp).getTime()) / 1000
    );
    if (durationSec > 0 && durationSec < 7200) {
      totalDurationSeconds += durationSec;
      validDurationCount++;
    }

    // Reconstruct path sequence (deduplicating adjacent identical routes)
    const pageRoutes: string[] = [];
    const usedFeatures = new Set<string>();

    for (let i = 0; i < sessionEvents.length; i++) {
      const curr = sessionEvents[i];
      if (curr.route && (pageRoutes.length === 0 || pageRoutes[pageRoutes.length - 1] !== curr.route)) {
        pageRoutes.push(curr.route);
      }
      if (curr.featureId) {
        usedFeatures.add(curr.featureId);
      }

      if (i < sessionEvents.length - 1) {
        const next = sessionEvents[i + 1];
        if (curr.route !== next.route) {
          const transKey = `${curr.route} -> ${next.route}`;
          transitionCounts[transKey] = (transitionCounts[transKey] || 0) + 1;
        }
      }
    }

    if (pageRoutes.length >= 2) {
      const pathKey = pageRoutes.slice(0, 4).join(' → ');
      pathCounts[pathKey] = (pathCounts[pathKey] || 0) + 1;
    }

    if (usedFeatures.size >= 2) {
      const comboKey = Array.from(usedFeatures).sort().join(' + ');
      featureComboCounts[comboKey] = (featureComboCounts[comboKey] || 0) + 1;
    }
  });

  const totalSessions = sessionMap.size || 1;

  const entryPages = Object.entries(entryCounts)
    .map(([route, count]) => ({
      route,
      count,
      percentage: Math.round((count / totalSessions) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const exitPages = Object.entries(exitCounts)
    .map(([route, count]) => ({
      route,
      count,
      percentage: Math.round((count / totalSessions) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const topPaths: UserJourneyPath[] = Object.entries(pathCounts)
    .map(([pathStr, count]) => ({
      path: pathStr.split(' → '),
      count,
      percentage: Math.round((count / totalSessions) * 1000) / 10,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const totalTransitions = Object.values(transitionCounts).reduce((a, b) => a + b, 0) || 1;
  const topTransitions: UserJourneyTransition[] = Object.entries(transitionCounts)
    .map(([transStr, count]) => {
      const [fromRoute, toRoute] = transStr.split(' -> ');
      return {
        fromRoute: fromRoute || '/',
        toRoute: toRoute || '/',
        count,
        percentage: Math.round((count / totalTransitions) * 1000) / 10,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const featureCombinations = Object.entries(featureComboCounts)
    .map(([comboStr, count]) => ({
      features: comboStr.split(' + ').map((fId) => FEATURE_LABELS[fId] || fId),
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    timeRange,
    totalSessionsAnalyzed: sessionMap.size,
    avgStepsPerSession: sessionMap.size > 0 ? Math.round((totalSteps / sessionMap.size) * 10) / 10 : 0,
    avgSessionDurationSeconds: validDurationCount > 0 ? Math.round(totalDurationSeconds / validDurationCount) : 0,
    entryPages,
    exitPages,
    topPaths,
    topTransitions,
    featureCombinations,
  };
}

/**
 * Computes funnel metrics for a given funnel identifier or registered presets.
 */
export async function getFunnelStatsImpl(svc: AnalyticsDeps, 
  funnelId: string = 'generator_podani',
  timeRange: AnalyticsTimeRange = '30d',
  eventsParam?: AnalyticsEvent[]
): Promise<FunnelStats> {
  const rawEvents = eventsParam || (await svc.getAllEvents());
  const filteredEvents = svc.filterEventsByTimeRange(rawEvents, timeRange);

  const registered = REGISTERED_FUNNELS.find((f) => f.id === funnelId) || {
    id: funnelId,
    title: funnelId,
    featureId: funnelId,
    defaultSteps: [
      { stepIndex: 1, stepName: 'Start kroku 1' },
      { stepIndex: 2, stepName: 'Krok 2' },
      { stepIndex: 3, stepName: 'Dokončení' },
    ],
  };

  // Find all events relevant to this funnel
  const relevantEvents = filteredEvents.filter(
    (e) =>
      e.featureId === registered.featureId ||
      e.metadata?.funnelId === funnelId ||
      e.route.includes(funnelId.replace(/_/g, '-'))
  );

  // Group events by session and sort chronologically for sequence tracking
  const sessionEventsMap = new Map<string, AnalyticsEvent[]>();
  for (const evt of relevantEvents) {
    if (!sessionEventsMap.has(evt.sessionId)) {
      sessionEventsMap.set(evt.sessionId, []);
    }
    sessionEventsMap.get(evt.sessionId)!.push(evt);
  }

  const sessionStepMap = new Map<string, number>();

  for (const [sessionId, evts] of sessionEventsMap.entries()) {
    // Sort chronologically by timestamp
    evts.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    let maxStep = 0;
    for (const evt of evts) {
      let stepNum = 1;
      if (evt.metadata?.step !== undefined) {
        stepNum = Number(evt.metadata.step);
      } else if (evt.eventType === 'feature_open' || evt.eventType === 'form_start') {
        stepNum = 1;
      } else if (evt.eventType === 'feature_complete' || evt.eventType === 'form_complete') {
        stepNum = registered.defaultSteps.length;
      } else if (evt.eventType === 'feature_use') {
        stepNum = 2;
      }

      if (stepNum === 1) {
        maxStep = Math.max(maxStep, 1);
      } else if (stepNum > 1 && maxStep > 0) {
        // Progress chronologically only if the user has started (maxStep >= 1)
        // and the step is strictly progressive
        if (stepNum > maxStep) {
          maxStep = stepNum;
        }
      }
    }
    sessionStepMap.set(sessionId, maxStep);
  }

  const stepCounts: number[] = new Array(registered.defaultSteps.length).fill(0);
  sessionStepMap.forEach((maxStep) => {
    for (let i = 1; i <= Math.min(maxStep, registered.defaultSteps.length); i++) {
      stepCounts[i - 1]++;
    }
  });

  const firstStepCount = stepCounts[0] || 0;
  const finalStepCount = stepCounts[stepCounts.length - 1] || 0;

  let maxDropOffCount = -1;
  let biggestDropOff: { stepIndex: number; stepName: string; dropOffCount: number; dropOffRate: number } | undefined;

  const steps: FunnelStepStats[] = registered.defaultSteps.map((s, idx) => {
    const count = stepCounts[idx] || 0;
    const nextCount = idx < stepCounts.length - 1 ? stepCounts[idx + 1] || 0 : count;
    const dropOffCount = Math.max(0, count - nextCount);
    const dropOffRate = count > 0 ? Math.round((dropOffCount / count) * 1000) / 10 : 0;
    const conversionFromFirstStep = firstStepCount > 0 ? Math.round((count / firstStepCount) * 1000) / 10 : 0;
    const prevCount = idx > 0 ? stepCounts[idx - 1] || 1 : count;
    const conversionFromPrevStep = prevCount > 0 ? Math.round((count / prevCount) * 1000) / 10 : 100;

    if (idx < registered.defaultSteps.length - 1 && dropOffCount > maxDropOffCount) {
      maxDropOffCount = dropOffCount;
      biggestDropOff = {
        stepIndex: s.stepIndex,
        stepName: s.stepName,
        dropOffCount,
        dropOffRate,
      };
    }

    return {
      stepIndex: s.stepIndex,
      stepName: s.stepName,
      count,
      dropOffCount,
      dropOffRate,
      conversionFromFirstStep,
      conversionFromPrevStep,
    };
  });

  const completionRate = firstStepCount > 0 ? Math.round((finalStepCount / firstStepCount) * 1000) / 10 : 0;
  const abandonmentRate = Math.round((100 - completionRate) * 10) / 10;

  return {
    funnelId,
    title: registered.title,
    featureId: registered.featureId,
    timeRange,
    totalStarts: firstStepCount,
    totalCompletions: finalStepCount,
    completionRate,
    abandonmentRate,
    biggestDropOffStep: biggestDropOff,
    steps,
  };
}

/**
 * Computes search intelligence, top queries, zero results, and trend metrics.
 */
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
    const completionRate = totalStarts > 0 ? Math.round((stats.completeCount / totalStarts) * 1000) / 10 : 0;
    const abandonmentRate = Math.round((100 - completionRate) * 10) / 10;
    const avgDuration =
      stats.durations.length > 0
        ? Math.round(stats.durations.reduce((a, b) => a + b, 0) / stats.durations.length)
        : 0;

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
