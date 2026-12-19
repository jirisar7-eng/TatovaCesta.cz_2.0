import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AiService } from '../src/services/AiService';
import { aiModelRegistry } from '../src/services/ai/aiModelRegistry';
import { aiPolicyEngine } from '../src/services/ai/aiPolicyEngine';
import { JudgmentParserService } from '../src/services/judgmentParserService';
import { setPrismaClientForTest } from '../src/db/prisma';

/**
 * Regrese AI P0/P1:
 * - registr jako brána i pro Gemini, žádný cross-provider model,
 * - sensitiveData/policy v AiService,
 * - pravdivé chyby bez klíče / při blokaci registrem / prázdné odpovědi,
 * - rozsudky: ověření sourceText, žádná výchozí confidence,
 * - anonymizedCount od AI se zahazuje, žádné tvrzení o vyhledávání
 *   judikatury ani statický badge „Aktivní“.
 */

const model = (providerKey: string, modelName: string, legalDataAllowed: boolean) => ({
  key: modelName,
  modelName,
  enabled: true,
  status: 'ACTIVE',
  lifecycleStatus: 'PAID',
  freeTier: false,
  legalDataAllowed,
  capabilities: ['chat'],
  routingPriority: 10,
  fallbackPriority: 10,
  provider: { key: providerKey, enabled: true, status: 'ACTIVE' },
});

const installRegistry = (models: any[]) => {
  setPrismaClientForTest({ aiModel: { findMany: async () => models } } as any);
};

describe('AI P0/P1 hardening', () => {
  const originalEnv = { ...process.env };
  const originalGetGeminiClient = (AiService as any).getGeminiClient;
  const originalGlobalPolicy = aiPolicyEngine.getGlobalPolicy();

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY_2;
    delete process.env.XAI_API_KEY;
    delete process.env.GROK_API_KEY;
    delete process.env.GROQ_API_KEY;
    aiPolicyEngine.updateGlobalPolicy({
      sensitiveDataPolicy: originalGlobalPolicy.sensitiveDataPolicy,
      legalDataPolicy: originalGlobalPolicy.legalDataPolicy,
    });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    (AiService as any).getGeminiClient = originalGetGeminiClient;
    setPrismaClientForTest(null as any);
    aiPolicyEngine.updateGlobalPolicy({
      sensitiveDataPolicy: originalGlobalPolicy.sensitiveDataPolicy,
      legalDataPolicy: originalGlobalPolicy.legalDataPolicy,
    });
  });

  test('cross-provider: getRoute pro Gemini nevrací model Groq', async () => {
    installRegistry([model('groq', 'llama-3.3-70b-versatile', true)]);
    const geminiRoute = await aiModelRegistry.getRoute({ preferredProviderKey: 'gemini' });
    assert.strictEqual(geminiRoute, null);
    const groqRoute = await aiModelRegistry.getRoute({ preferredProviderKey: 'groq' });
    assert.deepStrictEqual(groqRoute, { providerKey: 'groq', modelName: 'llama-3.3-70b-versatile' });
  });

  test('sensitiveData: model bez legalDataAllowed se pro citlivá data nepoužije', async () => {
    installRegistry([model('gemini', 'gemini-1.5-flash', false)]);
    assert.strictEqual(
      await aiModelRegistry.getRoute({ preferredProviderKey: 'gemini', sensitiveData: true }),
      null
    );
    assert.ok(await aiModelRegistry.getRoute({ preferredProviderKey: 'gemini', sensitiveData: false }));
  });

  test('policy DENY blokuje citlivá data i při legalDataAllowed=true', async () => {
    installRegistry([model('gemini', 'gemini-1.5-flash', true)]);
    aiPolicyEngine.updateGlobalPolicy({ sensitiveDataPolicy: 'DENY' });
    assert.strictEqual(
      await aiModelRegistry.getRoute({ preferredProviderKey: 'gemini', sensitiveData: true }),
      null
    );
  });

  test('bez klíče: pravdivá AI_AUTH_ERROR', async () => {
    installRegistry([model('gemini', 'gemini-1.5-flash', true)]);
    await assert.rejects(
      () => AiService.generateContent('dotaz'),
      /AI_AUTH_ERROR: Žádný AI poskytovatel není nakonfigurován/
    );
  });

  test('klíč je, ale registr Gemini nepovolí: AI_PROVIDER_UNAVAILABLE a Gemini se nevolá', async () => {
    process.env.GEMINI_API_KEY = 'mock-key';
    installRegistry([]);
    let called = false;
    (AiService as any).getGeminiClient = () => {
      called = true;
      return { models: { generateContent: async () => ({ text: 'nemá se stát' }) } };
    };
    await assert.rejects(
      () => AiService.generateContent('citlivý dotaz'),
      /AI_PROVIDER_UNAVAILABLE/
    );
    assert.strictEqual(called, false);
  });

  test('citlivá data ve výchozím stavu (fail-closed) neprojdou na neschválený model', async () => {
    process.env.GEMINI_API_KEY = 'mock-key';
    installRegistry([model('gemini', 'gemini-1.5-flash', false)]);
    let called = false;
    (AiService as any).getGeminiClient = () => {
      called = true;
      return { models: { generateContent: async () => ({ text: 'nemá se stát' }) } };
    };
    await assert.rejects(() => AiService.generateContent('rozsudek…'), /AI_PROVIDER_UNAVAILABLE/);
    assert.strictEqual(called, false);

    // Výslovně necítlivý vstup projde.
    const ok = await AiService.generateContent('veřejný text', { sensitiveData: false });
    assert.strictEqual(ok, 'nemá se stát');
    assert.strictEqual(called, true);
  });

  test('modelOverride registr neobchází', async () => {
    process.env.GEMINI_API_KEY = 'mock-key';
    installRegistry([model('gemini', 'gemini-1.5-flash', true)]);
    let calledWith: string | null = null;
    (AiService as any).getGeminiClient = () => ({
      models: {
        generateContent: async (params: any) => {
          calledWith = params.model;
          return { text: 'ok' };
        },
      },
    });
    await assert.rejects(
      () => AiService.generateContent('dotaz', { modelOverride: 'grok-2' }),
      /AI_PROVIDER_UNAVAILABLE/
    );
    assert.strictEqual(calledWith, null);

    const ok = await AiService.generateContent('dotaz', { modelOverride: 'gemini-1.5-flash' });
    assert.strictEqual(ok, 'ok');
    assert.strictEqual(calledWith, 'gemini-1.5-flash');
  });

  test('prázdná odpověď providera se nevydává za chybějící klíč', async () => {
    process.env.GEMINI_API_KEY = 'mock-key';
    installRegistry([model('gemini', 'gemini-1.5-flash', true)]);
    (AiService as any).getGeminiClient = () => ({
      models: { generateContent: async () => ({ text: '   ' }) },
    });
    await assert.rejects(
      () => AiService.generateContent('dotaz'),
      (err: any) => /AI_PROVIDER_ERROR/.test(err.message) && /prázdnou odpověď/.test(err.message)
    );
  });

  test('rozsudek: VERIFIED jen s confidence a sourceText ověřeným ve zdrojovém textu', () => {
    const doc = 'Okresní soud v Pardubicích. Sp. zn. 15 P 120/2025. Otec platí výživné 4 500 Kč měsíčně.';
    const ai = JSON.stringify({
      caseNumber: { value: '15 P 120/2025', confidence: 0.99, status: 'VERIFIED', sourceText: '15 P 120/2025' },
      // sourceText v dokumentu není -> nesmí být VERIFIED
      court: { value: 'Okresní soud v Brně', confidence: 0.99, status: 'VERIFIED', sourceText: 'Okresní soud v Brně' },
      // chybí confidence -> žádná výchozí hodnota, NEEDS_REVIEW a confidence 0
      alimonyAmount: { value: 4500, status: 'VERIFIED', sourceText: 'výživné 4 500 Kč' },
      // chybí sourceText -> NEEDS_REVIEW
      custodyType: { value: 'SHARED', confidence: 0.95, status: 'VERIFIED' },
    });
    const parsed = JudgmentParserService.parseResponse(ai, 'doc1', 'AI_TEXT', doc);
    assert.strictEqual(parsed.metadata?.fields.caseNumber.status, 'VERIFIED');
    assert.strictEqual(parsed.metadata?.fields.court.status, 'NEEDS_REVIEW');
    assert.strictEqual(parsed.metadata?.fields.alimonyAmount.status, 'NEEDS_REVIEW');
    assert.strictEqual(parsed.metadata?.fields.alimonyAmount.confidence, 0);
    assert.strictEqual(parsed.metadata?.fields.custodyType.status, 'NEEDS_REVIEW');
  });

  test('rozsudek bez zdrojového textu (OCR): nic není VERIFIED', () => {
    const ai = JSON.stringify({
      caseNumber: { value: '15 P 120/2025', confidence: 0.99, status: 'VERIFIED', sourceText: '15 P 120/2025' },
    });
    const parsed = JudgmentParserService.parseResponse(ai, 'doc2', 'AI_VISION');
    assert.strictEqual(parsed.metadata?.fields.caseNumber.status, 'NEEDS_REVIEW');
  });

  test('anonymizedCount od AI se zahazuje a UI netvrdí vyhledávání judikatury ani Aktivní', () => {
    const aiRoutes = readFileSync(new URL('../src/routes/aiRoutes.ts', import.meta.url), 'utf8');
    assert.ok(!aiRoutes.includes('"anonymizedCount": 3'), 'prompt nesmí po AI chtít anonymizedCount');
    assert.ok(aiRoutes.includes('parsedWithoutAnonymizedCount'), 'server musí anonymizedCount od AI zahodit');

    const caseManager = readFileSync(
      new URL('../src/components/public/ai/AiCaseManagerView.tsx', import.meta.url), 'utf8'
    );
    assert.ok(!caseManager.includes('data.anonymizedCount'), 'frontend nesmí přičítat anonymizedCount od AI');

    const assistant = readFileSync(
      new URL('../src/components/public/ai/AiAssistantView.tsx', import.meta.url), 'utf8'
    );
    assert.ok(!assistant.includes('vyhledává judikaturu'));
    assert.ok(!/>\s*Aktivní\s*</.test(assistant), 'statický badge Aktivní musí pryč');

    const shell = readFileSync(
      new URL('../src/components/sofie/SofieChatWindow.tsx', import.meta.url), 'utf8'
    );
    assert.ok(shell.includes('!res.ok'), 'globální Sofie musí kontrolovat res.ok');
    const model = readFileSync(
      new URL('../src/components/sofie/sofieChatModel.ts', import.meta.url), 'utf8'
    );
    assert.ok(model.includes("m.source === 'AI_PORTAL'") && model.includes('není to Sofie'), 'globální Sofie musí zobrazovat zdroj odpovědi');

    const orionRoutes = readFileSync(
      new URL('../src/routes/orionGlobalRoutes.ts', import.meta.url), 'utf8'
    );
    assert.ok(orionRoutes.includes('orionRateLimiter'), 'globální Sofie musí mít rate limit');
  });
});
