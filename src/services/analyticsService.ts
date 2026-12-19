import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../db/prisma';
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
export { FEATURE_LABELS, REGISTERED_FUNNELS } from './analyticsConstants';
import { FEATURE_LABELS, REGISTERED_FUNNELS } from './analyticsConstants';
import { getUserJourneyStatsImpl, getFunnelStatsImpl } from './analyticsInsights';
import { getSearchIntelligenceImpl, getFeatureDeepAnalyticsImpl, getUserIndividualHistoryImpl } from './analyticsInsights2';
import { computeRealStatsImpl } from './analyticsStats';
import { computeDetailedStats, parseUserAgent } from './analyticsDetailed';

export class AnalyticsService {
  constructor() {
    // Start periodic 90-day retention cleanup every 24 hours (unref to avoid hanging node processes)
    const cleanupTimer = setInterval(() => {
      this.cleanOldEvents(90).catch((err) => {
        console.warn('[AnalyticsService] Periodic retention cleanup failed:', err);
      });
    }, 24 * 60 * 60 * 1000);

    if (typeof cleanupTimer.unref === 'function') {
      cleanupTimer.unref();
    }
  }

  /**
   * Sanitizes input metadata to guarantee no PII, tokens, or confidential legal content is stored.
   */
  private sanitizeMetadata(metadata?: Record<string, any> | null): Record<string, any> {
    if (!metadata || typeof metadata !== 'object') return {};

    const clean: Record<string, any> = {};
    const allowedKeys = [
      'durationSeconds',
      'query',
      'category',
      'step',
      'totalSteps',
      'status',
      'format',
      'docType',
      'source',
      'resultsCount',
      'targetRoute',
      'previousRoute',
      'stepName',
      'funnelId',
      'flowType',
      'actionType',
      'filter',
      'hasResults', 'device', 'browser', 'os', 'language', 'source', 'utmSource', 'utmMedium', 'utmCampaign', 'viewport', 'displayMode', 'isAuth',
    ];

    for (const key of allowedKeys) {
      if (metadata[key] !== undefined) {
        if (key === 'query' && typeof metadata[key] === 'string') {
          // Truncate and strip any email/phone patterns from search queries
          let q = metadata[key].trim().substring(0, 80);
          q = q.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
          q = q.replace(/(?:\+420)?\s*[0-9]{3}\s*[0-9]{3}\s*[0-9]{3}/g, '[REDACTED_PHONE]');
          clean.query = q;
        } else if (typeof metadata[key] === 'number' || typeof metadata[key] === 'boolean') {
          clean[key] = metadata[key];
        } else if (typeof metadata[key] === 'string') {
          clean[key] = metadata[key].substring(0, 100);
        }
      }
    }

    return clean;
  }

  /**
   * Filters events by standard time ranges: today, 7d, 30d, or all.
   */
  filterEventsByTimeRange(
    events: AnalyticsEvent[],
    timeRange: AnalyticsTimeRange = '30d',
    now: Date = new Date()
  ): AnalyticsEvent[] {
    if (timeRange === 'all') return events;

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    let cutoffMs = startOfToday;

    if (timeRange === 'today') {
      cutoffMs = startOfToday;
    } else if (timeRange === '7d') {
      cutoffMs = startOfToday - 7 * 24 * 60 * 60 * 1000;
    } else if (timeRange === '30d') {
      cutoffMs = startOfToday - 30 * 24 * 60 * 60 * 1000;
    }

    return events.filter((evt) => new Date(evt.timestamp).getTime() >= cutoffMs);
  }

  /**
   * Records a single analytics event.
   * Real data is immutably written to database / store.
   */
  async recordEvent(params: {
    sessionId: string;
    eventType: AnalyticsEventType | string;
    route: string;
    userId?: string | null;
    featureId?: string | null;
    metadata?: Record<string, any> | null;
    ip?: string | null;
    userAgent?: string | null;
  }): Promise<AnalyticsEvent> {
    const isAnonymous = !params.userId;
    const sanitizedMeta = this.sanitizeMetadata({ ...parseUserAgent(params.userAgent), ...(params.metadata || {}) });
    const sanitizedRoute = (params.route || '/').split('?')[0].substring(0, 200);
    const sanitizedFeature = params.featureId ? params.featureId.substring(0, 80) : null;
    const sanitizedSessionId = (params.sessionId || 'anonymous-session').substring(0, 100);

    let anonymizedIp: string | null = null;
    if (params.ip) {
      anonymizedIp = crypto
        .createHash('sha256')
        .update(params.ip + '_salt_' + new Date().toISOString().substring(0, 10))
        .digest('hex')
        .substring(0, 16);
    }

    const event: AnalyticsEvent = {
      id: 'evt-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toISOString(),
      sessionId: sanitizedSessionId,
      userId: params.userId || null,
      eventType: params.eventType,
      route: sanitizedRoute,
      featureId: sanitizedFeature,
      metadata: sanitizedMeta,
      isAnonymous,
      ipHash: anonymizedIp,
      createdAt: new Date().toISOString(),
    };

    // Store in memory
    dbStore.analyticsEvents.push(event);
    if (dbStore.analyticsEvents.length > 50000) {
      // Keep memory bounded to 50k recent records
      dbStore.analyticsEvents = dbStore.analyticsEvents.slice(-40000);
    }

    // Persist to Prisma if available
    if (isPrismaAvailable()) {
      try {
        await prisma.analyticsEvent.create({
          data: {
            id: event.id,
            timestamp: new Date(event.timestamp),
            sessionId: event.sessionId,
            userId: event.userId,
            eventType: event.eventType,
            route: event.route,
            featureId: event.featureId,
            metadata: event.metadata as any,
            isAnonymous: event.isAnonymous,
          },
        });
      } catch (err) {
        console.warn('[AnalyticsService] Prisma event create error, kept in memory fallback:', err);
      }
    }

    return event;
  }

  /**
   * Retrieves all events from DB or in-memory fallback.
   */
  async getAllEvents(): Promise<AnalyticsEvent[]> {
    if (isPrismaAvailable()) {
      try {
        const dbEvents = await prisma.analyticsEvent.findMany({
          orderBy: { timestamp: 'desc' },
          take: 30000,
        });
        if (dbEvents && dbEvents.length > 0) {
          return dbEvents.map((e) => ({
            id: e.id,
            timestamp: e.timestamp.toISOString(),
            sessionId: e.sessionId,
            userId: e.userId,
            eventType: e.eventType,
            route: e.route,
            featureId: e.featureId,
            metadata: (e.metadata as any) || {},
            isAnonymous: e.isAnonymous,
            createdAt: e.createdAt.toISOString(),
          }));
        }
      } catch (err) {
        console.warn('[AnalyticsService] Error querying Prisma events, falling back to memory store:', err);
      }
    }
    return dbStore.analyticsEvents;
  }

  /**
   * Retrieves analytics settings.
   */
  async getSettings(): Promise<AnalyticsSetting> {
    if (isPrismaAvailable()) {
      try {
        const found = await prisma.analyticsSetting.findFirst();
        if (found) {
          return {
            id: found.id,
            publicStatsEnabled: found.publicStatsEnabled,
            simulatedActivityEnabled: found.simulatedActivityEnabled,
            simulationMultiplier: found.simulationMultiplier,
            simulationMin: found.simulationMin,
            simulationMax: found.simulationMax,
            simulationTimeWindow: found.simulationTimeWindow,
            updatedAt: found.updatedAt.toISOString(),
          };
        }
      } catch (err) {
        console.warn('[AnalyticsService] Error reading settings from Prisma, using memory fallback:', err);
      }
    }
    return dbStore.analyticsSetting;
  }

  /**
   * Updates analytics settings (Admin only).
   */
  async updateSettings(
    newSettings: Partial<AnalyticsSetting>,
    adminUser?: { id: string; email: string }
  ): Promise<AnalyticsSetting> {
    const updated: AnalyticsSetting = {
      ...dbStore.analyticsSetting,
      ...newSettings,
      updatedAt: new Date().toISOString(),
    };

    dbStore.analyticsSetting = updated;

    if (isPrismaAvailable()) {
      try {
        const existing = await prisma.analyticsSetting.findFirst();
        if (existing) {
          await prisma.analyticsSetting.update({
            where: { id: existing.id },
            data: {
              publicStatsEnabled: updated.publicStatsEnabled,
              simulatedActivityEnabled: updated.simulatedActivityEnabled,
              simulationMultiplier: updated.simulationMultiplier,
              simulationMin: updated.simulationMin,
              simulationMax: updated.simulationMax,
              simulationTimeWindow: updated.simulationTimeWindow,
            },
          });
        } else {
          await prisma.analyticsSetting.create({
            data: {
              id: updated.id,
              publicStatsEnabled: updated.publicStatsEnabled,
              simulatedActivityEnabled: updated.simulatedActivityEnabled,
              simulationMultiplier: updated.simulationMultiplier,
              simulationMin: updated.simulationMin,
              simulationMax: updated.simulationMax,
              simulationTimeWindow: updated.simulationTimeWindow,
            },
          });
        }
      } catch (err) {
        console.warn('[AnalyticsService] Error persisting settings to Prisma:', err);
      }
    }

    dbStore.logAudit(
      'UPDATE_ANALYTICS_SETTINGS',
      'ANALYTICS',
      `Updated settings: simulatedActivityEnabled=${updated.simulatedActivityEnabled}, multiplier=${updated.simulationMultiplier}`,
      adminUser as any
    );

    return updated;
  }

  /**
   * Computes user journey statistics, transitions, paths, and entry/exit pages.
   */
  async getUserJourneyStats(
    timeRange: AnalyticsTimeRange = '30d',
    eventsParam?: AnalyticsEvent[]
  ): Promise<UserJourneyStats> {
    return getUserJourneyStatsImpl(this, timeRange, eventsParam);
  }

  async getFunnelStats(
    funnelId: string = 'generator_podani',
    timeRange: AnalyticsTimeRange = '30d',
    eventsParam?: AnalyticsEvent[]
  ): Promise<FunnelStats> {
    return getFunnelStatsImpl(this, funnelId, timeRange, eventsParam);
  }

  async getSearchIntelligence(
    timeRange: AnalyticsTimeRange = '30d',
    eventsParam?: AnalyticsEvent[]
  ): Promise<SearchIntelligenceStats> {
    return getSearchIntelligenceImpl(this, timeRange, eventsParam);
  }

  async getFeatureDeepAnalytics(
    timeRange: AnalyticsTimeRange = '30d',
    eventsParam?: AnalyticsEvent[]
  ): Promise<FeatureAnalyticsDeepStat[]> {
    return getFeatureDeepAnalyticsImpl(this, timeRange, eventsParam);
  }

  async getUserIndividualHistory(
    userId: string,
    timeRange: AnalyticsTimeRange = 'all',
    adminUser?: { id: string; email: string }
  ): Promise<UserAnalyticsHistory> {
    return getUserIndividualHistoryImpl(this, userId, timeRange, adminUser);
  }

  async getAnalyticsAiInsights(timeRange: AnalyticsTimeRange = '30d'): Promise<AnalyticsAiInsightsData> {
    const rawEvents = await this.getAllEvents();
    const searchStats = await this.getSearchIntelligence(timeRange, rawEvents);
    const featureStats = await this.getFeatureDeepAnalytics(timeRange, rawEvents);
    const funnel = await this.getFunnelStats('generator_podani', timeRange, rawEvents);

    const missingTopics = searchStats.zeroResultQueries.slice(0, 5).map((q) => ({
      topic: q.query,
      queryCount: q.count,
      sampleQueries: [q.query],
    }));

    const underutilized = featureStats
      .filter((f) => f.openCount + f.useCount < 5)
      .slice(0, 4)
      .map((f) => ({
        featureId: f.featureId,
        label: f.label,
        useCount: f.openCount + f.useCount,
      }));

    const highEngagement = featureStats
      .filter((f) => f.completeCount >= 3 || f.completionRate >= 50)
      .slice(0, 4)
      .map((f) => ({
        featureId: f.featureId,
        label: f.label,
        completeCount: f.completeCount,
        completionRate: f.completionRate,
      }));

    return {
      timeRange,
      generatedAt: new Date().toISOString(),
      summary: {
        totalVisitors: rawEvents.length,
        totalPageViews: rawEvents.filter((e) => e.eventType === 'page_view').length,
        totalSearches: searchStats.totalSearches,
        zeroResultsRate: searchStats.zeroResultsRate,
        primaryDropOffFeature: funnel.biggestDropOffStep ? `${funnel.title} (${funnel.biggestDropOffStep.stepName})` : 'Žádný kritický drop-off',
      },
      missingContentTopics: missingTopics,
      funnelBottlenecks: funnel.biggestDropOffStep
        ? [
            {
              funnelTitle: funnel.title,
              dropOffStep: funnel.biggestDropOffStep.stepName,
              dropOffPercentage: funnel.biggestDropOffStep.dropOffRate,
              recommendation: `Zjednodušit krok "${funnel.biggestDropOffStep.stepName}" nebo přidat interaktivního průvodce s nápovědou.`,
            },
          ]
        : [],
      underutilizedFeatures: underutilized,
      highEngagementFeatures: highEngagement,
    };
  }

  /**
   * Cleans events older than standard retention days (default 90 days).
   */
  async cleanOldEvents(days: number = 90): Promise<{ deletedCount: number }> {
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    let deletedMemoryCount = 0;
    let deletedDbCount = 0;

    // Clean memory store
    const initialLen = dbStore.analyticsEvents.length;
    dbStore.analyticsEvents = dbStore.analyticsEvents.filter((e) => new Date(e.timestamp) >= cutoffDate);
    deletedMemoryCount = initialLen - dbStore.analyticsEvents.length;

    // Clean Prisma DB if available
    if (isPrismaAvailable()) {
      try {
        const res = await prisma.analyticsEvent.deleteMany({
          where: {
            timestamp: {
              lt: cutoffDate,
            },
          },
        });
        deletedDbCount = res.count;
      } catch (err) {
        console.warn('[AnalyticsService] Error cleaning old events from Prisma:', err);
      }
    }

    return { deletedCount: Math.max(deletedMemoryCount, deletedDbCount) };
  }

  /**
   * Computes the simulated activity component based on diurnal pattern and settings.
   * NEVER writes to database or alters real raw event store.
   */
  async computeSimulation(settingParam?: AnalyticsSetting, now: Date = new Date()) {
    const setting = settingParam || (await this.getSettings());
    if (!setting.simulatedActivityEnabled) {
      return {
        enabled: false,
        multiplier: setting.simulationMultiplier,
        min: setting.simulationMin,
        max: setting.simulationMax,
        timeWindow: setting.simulationTimeWindow,
        simulatedActiveVisitors: 0,
        simulatedVisitsToday: 0,
        simulatedPageViewsToday: 0,
      };
    }

    const hour = now.getHours();
    // Diurnal factor between 0.2 (night) and 1.0 (afternoon 14:00 - 20:00)
    let diurnalFactor = 0.5;
    if (hour >= 1 && hour <= 6) {
      diurnalFactor = 0.15;
    } else if (hour >= 7 && hour <= 11) {
      diurnalFactor = 0.7;
    } else if (hour >= 12 && hour <= 21) {
      diurnalFactor = 1.0;
    } else {
      diurnalFactor = 0.4;
    }

    const min = Math.max(0, setting.simulationMin);
    const max = Math.max(min, setting.simulationMax);
    const range = max - min;
    const baseSim = min + Math.round(range * diurnalFactor);
    const mult = Math.max(0.1, setting.simulationMultiplier);

    const simulatedActiveVisitors = Math.round(baseSim * mult);
    // Cumulative today estimation based on passed hours of the day
    const hoursPassed = hour + now.getMinutes() / 60;
    const simulatedVisitsToday = Math.round(hoursPassed * (baseSim + 2) * mult * 1.8);
    const simulatedPageViewsToday = Math.round(simulatedVisitsToday * 2.8);

    return {
      enabled: true,
      multiplier: mult,
      min,
      max,
      timeWindow: setting.simulationTimeWindow,
      simulatedActiveVisitors,
      simulatedVisitsToday,
      simulatedPageViewsToday,
    };
  }

  /**
   * Computes 100% authentic raw statistics from the actual recorded events.
   */
  async computeRealStats(eventsParam?: AnalyticsEvent[], now: Date = new Date()) {
    return computeRealStatsImpl(this, eventsParam, now);
  }

  async getDetailedStats(timeRange: AnalyticsTimeRange = '30d') { return computeDetailedStats(await this.getAllEvents(), timeRange); }

  async getAdminStats(): Promise<AdminAnalyticsStats> {
    const settings = await this.getSettings();
    const events = await this.getAllEvents();

    const real = await this.computeRealStats(events);
    const simulation = await this.computeSimulation(settings);

    const publicDisplay = {
      activeVisitorsNow: real.activeVisitorsNow + (simulation.enabled ? simulation.simulatedActiveVisitors : 0),
      visitsToday: real.visitsToday + (simulation.enabled ? simulation.simulatedVisitsToday : 0),
      pageViewsToday: real.pageViewsToday + (simulation.enabled ? simulation.simulatedPageViewsToday : 0),
      featureUsesToday:
        real.completedFeaturesCount +
        real.uncompletedFeaturesCount +
        (simulation.enabled ? Math.round(simulation.simulatedVisitsToday * 0.7) : 0),
    };

    return {
      real,
      simulation,
      publicDisplay,
      settings,
    };
  }

  /**
   * Retrieves public activity summary for the public portal.
   * Respects `publicStatsEnabled` and `simulatedActivityEnabled` settings.
   */
  async getPublicSummary(): Promise<PublicActivitySummary> {
    const settings = await this.getSettings();
    if (!settings.publicStatsEnabled) {
      return {
        activeVisitorsNow: 0,
        visitsToday: 0,
        uniqueVisitorsToday: 0,
        pageViewsToday: 0,
        featureUsesToday: 0,
        searchesToday: 0,
        topFeaturesToday: [],
        isSimulationActive: false,
        lastUpdated: new Date().toISOString(),
      };
    }

    const adminStats = await this.getAdminStats();
    const real = adminStats.real;
    const sim = adminStats.simulation;

    const activeVisitorsNow = Math.max(1, real.activeVisitorsNow + (sim.enabled ? sim.simulatedActiveVisitors : 0));
    const visitsToday = Math.max(1, real.visitsToday + (sim.enabled ? sim.simulatedVisitsToday : 0));
    const uniqueVisitorsToday = Math.max(
      1,
      real.uniqueVisitorsToday + (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.85) : 0)
    );
    const pageViewsToday = Math.max(1, real.pageViewsToday + (sim.enabled ? sim.simulatedPageViewsToday : 0));
    const featureUsesToday = Math.max(
      0,
      real.completedFeaturesCount +
        real.uncompletedFeaturesCount +
        (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.7) : 0)
    );
    const searchesToday = real.searches.totalCount + (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.3) : 0);

    const topFeaturesToday =
      real.topFeatures.length > 0
        ? real.topFeatures.slice(0, 4).map((f) => ({
            featureId: f.featureId,
            label: f.label,
            count: f.count + (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.15) : 0),
          }))
        : [
            {
              featureId: 'alimony_calculator',
              label: 'Kalkulačka výživného',
              count: 12 + (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.2) : 0),
            },
            {
              featureId: 'care_simulator',
              label: 'Plánovač a simulátor péče',
              count: 8 + (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.15) : 0),
            },
            {
              featureId: 'judgment_parser',
              label: 'Opatrovnický AI Parser',
              count: 6 + (sim.enabled ? Math.round(sim.simulatedVisitsToday * 0.1) : 0),
            },
          ];

    return {
      activeVisitorsNow,
      visitsToday,
      uniqueVisitorsToday,
      pageViewsToday,
      featureUsesToday,
      searchesToday,
      topFeaturesToday,
      isSimulationActive: sim.enabled,
      lastUpdated: new Date().toISOString(),
    };
  }
}

export const analyticsService = new AnalyticsService();
