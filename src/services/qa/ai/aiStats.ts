import { AIStats, ProviderTelemetryStats, AICallRecord, ModelPricing } from './types';
import { aiModelRegistry } from '../../ai/aiModelRegistry';
import { aiTelemetryService } from '../../ai/aiTelemetryService';

export function calculateEstimatedCost(
  model: string,
  promptTokens?: number | null,
  completionTokens?: number | null
): { cost: number | null; costStatus: 'ESTIMATED' | 'UNKNOWN' } {
  if (promptTokens === null || promptTokens === undefined || completionTokens === null || completionTokens === undefined) {
    return { cost: null, costStatus: 'UNKNOWN' };
  }
  const pricing = aiModelRegistry.getCachedPricing(model);
  if (!pricing) {
    return { cost: null, costStatus: 'UNKNOWN' };
  }
  const cost = (promptTokens * pricing.promptCostPerToken) + (completionTokens * pricing.completionCostPerToken);
  return { cost: Number(cost.toFixed(6)), costStatus: 'ESTIMATED' };
}

export function calculateP95(latencies: number[]): number | null {
  if (!latencies || latencies.length === 0) return null;
  const sorted = [...latencies].sort((a, b) => a - b);
  const index = Math.ceil(0.95 * sorted.length) - 1;
  return sorted[Math.max(0, index)];
}

class AIStatsManager {
  private totalCalls = 0;
  private cacheHits = 0;
  private skipped = 0;
  // null = aspoň jedno volání hodnotu nedodalo; součet by jinak lhal jako nula/částečný.
  private promptTokens: number | null = 0;
  private completionTokens: number | null = 0;
  private estimatedCostUsd: number | null = 0;
  private lastCallAt: string | null = null;
  private skippedReasons: Record<string, number> = {};

  private maxCallQuota = 50; // Safe quota limit
  private maxHistorySize = 200; // Bounded circular memory buffer

  private callHistory: AICallRecord[] = [];
  private providerStatsMap: Map<string, ProviderTelemetryStats> = new Map();
  // Tvrdé limity kardinality: neomezený počet providerů/důvodů by
  // mapy nafukoval bez omezení. Nad limit se slučuje do pravdivě
  // označeného přetečení, ne do vymyšleného providera.
  private static readonly maxProviders = 64;
  private static readonly maxSkippedReasons = 32;
  private static readonly overflowProvider = '__overflow__';

  private static boundKey(value: string): string {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed) return 'NOT_VERIFIED';
    if (trimmed.length <= 128) return trimmed;
    let hash = 0x811c9dc5;
    for (let i = 0; i < trimmed.length; i += 1) {
      hash ^= trimmed.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    const suffix = `#${hash.toString(16).padStart(8, '0')}`;
    return trimmed.slice(0, 128 - suffix.length) + suffix;
  }

  private activeOperation: {
    isWorking: boolean;
    provider?: string;
    model?: string;
    startTime?: string;
    estimatedMs?: number | null;
  } | null = null;

  constructor() {
    this.initDefaultProviders();
  }

  private initDefaultProviders(): void {
    // Před prvním skutečným voláním model neznáme; konkrétní název by
    // v telemetrii vypadal jako doložený, i když nic neproběhlo.
    const defaultProviders = [
      { name: 'gemini', model: 'NOT_VERIFIED' },
      { name: 'grok', model: 'NOT_VERIFIED' },
      { name: 'groq', model: 'NOT_VERIFIED' }
    ];

    for (const p of defaultProviders) {
      if (!this.providerStatsMap.has(p.name)) {
        this.providerStatsMap.set(p.name, {
          provider: p.name,
          model: p.model,
          requestCount: 0,
          successCount: 0,
          failureCount: 0,
          timeoutCount: 0,
          fallbackCount: 0,
          avgLatencyMs: null,
          p95LatencyMs: null,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          estimatedCostUsd: 0,
          costStatus: 'UNKNOWN',
          status: 'IDLE',
          lastCallAt: null
        });
      }
    }
  }

  public recordCallDetails(params: {
    provider: string;
    model: string;
    promptTokens?: number | null;
    completionTokens?: number | null;
    latencyMs: number | null;
    success: boolean;
    isTimeout?: boolean;
    isFallback?: boolean;
    errorMsg?: string;
  }): void {
    try {
      const {
        provider: rawProvider,
        model: rawModel,
        promptTokens = null,
        completionTokens = null,
        latencyMs,
        success,
        isTimeout = false,
        isFallback = false,
        errorMsg
      } = params;

      const boundedProvider = AIStatsManager.boundKey(rawProvider);
      const model = AIStatsManager.boundKey(rawModel);
      const provider = boundedProvider === AIStatsManager.overflowProvider
        || (!this.providerStatsMap.has(boundedProvider)
          && this.providerStatsMap.size >= AIStatsManager.maxProviders - 1)
        ? AIStatsManager.overflowProvider
        : boundedProvider;
      const isOverflowProvider = provider === AIStatsManager.overflowProvider;

      const now = new Date().toISOString();
      this.totalCalls += 1;
      this.lastCallAt = now;

      // Add to circular history buffer
      this.callHistory.push({
        provider,
        model,
        latencyMs,
        promptTokens,
        completionTokens,
        success,
        isTimeout,
        isFallback,
        timestamp: now,
        errorMsg: errorMsg ? errorMsg.slice(0, 150) : null // 0-PII sanitized snippet
      });

      if (this.callHistory.length > this.maxHistorySize) {
        this.callHistory.shift();
      }

      // Update provider-specific stats
      let stats = this.providerStatsMap.get(provider);
      if (!stats) {
        stats = {
          provider,
          model,
          requestCount: 0,
          successCount: 0,
          failureCount: 0,
          timeoutCount: 0,
          fallbackCount: 0,
          avgLatencyMs: null,
          p95LatencyMs: null,
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          estimatedCostUsd: 0,
          costStatus: 'UNKNOWN',
          status: 'IDLE',
          lastCallAt: null
        };
        this.providerStatsMap.set(provider, stats);
      }

      stats.model = isOverflowProvider ? 'NOT_VERIFIED' : model;
      stats.requestCount += 1;
      stats.lastCallAt = now;

      if (success) {
        stats.successCount += 1;
      } else {
        stats.failureCount += 1;
        stats.lastErrorMessage = errorMsg ? errorMsg.slice(0, 150) : 'Unknown error';
      }

      if (isTimeout) {
        stats.timeoutCount += 1;
      }
      if (isFallback) {
        stats.fallbackCount += 1;
      }

      // Compute Tokens: neznámá hodnota znehodnotí součet na null natrvalo
      // (do resetu), ať už přijde jako první, nebo po známých hodnotách.
      const addKnown = (current: number | null, value: number | null | undefined): number | null =>
        current === null || value === null || value === undefined || !Number.isFinite(value)
          ? null
          : current + value;
      // Přetečený agregát slučuje různé providery/modely: jeho tokeny,
      // náklady ani latence nejsou hodnotou skutečného providera, proto
      // null hned od prvního záznamu. Globální součty zůstávají skutečné.
      stats.promptTokens = isOverflowProvider ? null : addKnown(stats.promptTokens, promptTokens);
      this.promptTokens = addKnown(this.promptTokens, promptTokens);
      stats.completionTokens = isOverflowProvider ? null : addKnown(stats.completionTokens, completionTokens);
      this.completionTokens = addKnown(this.completionTokens, completionTokens);

      if (stats.promptTokens !== null && stats.completionTokens !== null) {
        stats.totalTokens = stats.promptTokens + stats.completionTokens;
      } else {
        stats.totalTokens = null;
      }

      // Compute Cost
      const costResult = calculateEstimatedCost(model, promptTokens, completionTokens);
      stats.costStatus = isOverflowProvider ? 'UNKNOWN' : costResult.costStatus;
      stats.estimatedCostUsd = isOverflowProvider || stats.estimatedCostUsd === null || costResult.cost === null
        ? null
        : Number((stats.estimatedCostUsd + costResult.cost).toFixed(6));
      this.estimatedCostUsd = this.estimatedCostUsd === null || costResult.cost === null
        ? null
        : this.estimatedCostUsd + costResult.cost;

      // Průměr/p95 jen z úplné historie providera: neznámá/neplatná latence
      // nebo záznam vytlačený z kruhového bufferu znamená null, ne částečný
      // vzorek vydávaný za celek.
      const providerHistory = this.callHistory.filter(h => h.provider === provider);
      const latencyComplete = !isOverflowProvider && providerHistory.length === stats.requestCount
        && providerHistory.every(h => h.latencyMs !== null && Number.isFinite(h.latencyMs) && h.latencyMs >= 0);
      const latencies = latencyComplete
        ? providerHistory.map(h => h.latencyMs as number)
        : [];

      if (latencyComplete) {
        const sum = latencies.reduce((a, b) => a + b, 0);
        stats.avgLatencyMs = Math.round(sum / latencies.length);
        const p95 = calculateP95(latencies);
        stats.p95LatencyMs = p95 === null ? null : Math.round(p95);
      } else {
        stats.avgLatencyMs = null;
        stats.p95LatencyMs = null;
      }

      // Determine Provider Status
      if (isFallback) {
        stats.status = 'FALLBACK';
      } else if (!success) {
        stats.status = 'ERROR';
      } else if (stats.failureCount > 0 && stats.successCount > 0) {
        stats.status = 'DEGRADED';
      } else {
        stats.status = 'ACTIVE';
      }

      // Telemetrie pro AI registr: aiTelemetryService dosud nikdo neplnil,
      // takže záložka Telemetrie ukazovala trvale 0 i při běžících voláních.
      // Zapisujeme jen agregáty volání, žádný obsah promptů/odpovědí.
      aiTelemetryService.recordMetric({
        correlationId: `call-${now}-${this.totalCalls}`,
        providerKey: boundedProvider,
        modelKey: model,
        providerModelId: model,
        requestCount: 1,
        inputTokens: promptTokens,
        outputTokens: completionTokens,
        totalTokens: promptTokens === null || completionTokens === null ? null : promptTokens + completionTokens,
        cachedTokens: null,
        reasoningTokens: null,
        latencyMs,
        errorsCount: success ? 0 : 1,
        retriesCount: 0,
        fallbacksCount: isFallback ? 1 : 0,
        estimatedCostUsd: costResult.cost,
        // Stav kvóty z volání nedoložíme; OK by bylo vymyšlené.
        quotaType: 'UNKNOWN',
        quotaStatus: 'NOT_AVAILABLE_THROUGH_CURRENT_API',
        quotaNote: 'Quota NOT_VERIFIED: stav kvóty nebyl doložen.',
      });
    } catch (err) {
      // Non-blocking telemetry fallback
      console.warn('[AIStatsManager] Telemetry recording failed silently');
    }
  }


  // Jen pro testy/kvótu: model ani latence se nevymýšlí a úspěch musí
  // výslovně říct volající podle skutečného výsledku volání.
  public recordCall(provider: string, promptTokens: number | null, completionTokens: number | null, success: boolean): void {
    this.recordCallDetails({ provider, model: 'NOT_VERIFIED', promptTokens, completionTokens, latencyMs: null, success });
  }

  public recordCacheHit(): void {
    this.cacheHits += 1;
  }

  public recordSkipped(reason: string): void {
    this.skipped += 1;
    const bounded = AIStatsManager.boundKey(reason);
    const key = bounded === '__overflow__'
      || (this.skippedReasons[bounded] === undefined
        && Object.keys(this.skippedReasons).length >= AIStatsManager.maxSkippedReasons - 1)
      ? '__overflow__'
      : bounded;
    this.skippedReasons[key] = (this.skippedReasons[key] || 0) + 1;
  }

  public isQuotaExceeded(): boolean {
    return this.totalCalls >= this.maxCallQuota;
  }

  public setQuotaLimit(limit: number): void {
    this.maxCallQuota = limit;
  }

  public getQuotaLimit(): number {
    return this.maxCallQuota;
  }

  public startOperation(provider: string, model: string, estimatedMs?: number | null): void {
    this.activeOperation = {
      isWorking: true,
      provider: AIStatsManager.boundKey(provider),
      model: AIStatsManager.boundKey(model),
      startTime: new Date().toISOString(),
      estimatedMs: estimatedMs || null
    };

    const stats = this.providerStatsMap.get(AIStatsManager.boundKey(provider));
    if (stats) {
      stats.status = 'ACTIVE';
    }
  }

  public endOperation(): void {
    this.activeOperation = null;
  }

  public getStats(): AIStats {
    const providersObj: Record<string, ProviderTelemetryStats> = {};
    for (const [key, val] of this.providerStatsMap.entries()) {
      providersObj[key] = { ...val };
    }

    const elapsedMs = this.activeOperation?.startTime
      ? Date.now() - new Date(this.activeOperation.startTime).getTime()
      : 0;

    return {
      totalCalls: this.totalCalls,
      cacheHits: this.cacheHits,
      skipped: this.skipped,
      tokenUsage: {
        promptTokens: this.promptTokens,
        completionTokens: this.completionTokens,
        totalTokens: this.promptTokens === null || this.completionTokens === null
          ? null
          : this.promptTokens + this.completionTokens
      },
      estimatedCostUsd: this.estimatedCostUsd === null ? null : Number(this.estimatedCostUsd.toFixed(6)),
      lastCallAt: this.lastCallAt,
      skippedReasons: { ...this.skippedReasons },
      providers: providersObj,
      history: [...this.callHistory],
      activeOperation: this.activeOperation ? {
        ...this.activeOperation,
        elapsedMs
      } : null
    };
  }

  public resetStats(): void {
    this.totalCalls = 0;
    this.cacheHits = 0;
    this.skipped = 0;
    this.promptTokens = 0;
    this.completionTokens = 0;
    this.estimatedCostUsd = 0;
    this.lastCallAt = null;
    this.skippedReasons = {};
    this.callHistory = [];
    this.providerStatsMap.clear();
    this.activeOperation = null;
    this.initDefaultProviders();
  }
}

export const aiStatsManager = new AIStatsManager();
