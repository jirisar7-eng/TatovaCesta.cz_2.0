export interface QuotaStatus {
  usedToday: number;
  maxDailyCalls: number;
  targetDailyCalls: number;
  remainingCalls: number;
  resetInMs: number;
  minIntervalMs: number;
  isExceeded: boolean;
}

export interface LockInfo {
  isLocked: boolean;
  lockAcquiredAt: string | null;
  lockOwnerId: string | null;
}

export interface PriorityActTarget {
  actCode: string;
  cislo: number;
  rok: number;
  title: string;
  lastSyncedAt?: string | null;
}

export interface SchedulerStatus {
  isInitialized: boolean;
  isRunning: boolean;
  apiKeyConfigured?: boolean;
  disabledReason?: string | null;
  cronExpression: string;
  nextScheduledHoursUtc: string[];
  lastRunAt: string | null;
  lastRunResult: any | null;
  quota: QuotaStatus;
  lock: LockInfo | null;
  priorityActs: PriorityActTarget[];
  nextActToSync: PriorityActTarget | null;
}

export interface SyncAudit {
  syncId: string;
  actCode: string;
  legalActId: string | null;
  legalActTitle?: string;
  syncType: string;
  status: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'UNCHANGED' | 'FAILED' | 'SKIPPED' | 'RATE_LIMITED' | 'QUOTA_EXCEEDED';
  startedAt: string;
  finishedAt: string | null;
  durationMs: number | null;
  httpStatus: number | null;
  apiCallsCount: number;
  recordsReceived: number;
  recordsNew: number;
  recordsChanged: number;
  recordsUnchanged: number;
  errorsCount: number;
  responseHash: string | null;
  errorMessage: string | null;
  initiatedBy: string;
  quotaUsageIn24h: number;
}

export interface LawAct {
  id: string;
  actCode: string;
  actNumber: number;
  actYear: number;
  collection: string;
  title: string;
  shortTitle: string | null;
  actType: string;
  category: string;
  status: string;
  source: string;
  sourceUri: string | null;
  passedDate: string | null;
  promulgationDate: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  lastAmendedDate: string | null;
  lastSyncedAt: string | null;
  lastVerifiedAt: string | null;
  contentHash: string;
  etag: string | null;
  syncPriority: number;
  sections?: any[];
  versions?: any[];
}
