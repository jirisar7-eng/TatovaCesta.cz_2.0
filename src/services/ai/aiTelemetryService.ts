export type QuotaType = 'API_QUOTA' | 'PROVIDER_QUOTA' | 'SUBSCRIPTION_QUOTA' | 'UNKNOWN';
export type QuotaStatus = 'OK' | 'EXCEEDED' | 'RATE_LIMITED' | 'NOT_AVAILABLE_THROUGH_CURRENT_API';

export interface AiTelemetryMetric {
  correlationId: string;
  providerKey: string;
  modelKey: string;
  providerModelId: string;
  requestCount: number;
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  cachedTokens: number | null;
  reasoningTokens: number | null;
  latencyMs: number | null;
  errorsCount: number;
  retriesCount: number;
  fallbacksCount: number;
  estimatedCostUsd: number | null;
  quotaType: QuotaType;
  quotaStatus: QuotaStatus;
  quotaNote?: string;
  timestamp: string;
}

export interface ModelTelemetrySummary {
  modelKey: string;
  providerKey: string;
  totalRequests: number;
  totalInputTokens: number | null;
  totalOutputTokens: number | null;
  totalTokens: number | null;
  totalCachedTokens: number | null;
  totalReasoningTokens: number | null;
  avgLatencyMs: number | null;
  p95LatencyMs: number | null;
  totalErrors: number;
  totalRetries: number;
  totalFallbacks: number;
  totalCostUsd: number | null;
  quotaType: QuotaType;
  quotaStatus: QuotaStatus;
  quotaNote: string;
  lastUpdated: string;
  // Kolik záznamů tohoto modelu kruhový buffer už vytlačil. Nenulová
  // hodnota znamená neúplnou sadu: latence i součty tokenů/nákladů jsou
  // pak null, ne částečný výřez vydávaný za celek.
  droppedMetricsCount: number;
}

interface DroppedMetrics {
  providerKey: string;
  modelKey: string;
  metricsCount: number;
  requestCount: number;
  errorsCount: number;
  retriesCount: number;
  fallbacksCount: number;
  quotaType: QuotaType;
  quotaStatus: QuotaStatus;
  quotaNote?: string;
  lastTimestamp: string;
}

export class AiTelemetryService {
  private metricsLog: AiTelemetryMetric[] = [];
  private readonly maxLogSize = 2000;
  // Záznamy vytlačené z kruhového bufferu se nesmí ztratit beze stopy:
  // bez této evidence by souhrn počítal průměr/p95 i součty jen ze
  // zachovaného výřezu a vydával je za celek.
  private droppedByKey = new Map<string, DroppedMetrics>();

  private static keyOf(providerKey: string, modelKey: string): string {
    return `${providerKey}\u0000${modelKey}`;
  }

  public recordMetric(metric: Omit<AiTelemetryMetric, 'timestamp'>): AiTelemetryMetric {
    const fullMetric: AiTelemetryMetric = {
      ...metric,
      timestamp: new Date().toISOString()
    };

    this.metricsLog.push(fullMetric);
    if (this.metricsLog.length > this.maxLogSize) {
      const dropped = this.metricsLog.shift();
      if (dropped) {
        const key = AiTelemetryService.keyOf(dropped.providerKey, dropped.modelKey);
        const existing = this.droppedByKey.get(key);
        if (existing) {
          existing.metricsCount += 1;
          existing.requestCount += dropped.requestCount;
          existing.errorsCount += dropped.errorsCount;
          existing.retriesCount += dropped.retriesCount;
          existing.fallbacksCount += dropped.fallbacksCount;
          existing.quotaType = dropped.quotaType;
          existing.quotaStatus = dropped.quotaStatus;
          existing.quotaNote = dropped.quotaNote;
          existing.lastTimestamp = dropped.timestamp;
        } else {
          this.droppedByKey.set(key, {
            providerKey: dropped.providerKey,
            modelKey: dropped.modelKey,
            metricsCount: 1,
            requestCount: dropped.requestCount,
            errorsCount: dropped.errorsCount,
            retriesCount: dropped.retriesCount,
            fallbacksCount: dropped.fallbacksCount,
            quotaType: dropped.quotaType,
            quotaStatus: dropped.quotaStatus,
            quotaNote: dropped.quotaNote,
            lastTimestamp: dropped.timestamp,
          });
        }
      }
    }

    return fullMetric;
  }

  public reset(): void {
    this.metricsLog = [];
    this.droppedByKey.clear();
  }

  public getTelemetryByCorrelationId(correlationId: string): AiTelemetryMetric[] {
    return this.metricsLog.filter(m => m.correlationId === correlationId);
  }

  public getTelemetrySummary(modelKey?: string): ModelTelemetrySummary[] {
    const grouped = new Map<string, { providerKey: string; modelKey: string; metrics: AiTelemetryMetric[] }>();

    for (const m of this.metricsLog) {
      if (modelKey && m.modelKey !== modelKey) continue;
      const key = AiTelemetryService.keyOf(m.providerKey, m.modelKey);
      const existing = grouped.get(key) || { providerKey: m.providerKey, modelKey: m.modelKey, metrics: [] };
      existing.metrics.push(m);
      grouped.set(key, existing);
    }
    // Model, jehož všechny záznamy buffer už vytlačil, nesmí ze souhrnu
    // zmizet, jako by nikdy nevolal.
    for (const [key, dropped] of this.droppedByKey) {
      if (modelKey && dropped.modelKey !== modelKey) continue;
      if (!grouped.has(key)) {
        grouped.set(key, { providerKey: dropped.providerKey, modelKey: dropped.modelKey, metrics: [] });
      }
    }

    const summaries: ModelTelemetrySummary[] = [];

    grouped.forEach(({ providerKey, modelKey: mKey, metrics }, key) => {
      const dropped = this.droppedByKey.get(key);
      const droppedMetricsCount = dropped?.metricsCount ?? 0;
      const hasDropped = droppedMetricsCount > 0;
      const totalRequests = metrics.reduce((acc, m) => acc + m.requestCount, 0)
        + (dropped?.requestCount ?? 0);
      // Neznámá hodnota nesmí v součtu vypadat jako naměřená nula:
      // jakmile jeden záznam hodnotu nemá, celý součet je neznámý (null).
      // Totéž platí pro záznamy vytlačené z bufferu — součet jen ze
      // zachovaného výřezu není celek.
      const sumKnown = (values: Array<number | null>): number | null =>
        hasDropped || values.some(v => v === null || !Number.isFinite(v))
          ? null
          : values.reduce<number>((acc, v) => acc + (v as number), 0);
      const totalInputTokens = sumKnown(metrics.map(m => m.inputTokens));
      const totalOutputTokens = sumKnown(metrics.map(m => m.outputTokens));
      const totalTokens = sumKnown(metrics.map(m => m.totalTokens));
      const totalCachedTokens = sumKnown(metrics.map(m => m.cachedTokens));
      const totalReasoningTokens = sumKnown(metrics.map(m => m.reasoningTokens));
      const totalErrors = metrics.reduce((acc, m) => acc + m.errorsCount, 0)
        + (dropped?.errorsCount ?? 0);
      const totalRetries = metrics.reduce((acc, m) => acc + m.retriesCount, 0)
        + (dropped?.retriesCount ?? 0);
      const totalFallbacks = metrics.reduce((acc, m) => acc + m.fallbacksCount, 0)
        + (dropped?.fallbacksCount ?? 0);
      const totalCostUsd = sumKnown(metrics.map(m => m.estimatedCostUsd));

      // Průměr/p95 jen z úplné sady: jediná neznámá, neplatná nebo
      // agregovaná (requestCount != 1) latence znehodnotí výsledek na null,
      // jinak by částečný vzorek vypadal jako naměřený celek. Totéž platí,
      // když buffer starší záznamy modelu už vytlačil.
      const latencyComplete = !hasDropped && metrics.length > 0 && metrics.every(m =>
        m.requestCount === 1 && m.latencyMs !== null && Number.isFinite(m.latencyMs) && m.latencyMs >= 0);
      const latencies = latencyComplete
        ? metrics.map(m => m.latencyMs as number).sort((a, b) => a - b)
        : [];
      const avgLatencyMs = latencyComplete
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : null;
      const p95Idx = Math.ceil(latencies.length * 0.95) - 1;
      const p95LatencyMs = latencyComplete ? latencies[Math.max(0, p95Idx)] : null;

      const latestMetric = metrics[metrics.length - 1];
      const isGoogleGemini = providerKey === 'gemini';

      // Quota classification
      let quotaType: QuotaType = latestMetric?.quotaType || dropped?.quotaType || 'UNKNOWN';
      let quotaStatus: QuotaStatus = latestMetric?.quotaStatus || dropped?.quotaStatus || 'NOT_AVAILABLE_THROUGH_CURRENT_API';
      let quotaNote = latestMetric?.quotaNote || dropped?.quotaNote || 'Standard API quota metrics';

      if (isGoogleGemini) {
        quotaNote = 'Google AI Pro Subscription usage NOT_AVAILABLE_THROUGH_CURRENT_API. Showing API Quota telemetry.';
        if (quotaStatus === 'OK' && (latestMetric?.quotaType || dropped?.quotaType) === 'SUBSCRIPTION_QUOTA') {
          quotaStatus = 'NOT_AVAILABLE_THROUGH_CURRENT_API';
        }
      }

      summaries.push({
        modelKey: mKey,
        providerKey,
        totalRequests,
        totalInputTokens,
        totalOutputTokens,
        totalTokens,
        totalCachedTokens,
        totalReasoningTokens,
        avgLatencyMs,
        p95LatencyMs,
        totalErrors,
        totalRetries,
        totalFallbacks,
        totalCostUsd: totalCostUsd === null ? null : Number(totalCostUsd.toFixed(6)),
        quotaType,
        quotaStatus,
        quotaNote,
        lastUpdated: latestMetric ? latestMetric.timestamp : (dropped?.lastTimestamp ?? new Date().toISOString()),
        droppedMetricsCount
      });
    });

    return summaries;
  }
}

export const aiTelemetryService = new AiTelemetryService();
