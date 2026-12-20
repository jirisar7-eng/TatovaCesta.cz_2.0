import type { StudyStatus } from './care';

// ------------------------------------------------------
// PHASE B: MULTIMEDIA & EDUCATION (CMS)
// ------------------------------------------------------

export interface VideoAttachment {
  name: string;
  size: string;
  url?: string;
}

export interface AcademyVideo {
  id: string;
  slug: string;
  title: string;
  category: 'rozhovory' | 'navody' | 'webinare' | string;
  categoryLabel: string;
  duration: string;
  speaker: string;
  speakerRole: string;
  thumbnailUrl: string;
  videoEmbedUrl: string;
  sourceType?: 'youtube' | 'vimeo' | 'mp4' | 'other' | string;
  description: string;
  summaryNotes: string[];
  attachments?: VideoAttachment[];
  order: number;
  status: StudyStatus;
  seoTitle?: string;
  seoDescription?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuizQuestion {
  id: string;
  quizId?: string;
  questionText: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
  order?: number;
}

export interface Quiz {
  id: string;
  slug: string;
  title: string;
  category: string;
  badge: string;
  icon: string;
  description: string;
  recommendedStudyPath: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD' | string;
  order: number;
  status: StudyStatus;
  seoTitle?: string;
  seoDescription?: string;
  questions: QuizQuestion[];
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MementoCase {
  id: string;
  slug: string;
  title: string;
  icon: string;
  category?: string;
  error: string;
  consequence: string;
  correctAction: string;
  exampleBad: string;
  exampleGood: string;
  order: number;
  status: StudyStatus;
  seoTitle?: string;
  seoDescription?: string;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}


export interface UserPreference {
  id: string;
  userId: string;
  themeMode: string;
  colorPreset: string;
  customColors?: string | null;
  fontFamily: string;
  fontSize: number;
  density: string;
  borderRadius: string;
  highContrast: boolean;
  emailNotifications?: boolean;
  caseReminders?: boolean;
  pushNotifications?: boolean;
  notificationCategories?: string | null;
  updatedAt: string;
  createdAt: string;
}

// ------------------------------------------------------
// PRIVACY-FIRST ANALYTICS & ACTIVITY LOGGING
// ------------------------------------------------------

export type AnalyticsEventType =
  | 'session_start'
  | 'session_end'
  | 'page_view'
  | 'feature_open'
  | 'feature_complete'
  | 'search'
  | 'form_start'
  | 'form_complete'
  | 'document_download'
  | 'login'
  | 'logout';

export interface AnalyticsEvent {
  id: string;
  timestamp: string;
  sessionId: string;
  userId?: string | null;
  eventType: AnalyticsEventType | string;
  route: string;
  featureId?: string | null;
  metadata?: Record<string, any> | null;
  isAnonymous: boolean;
  ipHash?: string | null;
  createdAt?: string;
}

export interface AnalyticsSetting {
  id: string;
  publicStatsEnabled: boolean;
  simulatedActivityEnabled: boolean;
  simulationMultiplier: number;
  simulationMin: number;
  simulationMax: number;
  simulationTimeWindow: number; // minutes
  updatedAt: string;
}

export interface PublicActivitySummary {
  activeVisitorsNow: number;
  visitsToday: number;
  uniqueVisitorsToday: number;
  pageViewsToday: number;
  featureUsesToday: number;
  searchesToday: number;
  topFeaturesToday: { featureId: string; label: string; count: number }[];
  isSimulationActive: boolean;
  lastUpdated: string;
}

export interface AdminAnalyticsStats {
  real: {
    activeVisitorsNow: number;
    visitsToday: number;
    uniqueVisitorsToday: number;
    visitsYesterday: number;
    visitsLast7Days: number;
    visitsLast30Days: number;
    pageViewsTotal: number;
    pageViewsToday: number;
    anonymousVisitsToday: number;
    registeredVisitsToday: number;
    topSections: { route: string; count: number }[];
    topFeatures: { featureId: string; label: string; count: number; completedCount: number }[];
    searches: { totalCount: number; topQueries: { query: string; count: number }[] };
    completedFeaturesCount: number;
    uncompletedFeaturesCount: number;
    avgTimeInFeatureSeconds?: number;
    entryPages: { route: string; count: number }[];
    exitPages: { route: string; count: number }[];
    activityByHour: { hour: number; visits: number; pageViews: number }[];
  };
  simulation: {
    enabled: boolean;
    multiplier: number;
    min: number;
    max: number;
    timeWindow: number;
    simulatedActiveVisitors: number;
    simulatedVisitsToday: number;
    simulatedPageViewsToday: number;
  };
  publicDisplay: {
    activeVisitorsNow: number;
    visitsToday: number;
    pageViewsToday: number;
    featureUsesToday: number;
  };
  settings: AnalyticsSetting;
}

export type AnalyticsTimeRange = 'today' | '7d' | '30d' | 'all';

export interface UserJourneyTransition {
  fromRoute: string;
  toRoute: string;
  count: number;
  percentage: number;
}

export interface UserJourneyPath {
  path: string[];
  count: number;
  percentage: number;
}

export interface UserJourneyStats {
  timeRange: AnalyticsTimeRange;
  totalSessionsAnalyzed: number;
  avgStepsPerSession: number;
  avgSessionDurationSeconds: number;
  entryPages: { route: string; count: number; percentage: number }[];
  exitPages: { route: string; count: number; percentage: number }[];
  topPaths: UserJourneyPath[];
  topTransitions: UserJourneyTransition[];
  featureCombinations: { features: string[]; count: number }[];
}

export interface FunnelStepStats {
  stepIndex: number;
  stepName: string;
  count: number;
  dropOffCount: number;
  dropOffRate: number | null;
  conversionFromFirstStep: number | null;
  conversionFromPrevStep: number | null;
}

export interface FunnelStats {
  funnelId: string;
  title: string;
  featureId?: string;
  timeRange: AnalyticsTimeRange;
  totalStarts: number;
  totalCompletions: number;
  completionRate: number | null;
  abandonmentRate: number | null;
  biggestDropOffStep?: { stepIndex: number; stepName: string; dropOffCount: number; dropOffRate: number };
  steps: FunnelStepStats[];
}

export interface SearchQueryStat {
  query: string;
  count: number;
  resultsCountAvg: number;
  hasResults: boolean;
  lastSearchedAt: string;
}

export interface SearchIntelligenceStats {
  timeRange: AnalyticsTimeRange;
  totalSearches: number;
  uniqueQueriesCount: number;
  zeroResultsCount: number;
  zeroResultsRate: number;
  avgResultsCount: number;
  topQueries: SearchQueryStat[];
  zeroResultQueries: SearchQueryStat[];
  searchesByDay: { date: string; total: number; zeroResults: number }[];
}

export interface FeatureAnalyticsDeepStat {
  featureId: string;
  label: string;
  openCount: number;
  useCount: number;
  completeCount: number;
  completionRate: number | null;
  abandonmentRate: number | null;
  avgDurationSeconds: number | null;
  uniqueUsersCount: number;
  trendPercentage?: number;
}

export interface UserTimelineEvent {
  id: string;
  timestamp: string;
  eventType: string;
  route: string;
  featureId?: string | null;
  durationSeconds?: number;
  safeDescription: string;
  metadata?: Record<string, any>;
}

export interface UserAnalyticsHistory {
  userId: string;
  userEmail?: string;
  userRole?: string;
  totalSessions: number;
  totalEvents: number;
  firstSeenAt: string;
  lastSeenAt: string;
  totalDurationMinutes: number;
  topUsedFeatures: { featureId: string; label: string; count: number }[];
  timeline: UserTimelineEvent[];
}

export interface AnalyticsAiInsightsData {
  timeRange: AnalyticsTimeRange;
  generatedAt: string;
  summary: {
    totalVisitors: number;
    totalPageViews: number;
    totalSearches: number;
    zeroResultsRate: number;
    primaryDropOffFeature: string;
  };
  missingContentTopics: { topic: string; queryCount: number; sampleQueries: string[] }[];
  funnelBottlenecks: { funnelTitle: string; dropOffStep: string; dropOffPercentage: number; recommendation: string }[];
  underutilizedFeatures: { featureId: string; label: string; useCount: number }[];
  highEngagementFeatures: { featureId: string; label: string; completeCount: number; completionRate: number }[];
}


export interface DetailedAnalyticsStats {
  timeRange: AnalyticsTimeRange; generatedAt: string; periodStart: string; periodEnd: string;
  totals: { sessions:number; visitors:number; pageViews:number; events:number; bounceRate:number|null; avgPagesPerSession:number|null; avgSessionSeconds:number|null; newVisitors:number; returningVisitors:number; registeredSessions:number; anonymousSessions:number };
  comparison: { sessions:number|null; visitors:number|null; pageViews:number|null; events:number|null };
  daily: { date:string; sessions:number; visitors:number; pageViews:number; events:number }[];
  hourly: { hour:number; sessions:number; pageViews:number }[];
  weekdays: { label:string; sessions:number; pageViews:number }[];
  pages: { route:string; views:number; sessions:number; share:number|null; entries:number; exits:number }[];
  services: { id:string; label:string; events:number; pageViews:number; sessions:number; visitors:number; sessionShare:number|null; opens:number; uses:number; completions:number; completionRate:number|null; searches:number; downloads:number; forms:number; trend:number|null }[];
  devices: { label:string; sessions:number; share:number|null }[]; browsers: { label:string; sessions:number; share:number|null }[];
  operatingSystems: { label:string; sessions:number; share:number|null }[]; languages: { label:string; sessions:number; share:number|null }[];
  sources: { label:string; sessions:number; share:number|null }[]; campaigns: { label:string; sessions:number; share:number|null }[];
  eventTypes: { id:string; label:string; count:number; share:number|null }[];
  peakDay: { date:string; sessions:number; visitors:number; pageViews:number; events:number } | null;
  peakHour: { hour:number; sessions:number; pageViews:number } | null;
  dataQuality: { events:number; firstEventAt:string|null; lastEventAt:string|null; deviceCoverage:number|null; sourceCoverage:number|null; trackedServices:number };
}

export * from './databaseAudit';
export * from './handoffTypes';
export * from './agentRegistry';
export * from './verifiedSubjectInfo';

