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
}

export class AiTelemetryService {
  private metricsLog: AiTelemetryMetric[] = [];
  private readonly maxLogSize = 2000;

  public recordMetric(metric: Omit<AiTelemetryMetric, 'timestamp'>): AiTelemetryMetric {
    const fullMetric: AiTelemetryMetric = {
      ...metric,
      timestamp: new Date().toISOString()
    };

    this.metricsLog.push(fullMetric);
    if (this.metricsLog.length > this.maxLogSize) {
      this.metricsLog.shift();
    }

    return fullMetric;
  }

  public reset(): void {
    this.metricsLog = [];
  }

  public getTelemetryByCorrelationId(correlationId: string): AiTelemetryMetric[] {
    return this.metricsLog.filter(m => m.correlationId === correlationId);
  }

  public getTelemetrySummary(modelKey?: string): ModelTelemetrySummary[] {
    const grouped = new Map<string, AiTelemetryMetric[]>();

    for (const m of this.metricsLog) {
      if (modelKey && m.modelKey !== modelKey) continue;
      const key = `${m.providerKey}:${m.modelKey}`;
      const existing = grouped.get(key) || [];
      existing.push(m);
      grouped.set(key, existing);
    }

    const summaries: ModelTelemetrySummary[] = [];

    grouped.forEach((metrics, key) => {
      const [providerKey, mKey] = key.split(':');
      const totalRequests = metrics.reduce((acc, m) => acc + m.requestCount, 0);
      // Neznámá hodnota nesmí v součtu vypadat jako naměřená nula:
      // jakmile jeden záznam hodnotu nemá, celý součet je neznámý (null).
      const sumKnown = (values: Array<number | null>): number | null =>
        values.some(v => v === null || !Number.isFinite(v))
          ? null
          : values.reduce<number>((acc, v) => acc + (v as number), 0);
      const totalInputTokens = sumKnown(metrics.map(m => m.inputTokens));
      const totalOutputTokens = sumKnown(metrics.map(m => m.outputTokens));
      const totalTokens = sumKnown(metrics.map(m => m.totalTokens));
      const totalCachedTokens = sumKnown(metrics.map(m => m.cachedTokens));
      const totalReasoningTokens = sumKnown(metrics.map(m => m.reasoningTokens));
      const totalErrors = metrics.reduce((acc, m) => acc + m.errorsCount, 0);
      const totalRetries = metrics.reduce((acc, m) => acc + m.retriesCount, 0);
      const totalFallbacks = metrics.reduce((acc, m) => acc + m.fallbacksCount, 0);
      const totalCostUsd = sumKnown(metrics.map(m => m.estimatedCostUsd));

      // Průměr/p95 jen z úplné sady: jediná neznámá, neplatná nebo
      // agregovaná (requestCount != 1) latence znehodnotí výsledek na null,
      // jinak by částečný vzorek vypadal jako naměřený celek.
      const latencyComplete = metrics.length > 0 && metrics.every(m =>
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
      let quotaType: QuotaType = latestMetric?.quotaType || 'API_QUOTA';
      let quotaStatus: QuotaStatus = latestMetric?.quotaStatus || 'OK';
      let quotaNote = latestMetric?.quotaNote || 'Standard API quota metrics';

      if (isGoogleGemini) {
        quotaNote = 'Google AI Pro Subscription usage NOT_AVAILABLE_THROUGH_CURRENT_API. Showing API Quota telemetry.';
        if (quotaStatus === 'OK' && latestMetric?.quotaType === 'SUBSCRIPTION_QUOTA') {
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
        lastUpdated: latestMetric ? latestMetric.timestamp : new Date().toISOString()
      });
    });

    return summaries;
  }
}

export const aiTelemetryService = new AiTelemetryService();
