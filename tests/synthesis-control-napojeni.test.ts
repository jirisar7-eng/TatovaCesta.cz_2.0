import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import request from 'supertest';
import {
  buildProjectRegistrationManifest,
  controlConfigStatus,
  controlConfigured,
  fetchEntitlements,
  fetchProjectCatalog,
  isValidControlBaseUrl,
  reportAuditStatus,
  resetControlCacheForTests,
  sendHeartbeat,
} from '../src/services/synthesisControlClient';
import { buildAuditStatusReport } from '../src/services/audit/controlAuditReport';
import { createControlIntegrationRouter } from '../src/routes/controlIntegrationRoutes';
import { APP_VERSION, getAppVersion } from '../src/config/appVersion';

const ENV_KEYS = [
  'SYNTHESIS_CONTROL_ENABLED', 'SYNTHESIS_CONTROL_URL', 'SYNTHESIS_API_KEY',
  'SYNTHESIS_LICENCE_KEY', 'SYNTHESIS_PROJECT_SLUG', 'PUBLIC_BASE_URL',
  'RELEASE_VERSION',
];
const savedEnv: Record<string, string | undefined> = {};
const realFetch = globalThis.fetch;
let fetchCalls: { url: string; init?: any }[] = [];

function mockFetch(handler: (url: string, init?: any) => any) {
  globalThis.fetch = (async (url: any, init?: any) => {
    fetchCalls.push({ url: String(url), init });
    return handler(String(url), init);
  }) as any;
}
const jsonRes = (status: number, body: any) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

function enableControl() {
  process.env.SYNTHESIS_CONTROL_ENABLED = 'true';
  process.env.SYNTHESIS_CONTROL_URL = 'https://control.example.cz/';
  process.env.SYNTHESIS_API_KEY = 'test-api-key-value';
  process.env.SYNTHESIS_LICENCE_KEY = 'test-licence-value';
}

beforeEach(() => {
  for (const k of ENV_KEYS) { savedEnv[k] = process.env[k]; delete process.env[k]; }
  fetchCalls = [];
  resetControlCacheForTests();
  mockFetch(() => { throw new Error('fetch nesmí být volán'); });
});
afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  globalThis.fetch = realFetch;
  resetControlCacheForTests();
});

describe('Synthesis Control napojení — fail-closed bez klíče', () => {
  test('bez env: autentizovaná úroveň se nevolá, veřejný rozcestník jede kanonicky bez klíče', async () => {
    assert.equal(controlConfigured(), false);
    assert.deepEqual(await fetchEntitlements(), {});
    assert.equal(await sendHeartbeat(APP_VERSION), false);
    // Veřejný rozcestník (bez klíče) se pokusí o kanonický
    // Control; mock fetch hází, takže pravdivě null = statický
    // katalog, a žádný Authorization se neposílá.
    assert.equal(await fetchProjectCatalog(), null);
    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0].url, 'https://control.tatovacesta.cz/v1/public/projects?lang=cs');
    assert.equal(fetchCalls[0].init?.headers, undefined);
    fetchCalls = [];
    const delivery = await reportAuditStatus({
      project: 'tata-ma-pravo', version: APP_VERSION, evaluatedAt: 'x',
      verdict: 'UNKNOWN', isMergeable: false, summary: {}, health: {},
      blockerCodes: [], evidence: {},
    });
    assert.deepEqual(delivery, { sent: false, reason: 'not_configured' });
    assert.equal(fetchCalls.length, 0);
  });

  test('zapnuté bez API klíče: heartbeat ani přepínače se nevolají', async () => {
    process.env.SYNTHESIS_CONTROL_ENABLED = 'true';
    process.env.SYNTHESIS_CONTROL_URL = 'https://control.example.cz';
    assert.equal(controlConfigured(), false);
    assert.equal(await sendHeartbeat(APP_VERSION), false);
    assert.deepEqual(await fetchEntitlements(), {});
    assert.equal(fetchCalls.length, 0);
    const status = controlConfigStatus();
    assert.ok(status.missing.includes('SYNTHESIS_API_KEY'));
    assert.equal(status.identities.apiKey, 'absent');
  });

  test('http adresa mimo localhost a URL s údaji jsou odmítnuté', () => {
    assert.equal(isValidControlBaseUrl('http://control.example.cz'), false);
    assert.equal(isValidControlBaseUrl('https://user:pass@control.example.cz'), false);
    assert.equal(isValidControlBaseUrl('https://control.example.cz'), true);
    assert.equal(isValidControlBaseUrl('http://localhost:3000'), true);
    assert.equal(isValidControlBaseUrl('javascript:alert(1)'), false);
  });
});

describe('Synthesis Control napojení — kontrakt Control 1.20.22', () => {
  test('heartbeat: POST /v1/project/heartbeat, verze + schopnosti, bez licence', async () => {
    enableControl();
    mockFetch(() => jsonRes(200, { ok: true }));
    assert.equal(await sendHeartbeat(APP_VERSION), true);
    assert.equal(fetchCalls.length, 1);
    assert.equal(fetchCalls[0].url, 'https://control.example.cz/v1/project/heartbeat');
    assert.equal(fetchCalls[0].init.method, 'POST');
    assert.equal(fetchCalls[0].init.headers.Authorization, 'Bearer test-api-key-value');
    const body = JSON.parse(fetchCalls[0].init.body);
    assert.equal(body.version, APP_VERSION);
    assert.ok(Array.isArray(body.capabilities) && body.capabilities.includes('features'));
    assert.ok(!JSON.stringify(body).includes('test-licence-value'));
    assert.ok(!JSON.stringify(body).includes('test-api-key-value'));
  });

  test('přepínače: GET /v1/project/features, jen doslovné true', async () => {
    enableControl();
    mockFetch(() => jsonRes(200, {
      ok: true,
      features: { zapnuto: true, vypnuto: false, text: 'true', cislo: 1 },
    }));
    assert.deepEqual(await fetchEntitlements(), { zapnuto: true });
    assert.equal(fetchCalls[0].url, 'https://control.example.cz/v1/project/features');
  });

  test('prepared projekt (404 features) = prázdné přepínače', async () => {
    enableControl();
    mockFetch(() => jsonRes(404, { ok: false, error: 'unknown_product' }));
    assert.deepEqual(await fetchEntitlements(), {});
  });

  test('rozcestník: veřejný endpoint bez klíče, prepared není visible', async () => {
    enableControl();
    mockFetch(() => jsonRes(200, {
      ok: true,
      projects: [
        { slug: 'bezpecne-se-samem', name: 'Sam', status: 'active', url: 'https://zachranar.example.cz/' },
        { slug: 'cteni-se-samem', name: 'Čtení', status: 'coming_soon', url: 'https://cteni.example.cz/' },
        { slug: 'Špatný Slug', status: 'active' },
      ],
    }));
    const catalog = await fetchProjectCatalog();
    assert.equal(fetchCalls[0].url, 'https://control.example.cz/v1/public/projects?lang=cs');
    assert.equal(fetchCalls[0].init?.headers, undefined);
    assert.deepEqual(catalog?.map((p) => [p.slug, p.visible]), [
      ['bezpecne-se-samem', true],
      ['cteni-se-samem', false],
    ]);
  });

  test('hlášení auditů: odmítnutí Controlu se hlásí jako neodesláno', async () => {
    enableControl();
    mockFetch(() => jsonRes(404, { ok: false }));
    const delivery = await reportAuditStatus({
      project: 'tata-ma-pravo', version: APP_VERSION, evaluatedAt: 'x',
      verdict: 'DO_NOT_MERGE', isMergeable: false, summary: {}, health: {},
      blockerCodes: ['OPEN_P0_FINDING'], evidence: {},
    });
    assert.deepEqual(delivery, { sent: false, reason: 'rejected', status: 404 });
    assert.equal(fetchCalls[0].url, 'https://control.example.cz/v1/project/audit-status');
  });
});

describe('Registrace, verze a report auditů', () => {
  test('manifest: prepared, skrytá karta, CZ+SK, bez klíčů', () => {
    enableControl();
    const manifest = buildProjectRegistrationManifest(APP_VERSION);
    assert.equal(manifest.slug, 'tata-ma-pravo');
    assert.equal(manifest.status, 'prepared');
    assert.equal(manifest.card.visibility, 'hidden');
    assert.equal(manifest.card.publiclyVisible, false);
    assert.ok(manifest.name.cs && manifest.name.sk);
    assert.equal(manifest.healthPath, '/api/health');
    assert.equal(manifest.versionPath, '/api/version');
    assert.equal(manifest.healthUrl, 'https://tatovacesta.cz/api/health');
    assert.equal(manifest.versionUrl, 'https://tatovacesta.cz/api/version');
    const serialized = JSON.stringify(manifest);
    assert.ok(!serialized.includes('test-api-key-value'));
    assert.ok(!serialized.includes('test-licence-value'));
  });

  test('manifest s PUBLIC_BASE_URL doplní https health/version URL', () => {
    process.env.PUBLIC_BASE_URL = 'https://tatovacesta.example.cz/';
    const manifest = buildProjectRegistrationManifest(APP_VERSION);
    assert.equal(manifest.healthUrl, 'https://tatovacesta.example.cz/api/health');
    assert.equal(manifest.versionUrl, 'https://tatovacesta.example.cz/api/version');
  });

  test('verze odpovídá package.json, neplatná env verze se ignoruje', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));
    assert.equal(APP_VERSION, pkg.version);
    assert.equal(getAppVersion({ RELEASE_VERSION: '9.9.9' } as any), '9.9.9');
    assert.equal(getAppVersion({ RELEASE_VERSION: 'špatná verze!' } as any), APP_VERSION);
  });

  test('report auditů nese jen agregáty a kódy, žádné texty ani tajemství', () => {
    const report = buildAuditStatusReport({
      verdict: 'DO_NOT_MERGE',
      isMergeable: true,
      evaluatedAt: '2026-12-18T21:00:00.000Z',
      blockers: [
        { code: 'OPEN_P0_FINDING', message: 'tajné heslo xyz', severity: 'P0', component: 'SECURITY' },
        { code: 'neplatný kód!', message: 'x', severity: 'P1', component: 'SECURITY' },
      ],
      warnings: ['varování s e-mailem nekdo@example.cz'],
      evidence: {
        tscStatus: 'UNKNOWN', testSuiteStatus: 'VERIFIED',
        buildStatus: 'FAILED', migrationStatus: 'UNKNOWN',
      },
      health: {
        databaseAndMigrations: { status: 'UNKNOWN', message: 'detail' },
        securityAndRbac: { status: 'FAILED', message: 'detail' },
        controlPlane: { status: 'VERIFIED', message: 'detail' },
        testSuiteAndBuild: { status: 'UNKNOWN', message: 'detail' },
        aiSubsystem: { status: 'VERIFIED', message: 'detail' },
      },
      summary: {
        openP0: 1, openP1: 0, openP2: 2, openP3: 3, criticalRegressions: 0,
        activeControlPlaneActions: 0, totalAudits: 10,
        latestAuditDate: '2026-12-18', latestAuditStatus: 'FAIL',
      },
    } as any, APP_VERSION);
    assert.equal(report.isMergeable, false);
    assert.deepEqual(report.blockerCodes, ['OPEN_P0_FINDING']);
    assert.equal(report.summary.openP0, 1);
    assert.equal(report.health.securityAndRbac, 'FAILED');
    const serialized = JSON.stringify(report);
    assert.ok(!serialized.includes('tajné'));
    assert.ok(!serialized.includes('example.cz'));
    assert.ok(!serialized.includes('detail'));
  });
});

describe('Endpointy napojení', () => {
  const appWith = (guard: any, reportImpl?: any) => {
    const app = express();
    app.use(express.json());
    app.use(createControlIntegrationRouter({
      adminGuard: [guard],
      evaluateReleaseGate: async () => ({
        verdict: 'UNKNOWN', isMergeable: false,
        evaluatedAt: '2026-12-18T21:00:00.000Z', blockers: [], warnings: [],
        evidence: {
          tscStatus: 'UNKNOWN', testSuiteStatus: 'UNKNOWN',
          buildStatus: 'UNKNOWN', migrationStatus: 'UNKNOWN',
        },
        health: {
          databaseAndMigrations: { status: 'UNKNOWN', message: '' },
          securityAndRbac: { status: 'UNKNOWN', message: '' },
          controlPlane: { status: 'UNKNOWN', message: '' },
          testSuiteAndBuild: { status: 'UNKNOWN', message: '' },
          aiSubsystem: { status: 'VERIFIED', message: '' },
        },
        summary: {
          openP0: 0, openP1: 0, openP2: 0, openP3: 0, criticalRegressions: 0,
          activeControlPlaneActions: 0, totalAudits: 0,
        },
      }) as any,
      reportAuditStatus: reportImpl || reportAuditStatus,
    }));
    return app;
  };
  const allow = (_req: any, _res: any, next: any) => next();
  const deny = (_req: any, res: any) => res.status(403).json({ success: false });

  test('GET /api/version je veřejná a vrací projekt a verzi', async () => {
    const res = await request(appWith(deny)).get('/api/version');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { project: 'tata-ma-pravo', name: 'Táta má právo', version: APP_VERSION, status: 'ok', healthPath: '/api/health', versionPath: '/api/version' });
  });

  test('registrace bez ADMIN guardu neprojde', async () => {
    const res = await request(appWith(deny)).get('/api/admin/control/registration');
    assert.equal(res.status, 403);
  });

  test('registrace pro ADMIN bez klíče: manifest + missing, žádné tajemství', async () => {
    const res = await request(appWith(allow)).get('/api/admin/control/registration');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.manifest.status, 'prepared');
    assert.equal(res.body.data.control.configured, false);
    assert.ok(res.body.data.control.missing.includes('SYNTHESIS_API_KEY'));
    assert.equal(res.body.data.registration, 'manual-in-control');
  });

  test('hlášení auditů bez klíče: 503, neodesláno, nic se nevolá', async () => {
    const res = await request(appWith(allow)).post('/api/admin/control/audit-report');
    assert.equal(res.status, 503);
    assert.equal(res.body.success, false);
    assert.equal(res.body.data.delivery.sent, false);
    assert.equal(res.body.data.report.verdict, 'UNKNOWN');
    assert.equal(fetchCalls.length, 0);
  });

  test('server.ts montuje routy a health nese projekt', () => {
    const server = readFileSync(new URL('../server.ts', import.meta.url), 'utf-8');
    assert.ok(server.includes('app.use(controlIntegrationRoutes)'));
    assert.ok(server.includes("app.get('/api/health'"));
    assert.ok(server.includes('project: PROJECT_SLUG'));
    assert.ok(server.indexOf('app.use(controlIntegrationRoutes)')
      < server.indexOf("app.use('/api', (req, res)"));
  });
});
