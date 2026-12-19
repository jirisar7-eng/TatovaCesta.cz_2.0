import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  getMailcowConfig,
  checkMailcowHealth,
  getMailcowMailboxes,
} from '../src/services/mailcowService';
import { aiModelRegistry } from '../src/services/ai/aiModelRegistry';
import { aiTelemetryService } from '../src/services/ai/aiTelemetryService';
import { aiStatsManager } from '../src/services/qa/ai/aiStats';
import { setPrismaClientForTest } from '../src/db/prisma';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf-8');

describe('Mailcow: žádná natvrdo interní adresa, pravdivý nedostupný stav', () => {
  const originalEnv = { ...process.env };
  beforeEach(() => {
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('MAILCOW_')) delete process.env[key];
    }
  });
  afterEach(() => {
    process.env = { ...originalEnv };
  });

  test('bez explicitní konfigurace se nepoužije žádná interní IP', () => {
    const config = getMailcowConfig();
    assert.equal(config.effectiveTargetIp, undefined);
  });

  test('explicitně nastavená interní IP se použije (provozovatelova volba)', () => {
    process.env.MAILCOW_INTERNAL_IP = '192.0.2.10';
    assert.equal(getMailcowConfig().effectiveTargetIp, '192.0.2.10');
  });

  test('health bez API klíče: MISCONFIGURED a žádné interní pole', async () => {
    const health: any = await checkMailcowHealth();
    assert.equal(health.status, 'MISCONFIGURED');
    assert.equal(health.healthy, false);
    for (const field of ['internalUrl', 'internalTargetIp', 'resolvedPublicIp', 'targetAddress', 'apiKeyLength', 'errorDetails']) {
      assert.equal(field in health, false, `health nesmí obsahovat ${field}`);
    }
  });

  test('chyba připojení neprozradí adresu ani kód ECONNREFUSED', async () => {
    process.env.MAILCOW_PUBLIC_URL = 'https://127.0.0.1:9';
    process.env.MAILCOW_API_KEY = 'test-key';
    await assert.rejects(getMailcowMailboxes(), (err: any) => {
      assert.ok(!err.message.includes('127.0.0.1'), err.message);
      assert.ok(!err.message.includes('ECONNREFUSED'), err.message);
      assert.ok(err.message.includes('nedostupná'), err.message);
      return true;
    });
  });

  test('UI a compose neobsahují natvrdo interní adresu Mailcow', () => {
    for (const path of [
      'src/components/admin/mailcow/MailcowModals.tsx',
      'src/components/admin/mailcow/useMailcowManager.ts',
      'src/services/mailcowService.ts',
      'docker-compose.yml',
      'docker-compose.prod.yml',
      'docker-compose.dev.yml',
    ]) {
      assert.ok(!read(path).includes('172.22.1.14'), path);
    }
  });
});

describe('Server: správa přes Cockpit, žádný runtime v portálu', () => {
  test('UI je rozcestník do Cockpitu bez interní adresy a bez runtime API', () => {
    const ui = read('src/components/admin/CockpitManagement.tsx');
    assert.ok(!ui.includes('10.211.2.130'));
    assert.ok(!ui.includes('/api/admin/vps'));
    assert.ok(ui.includes('Server přes Cockpit'));
    assert.ok(ui.includes('Stav Cockpitu ani kontejnerů se z této stránky neověřuje'));
  });

  test('compose nemá docker-proxy ani socket a server nemá VPS routy', () => {
    const compose = read('docker-compose.prod.yml');
    assert.ok(!compose.includes('docker-proxy'));
    assert.ok(!compose.includes('docker.sock'));
    assert.ok(!read('server.ts').includes('adminVpsRoutes'));
  });

  test('infrastrukturní audit: kontejnery a logy jsou UNKNOWN, ne falešný PASS', () => {
    const part1 = read('src/services/audit/infrastructure/infrastructurePart1.ts');
    assert.ok(!part1.includes('Isolated Container'));
    assert.ok(part1.includes("status: 'UNKNOWN'"));
    assert.ok(part1.includes('Stav kontejnerů se z portálu neověřuje'));
    const part3 = read('src/services/audit/infrastructure/infrastructurePart3.ts');
    assert.ok(part3.includes('Logy se z portálu neanalyzují'));
    const mailcow = read('src/services/audit/infrastructure/infrastructurePart2.ts');
    assert.ok(mailcow.includes("healthResult.healthy ? 'PASS' : 'FAIL'"));
  });
});

// --- AI registr s falešnou Prisma ---
function fakePrisma(initialProviders: any[] = [], initialModels: any[] = []) {
  const providers = [...initialProviders];
  const models = [...initialModels];
  let seq = 0;
  return {
    _providers: providers,
    _models: models,
    aiProvider: {
      findUnique: async ({ where }: any) => providers.find((p) => p.key === where.key) ?? null,
      create: async ({ data }: any) => {
        const record = { id: `provider-${++seq}`, ...data };
        providers.push(record);
        return record;
      },
      count: async () => providers.length,
      findMany: async () => providers.map((p) => ({ ...p, models: models.filter((m) => m.providerId === p.id) })),
    },
    aiModel: {
      findFirst: async ({ where }: any) =>
        models.find(
          (m) =>
            m.providerId === where.providerId &&
            where.OR.some((cond: any) => (cond.key && m.key === cond.key) || (cond.modelName && m.modelName === cond.modelName))
        ) ?? null,
      create: async ({ data }: any) => {
        const record = { id: `model-${++seq}`, ...data };
        models.push(record);
        return record;
      },
      count: async () => models.length,
      findMany: async () => models.filter((m) => m.enabled),
    },
  };
}

describe('AI registr: seed doplní katalog, chyba DB není prázdný registr', () => {
  const originalEnv = { ...process.env };
  afterEach(() => {
    process.env = { ...originalEnv };
    setPrismaClientForTest(null);
  });

  test('částečně zaplněný registr (jen Gemini, 0 modelů) se doplní vč. OpenAI', async () => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.XAI_API_KEY;
    delete process.env.GROQ_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    process.env.GEMINI_API_KEY = 'test-key';
    const fake = fakePrisma([{ id: 'existing-gemini', key: 'gemini', name: 'Google Gemini', enabled: true }]);
    setPrismaClientForTest(fake);

    const result = await aiModelRegistry.seedInitialCatalog();
    assert.equal(result.totalProviders, 5);
    assert.equal(result.createdProviders, 4);
    assert.ok(result.totalModels >= 5);
    const openai = fake._providers.find((p: any) => p.key === 'openai');
    assert.ok(openai, 'OpenAI provider musí v registru existovat');
    // fail-closed: bez klíče v prostředí nový provider/model není aktivní
    assert.equal(openai.enabled, false);
    const geminiModel = fake._models.find((m: any) => m.key === 'gemini-1.5-flash');
    assert.equal(geminiModel.enabled, true, 'Gemini s klíčem smí být aktivní');
    const grokModel = fake._models.find((m: any) => m.key === 'grok-2');
    assert.equal(grokModel.enabled, false, 'Grok bez klíče zůstává vypnutý');

    // idempotence: druhý běh nic nevytváří
    const second = await aiModelRegistry.seedInitialCatalog();
    assert.equal(second.createdProviders, 0);
    assert.equal(second.createdModels, 0);
  });

  test('chyba databáze při přehledu providerů se propaguje, nevrací prázdné pole', async () => {
    setPrismaClientForTest({
      aiProvider: {
        findMany: async () => {
          throw new Error('DB down');
        },
      },
    });
    await assert.rejects(aiModelRegistry.getProvidersOverview(), /DB down/);
  });

  test('health-check prázdného registru hlásí FAILED, ne OK', async () => {
    setPrismaClientForTest(fakePrisma());
    const results = await aiModelRegistry.triggerHealthCheck();
    assert.equal(results[0].status, 'FAILED');
  });

  test('health-check zapnutého providera bez klíče hlásí FAILED', async () => {
    delete process.env.OPENAI_API_KEY;
    const fake = fakePrisma([{ id: 'p1', key: 'openai', name: 'OpenAI', enabled: true }]);
    setPrismaClientForTest(fake);
    const results = await aiModelRegistry.triggerHealthCheck('openai');
    assert.equal(results[0].status, 'FAILED');
    assert.ok(!results[0].message.includes('v pořádku'));
  });
});

describe('AI telemetrie: skutečná volání se zapisují do telemetrie registru', () => {
  test('recordCallDetails vytvoří telemetrický souhrn modelu', () => {
    const model = `test-model-${Date.now()}`;
    aiStatsManager.recordCallDetails({
      provider: 'gemini',
      model,
      promptTokens: 10,
      completionTokens: 5,
      latencyMs: 42,
      success: true,
    });
    const summary = aiTelemetryService.getTelemetrySummary(model);
    assert.equal(summary.length, 1);
    assert.equal(summary[0].totalRequests, 1);
    assert.equal(summary[0].totalTokens, 15);
  });
});
