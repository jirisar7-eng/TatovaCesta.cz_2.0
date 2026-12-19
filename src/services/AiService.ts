import { apiFetch } from '../utils/apiClient';
import { GoogleGenAI } from '@google/genai';
import { aiStatsManager } from './qa/ai/aiStats';

export interface AiGenerateOptions {
  timeoutMs?: number;
  jsonMode?: boolean;
  /**
   * Požadovaný model. Není to obejití registru: použije se jen tehdy, když
   * přesně odpovídá aktivnímu modelu, který pro daného providera vrátí
   * registr (včetně politiky citlivých dat). Jinak se provider přeskočí.
   */
  modelOverride?: string;
  systemInstruction?: string;
  temperature?: number;
  /**
   * Obsahuje prompt citlivá/právní data (spis, rozsudek, zpráva rodiče,
   * údaje o dítěti)? Výchozí je true (fail-closed): model pak musí mít
   * v registru legalDataAllowed=true a efektivní politika nesmí být DENY.
   * false smí volající nastavit jen pro prokazatelně necítlivý, sanitizovaný
   * vstup (např. auditní nálezy bez PII).
   */
  sensitiveData?: boolean;
}

type ProviderKey = 'gemini' | 'grok' | 'groq';

export class AiService {
  private static getGeminiClient(keyEnvVar: string): GoogleGenAI {
    const key = process.env[keyEnvVar];
    if (!key) throw new Error(`${keyEnvVar} environment variable is missing`);
    return new GoogleGenAI({ apiKey: key });
  }

  /**
   * Registr modelů je brána pro VŠECHNY providery včetně Gemini: bez
   * aktivního modelu v registru (nebo při zákazu politikou citlivých dat)
   * se provider vůbec nevolá. Žádný natvrdo zapsaný fallback model.
   * Vrací název modelu, nebo null a důvod do `errors`.
   */
  private static async resolveRegistryModel(
    providerKey: ProviderKey,
    providerLabel: string,
    options: AiGenerateOptions | undefined,
    errors: Array<{ provider: string; error: string }>
  ): Promise<string | null> {
    const sensitiveData = options?.sensitiveData !== false;
    let route: { providerKey: string; modelName: string } | null = null;
    try {
      const registry = (await import('./ai/aiModelRegistry')).aiModelRegistry;
      route = await registry.getRoute({
        preferredProviderKey: providerKey,
        sensitiveData,
      });
    } catch {
      route = null;
    }

    if (!route) {
      errors.push({
        provider: providerLabel,
        error:
          `PROVIDER_UNAVAILABLE: V registru AI modelů není pro providera '${providerKey}' žádný aktivní model` +
          (sensitiveData
            ? ' povolený pro citlivá/právní data (legalDataAllowed a politika sensitiveDataPolicy). Model je vypnutý, nebo mu politika citlivá data zakazuje.'
            : '. Model je v registru vypnutý nebo chybí.'),
      });
      return null;
    }

    // Obrana proti cross-provider modelu: model jiného providera se nikdy
    // neposílá do API tohoto providera.
    if (route.providerKey !== providerKey) {
      errors.push({
        provider: providerLabel,
        error: `PROVIDER_UNAVAILABLE: Registr vrátil model providera '${route.providerKey}' pro dotaz na '${providerKey}'; cross-provider model se nepoužije.`,
      });
      return null;
    }

    if (options?.modelOverride && options.modelOverride !== route.modelName) {
      errors.push({
        provider: providerLabel,
        error: `PROVIDER_UNAVAILABLE: Požadovaný model '${options.modelOverride}' neodpovídá aktivnímu modelu '${route.modelName}' v registru pro providera '${providerKey}'; modelOverride registr neobchází.`,
      });
      return null;
    }

    return route.modelName;
  }

  /**
   * Universal AI content generation with multi-provider resilience.
   * Pořadí: Gemini (primární klíč) → Gemini (sekundární klíč) → Grok → Groq.
   * Každý krok musí projít registrem modelů a politikou citlivých dat.
   */
  static async generateContent(prompt: string, options?: AiGenerateOptions): Promise<string> {
    // timeoutMs je CELKOVÝ rozpočet přes všechny providery i registr,
    // ne limit na jednoho: jinak 4 provideři × limit drží dotaz desítky
    // sekund a proxy před serverem mezitím vrátí 502.
    const timeoutMs = options?.timeoutMs || 25000;
    const deadline = Date.now() + timeoutMs;
    const remainingMs = () => deadline - Date.now();
    const errors: Array<{ provider: string; error: string }> = [];
    let configuredProviders = 0;

    const withTimeout = async <T>(promise: Promise<T>, providerName: string): Promise<T> => {
      const budget = remainingMs();
      if (budget <= 0) {
        throw new Error(`Timeout: celkový limit ${timeoutMs}ms vyčerpán před voláním ${providerName}`);
      }
      let timer: NodeJS.Timeout;
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Timeout: ${providerName} neodpověděl do ${budget}ms`));
        }, budget);
      });
      try {
        return await Promise.race([promise, timeoutPromise]);
      } finally {
        clearTimeout(timer!);
      }
    };

    const geminiConfig: Record<string, any> = {};
    if (options?.systemInstruction && options.systemInstruction.trim().length > 0) {
      geminiConfig.systemInstruction = options.systemInstruction;
    }
    if (options?.jsonMode) {
      geminiConfig.responseMimeType = 'application/json';
    }
    if (typeof options?.temperature === 'number') {
      geminiConfig.temperature = options.temperature;
    }
    const geminiConfigParam = Object.keys(geminiConfig).length > 0 ? geminiConfig : undefined;

    const openAiMessages: Array<{ role: string; content: string }> = [];
    if (options?.systemInstruction && options.systemInstruction.trim().length > 0) {
      openAiMessages.push({ role: 'system', content: options.systemInstruction });
    }
    openAiMessages.push({ role: 'user', content: prompt });

    // Gemini (primární i sekundární klíč sdílejí stejný model z registru)
    const geminiKeys: Array<{ envVar: string; label: string; isFallback: boolean }> = [
      { envVar: 'GEMINI_API_KEY', label: 'Gemini Primary', isFallback: false },
      { envVar: 'GEMINI_API_KEY_2', label: 'Gemini Secondary', isFallback: true },
    ];

    for (const { envVar, label, isFallback } of geminiKeys) {
      if (!process.env[envVar]) continue;
      configuredProviders++;

      if (remainingMs() <= 0) { errors.push({ provider: label, error: 'Timeout: celkový limit vyčerpán.' }); continue; }
      const model = await withTimeout(this.resolveRegistryModel('gemini', label, options, errors), label).catch((e: any) => { errors.push({ provider: label, error: e?.message || String(e) }); return null; });
      if (!model) continue;

      const start = Date.now();
      aiStatsManager.startOperation('gemini', model);
      try {
        console.log(`[AiService] Calling ${label} AI (${model})...`);
        const ai = this.getGeminiClient(envVar);
        const responseObj = await withTimeout(
          ai.models.generateContent({ model, contents: prompt, config: geminiConfigParam }),
          label
        );
        const text = responseObj?.text || '';
        const latencyMs = Date.now() - start;

        if (text && text.trim().length > 0) {
          console.log(`[AiService] ${label} AI completed successfully in ${latencyMs}ms (${text.length} chars output).`);
          const usage = responseObj?.usageMetadata;
          aiStatsManager.recordCallDetails({
            provider: 'gemini',
            model,
            promptTokens: usage?.promptTokenCount || null,
            completionTokens: usage?.candidatesTokenCount || null,
            latencyMs,
            success: true,
            isFallback,
          });
          return text;
        }

        errors.push({ provider: label, error: 'Provider vrátil prázdnou odpověď.' });
        aiStatsManager.recordCallDetails({
          provider: 'gemini', model, latencyMs, success: false, isFallback,
          errorMsg: 'Provider vrátil prázdnou odpověď.',
        });
      } catch (err: any) {
        const latencyMs = Date.now() - start;
        const isTimeout = err?.message?.toLowerCase().includes('timeout') || false;
        console.warn(`[AiService] ${label} AI failed:`, err?.message || err);
        errors.push({ provider: label, error: err?.message || String(err) });
        aiStatsManager.recordCallDetails({
          provider: 'gemini', model, latencyMs, success: false, isTimeout, isFallback,
          errorMsg: err?.message || String(err),
        });
      } finally {
        aiStatsManager.endOperation();
      }
    }

    // OpenAI-kompatibilní fallbacky: Grok (xAI), Groq
    const openAiProviders: Array<{
      providerKey: ProviderKey;
      label: string;
      apiKey: string | undefined;
      url: string;
    }> = [
      {
        providerKey: 'grok',
        label: 'Grok AI',
        apiKey: process.env.XAI_API_KEY || process.env.GROK_API_KEY,
        url: 'https://api.x.ai/v1/chat/completions',
      },
      {
        providerKey: 'groq',
        label: 'Groq AI',
        apiKey: process.env.GROQ_API_KEY,
        url: 'https://api.groq.com/openai/v1/chat/completions',
      },
    ];

    for (const provider of openAiProviders) {
      if (!provider.apiKey) continue;
      configuredProviders++;

      if (remainingMs() <= 0) { errors.push({ provider: provider.label, error: 'Timeout: celkový limit vyčerpán.' }); continue; }
      const model = await withTimeout(this.resolveRegistryModel(provider.providerKey, provider.label, options, errors), provider.label).catch((e: any) => { errors.push({ provider: provider.label, error: e?.message || String(e) }); return null; });
      if (!model) continue;

      const start = Date.now();
      aiStatsManager.startOperation(provider.providerKey, model);
      try {
        console.log(`[AiService] Fallback to ${provider.label} (${model})...`);
        const call = async () => {
          const response = await apiFetch(provider.url, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${provider.apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model,
              messages: openAiMessages,
              temperature: typeof options?.temperature === 'number' ? options.temperature : 0.1,
              response_format: options?.jsonMode ? { type: 'json_object' } : undefined,
            }),
          });

          if (!response.ok) {
            const errData = await response.text().catch(() => '');
            throw new Error(`${provider.label} API returned HTTP ${response.status}: ${errData.slice(0, 200)}`);
          }
          return response.json();
        };

        const data: any = await withTimeout(call(), provider.label);
        const text = data.choices?.[0]?.message?.content || '';
        const latencyMs = Date.now() - start;

        if (text && text.trim().length > 0) {
          console.log(`[AiService] ${provider.label} fallback succeeded in ${latencyMs}ms.`);
          aiStatsManager.recordCallDetails({
            provider: provider.providerKey,
            model,
            promptTokens: data.usage?.prompt_tokens || null,
            completionTokens: data.usage?.completion_tokens || null,
            latencyMs,
            success: true,
            isFallback: true,
          });
          return text;
        }

        errors.push({ provider: provider.label, error: 'Provider vrátil prázdnou odpověď.' });
        aiStatsManager.recordCallDetails({
          provider: provider.providerKey, model, latencyMs, success: false, isFallback: true,
          errorMsg: 'Provider vrátil prázdnou odpověď.',
        });
      } catch (err: any) {
        const latencyMs = Date.now() - start;
        const isTimeout = err?.message?.toLowerCase().includes('timeout') || false;
        console.warn(`[AiService] ${provider.label} fallback failed:`, err?.message || err);
        errors.push({ provider: provider.label, error: err?.message || String(err) });
        aiStatsManager.recordCallDetails({
          provider: provider.providerKey, model, latencyMs, success: false, isTimeout, isFallback: true,
          errorMsg: err?.message || String(err),
        });
      } finally {
        aiStatsManager.endOperation();
      }
    }

    // Pravdivé chyby: rozlišit chybějící klíč, zákaz registrem/politikou,
    // kvótu a timeout. Prázdná odpověď ani blokace registrem se nesmí
    // vydávat za chybějící API klíč.
    if (configuredProviders === 0) {
      throw new Error(
        'AI_AUTH_ERROR: Žádný AI poskytovatel není nakonfigurován na serveru (chybí GEMINI_API_KEY, GEMINI_API_KEY_2, XAI_API_KEY/GROK_API_KEY i GROQ_API_KEY).'
      );
    }

    const detail = errors.map((e) => `${e.provider}: ${e.error}`).join('; ');

    if (errors.length > 0 && errors.every((e) => e.error.startsWith('PROVIDER_UNAVAILABLE'))) {
      throw new Error(
        `AI_PROVIDER_UNAVAILABLE: API klíč je nakonfigurován, ale registr AI modelů žádný model nepovolil (${detail}).`
      );
    }

    const isRateLimitError = (msg: string) =>
      msg.includes('429') || msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('rate limit');
    if (errors.length > 0 && errors.every((e) => isRateLimitError(e.error))) {
      throw new Error('AI_RATE_LIMIT: Poskytovatelé AI hlásí překročení kvóty nebo limitu požadavků.');
    }

    const isTimeoutError = (msg: string) => msg.toLowerCase().includes('timeout');
    if (errors.length > 0 && errors.every((e) => isTimeoutError(e.error))) {
      throw new Error('AI_TIMEOUT: Zpracování překročilo časový limit u všech dostupných poskytovatelů AI.');
    }

    throw new Error(`AI_PROVIDER_ERROR: Selhali všichni dostupní AI poskytovatelé (${detail})`);
  }
}
