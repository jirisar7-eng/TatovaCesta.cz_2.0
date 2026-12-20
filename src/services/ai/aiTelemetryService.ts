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
  // Záznam modelu nad limitem kardinality, sloučený do souhrnného
  // přetečení. Není to identita skutečného modelu.
  isOverflowAggregate?: boolean;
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
  // True jen pro souhrnný řádek modelů, které se už nevešly do limitu
  // evidence vytlačených záznamů. Není to skutečný model: počty jsou
  // součtem přetečených modelů, latence/tokeny/náklady jsou null.
  isDroppedOverflowAggregate: boolean;
}

interface DroppedMetrics {
  isOverflowAggregate?: boolean;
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
  // Tvrdé limity paměti: bez nich by neomezený počet kombinací
  // provider/model (nebo extrémně dlouhé klíče) rostl donekonečna,
  // i když samotný kruhový buffer záznamů je omezený.
  public static readonly maxDroppedKeys = 256;
  public static readonly maxKeyLength = 128;
  private static readonly overflowKey = '\u0000dropped-overflow';
  public static readonly overflowProviderKey = 'NOT_VERIFIED';
  public static readonly overflowModelKey = '__dropped_overflow__';

  private metricsLog: AiTelemetryMetric[] = [];
  private readonly maxLogSize = 2000;
  // Záznamy vytlačené z kruhového bufferu se nesmí ztratit beze stopy:
  // bez této evidence by souhrn počítal průměr/p95 i součty jen ze
  // zachovaného výřezu a vydával je za celek.
  private droppedByKey = new Map<string, DroppedMetrics>();
  // Identity provider/model přijaté v této epoše telemetrie (do resetu).
  // Po naplnění limitu se nové identity slučují do přetečení už při
  // zápisu, takže souhrny ostatních modelů zůstávají úplné a pravdivé
  // a žádná mapa neroste bez omezení.
  private knownKeys = new Set<string>();

  private static keyOf(providerKey: string, modelKey: string): string {
    return `${providerKey}\u0000${modelKey}`;
  }

  // Klíč omezíme na pevnou délku; delší hodnoty dostanou otisk celého
  // původního textu, aby se různé dlouhé klíče tiše neslily do jednoho.
  private static boundKey(value: string): string {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed) return 'NOT_VERIFIED';
    if (trimmed.length <= AiTelemetryService.maxKeyLength) return trimmed;
    let hash = 0x811c9dc5;
    for (let i = 0; i < trimmed.length; i += 1) {
      hash ^= trimmed.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    const suffix = `#${hash.toString(16).padStart(8, '0')}`;
    return trimmed.slice(0, AiTelemetryService.maxKeyLength - suffix.length) + suffix;
  }

  public recordMetric(metric: Omit<AiTelemetryMetric, 'timestamp'>): AiTelemetryMetric {
    const fullMetric: AiTelemetryMetric = {
      ...metric,
      correlationId: AiTelemetryService.boundKey(metric.correlationId),
      providerKey: AiTelemetryService.boundKey(metric.providerKey),
      modelKey: AiTelemetryService.boundKey(metric.modelKey),
      providerModelId: AiTelemetryService.boundKey(metric.providerModelId),
      quotaNote: metric.quotaNote?.slice(0, 256),
      timestamp: new Date().toISOString()
    };

    const identityKey = AiTelemetryService.keyOf(fullMetric.providerKey, fullMetric.modelKey);
    const isReservedOverflow = fullMetric.providerKey === AiTelemetryService.overflowProviderKey
      && fullMetric.modelKey === AiTelemetryService.overflowModelKey;
    if (isReservedOverflow || (!this.knownKeys.has(identityKey)
      && this.knownKeys.size >= AiTelemetryService.maxDroppedKeys - 1)) {
      fullMetric.providerKey = AiTelemetryService.overflowProviderKey;
      fullMetric.modelKey = AiTelemetryService.overflowModelKey;
      fullMetric.providerModelId = AiTelemetryService.overflowModelKey;
      fullMetric.isOverflowAggregate = true;
      fullMetric.quotaType = 'UNKNOWN';
      fullMetric.quotaStatus = 'NOT_AVAILABLE_THROUGH_CURRENT_API';
      fullMetric.quotaNote = 'Souhrn modelů nad limitem evidence telemetrie; jednotlivé modely ani kvóta nejsou doložené (NOT_VERIFIED).';
    } else {
      this.knownKeys.add(identityKey);
    }

    this.metricsLog.push(fullMetric);
    if (this.metricsLog.length > this.maxLogSize) {
      const dropped = this.metricsLog.shift();
      if (dropped) {
        const key = AiTelemetryService.keyOf(dropped.providerKey, dropped.modelKey);
        // Mapa evidence má tvrdý limit včetně souhrnného přetečení:
        // další modely se nesmí hromadit bez omezení ani tiše zmizet.
        // Přetečené modely se sečtou do pravdivě označeného agregátu;
        // jejich jednotlivá identita už doložená není.
        // Pojistka: při limitu identit při zápisu sem víc než
        // maxDroppedKeys různých klíčů dorazit nemůže.
        const useOverflow = !this.droppedByKey.has(key)
          && this.droppedByKey.size >= AiTelemetryService.maxDroppedKeys;
        const targetKey = useOverflow ? AiTelemetryService.overflowKey : key;
        const existing = this.droppedByKey.get(targetKey);
        if (existing) {
          existing.metricsCount += 1;
          existing.requestCount += dropped.requestCount;
          existing.errorsCount += dropped.errorsCount;
          existing.retriesCount += dropped.retriesCount;
          existing.fallbacksCount += dropped.fallbacksCount;
          if (!existing.isOverflowAggregate) {
            existing.quotaType = dropped.quotaType;
            existing.quotaStatus = dropped.quotaStatus;
            existing.quotaNote = dropped.quotaNote;
          }
          existing.lastTimestamp = dropped.timestamp;
        } else if (useOverflow) {
          this.droppedByKey.set(targetKey, {
            isOverflowAggregate: true,
            providerKey: AiTelemetryService.overflowProviderKey,
            modelKey: AiTelemetryService.overflowModelKey,
            metricsCount: 1,
            requestCount: dropped.requestCount,
            errorsCount: dropped.errorsCount,
            retriesCount: dropped.retriesCount,
            fallbacksCount: dropped.fallbacksCount,
            quotaType: 'UNKNOWN',
            quotaStatus: 'NOT_AVAILABLE_THROUGH_CURRENT_API',
            quotaNote: 'Souhrn modelů nad limitem evidence telemetrie; jednotlivé modely ani kvóta nejsou doložené (NOT_VERIFIED).',
            lastTimestamp: dropped.timestamp,
          });
        } else {
          this.droppedByKey.set(targetKey, {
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
    this.knownKeys.clear();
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
      // Přetečený agregát slučuje různé modely, takže jeho latence,
      // tokeny ani náklady nejsou hodnotou žádného skutečného modelu.
      // Musí být null hned, ne až po vytlačení záznamů z bufferu.
      const isOverflowAggregate = (dropped?.isOverflowAggregate ?? false)
        || metrics.some(m => m.isOverflowAggregate);
      const totalRequests = metrics.reduce((acc, m) => acc + m.requestCount, 0)
        + (dropped?.requestCount ?? 0);
      // Neznámá hodnota nesmí v součtu vypadat jako naměřená nula:
      // jakmile jeden záznam hodnotu nemá, celý součet je neznámý (null).
      // Totéž platí pro záznamy vytlačené z bufferu — součet jen ze
      // zachovaného výřezu není celek.
      const sumKnown = (values: Array<number | null>): number | null =>
        isOverflowAggregate || hasDropped || values.some(v => v === null || !Number.isFinite(v))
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
      const latencyComplete = !isOverflowAggregate && !hasDropped && metrics.length > 0 && metrics.every(m =>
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
      let quotaNote = latestMetric?.quotaNote || dropped?.quotaNote || 'Quota NOT_VERIFIED: stav kvóty nebyl doložen.';

      if (isGoogleGemini && !dropped?.isOverflowAggregate) {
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
        droppedMetricsCount,
        isDroppedOverflowAggregate: isOverflowAggregate
      });
    });

    return summaries;
  }
}

export const aiTelemetryService = new AiTelemetryService();
