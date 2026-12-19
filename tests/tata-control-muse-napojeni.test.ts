// Napojení Táta má právo na Synthesis Control a Control/Muse
// (Jiří 19. 12. 2026). Veřejná úroveň bez klíče jede na
// kanonické adrese, autentizovaná zůstává fail-closed a
// dobrovolnický Muse projekt se pravdivě hlásí jako
// připravený, ne zapnutý v Controlu.
import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildProjectRegistrationManifest,
  controlBaseConfigured,
  controlConfigStatus,
  controlConfigured,
  DEFAULT_CONTROL_BASE_URL,
  fetchProjectCatalog,
  resetControlCacheForTests,
} from '../src/services/synthesisControlClient';
import { APP_VERSION } from '../src/config/appVersion';

const ENV_KEYS = [
  'SYNTHESIS_CONTROL_ENABLED', 'SYNTHESIS_CONTROL_URL', 'SYNTHESIS_API_KEY',
  'SYNTHESIS_LICENCE_KEY', 'SYNTHESIS_PROJECT_SLUG', 'PUBLIC_BASE_URL',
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

beforeEach(() => {
  for (const k of ENV_KEYS) { savedEnv[k] = process.env[k]; delete process.env[k]; }
  fetchCalls = [];
  resetControlCacheForTests();
});
afterEach(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
  globalThis.fetch = realFetch;
  resetControlCacheForTests();
});

describe('Táta na Control — veřejná úroveň', () => {
  test('bez env: rozcestník z kanonického Controlu bez klíče, autentizovaná úroveň vypnutá', async () => {
    mockFetch(() => jsonRes(200, {
      ok: true,
      projects: [{
        slug: 'tata-ma-pravo', name: 'Táta má právo', status: 'active',
        url: 'https://tatovacesta.cz/',
      }],
    }));
    assert.equal(controlBaseConfigured(), true);
    assert.equal(controlConfigured(), false);
    const catalog = await fetchProjectCatalog();
    assert.equal(fetchCalls[0].url, `${DEFAULT_CONTROL_BASE_URL}/v1/public/projects?lang=cs`);
    assert.equal(fetchCalls[0].init?.headers, undefined);
    assert.deepEqual(catalog?.map((p) => [p.slug, p.visible]), [['tata-ma-pravo', true]]);
    const status = controlConfigStatus();
    assert.equal(status.publicCatalog, 'enabled');
    assert.equal(status.baseUrl, DEFAULT_CONTROL_BASE_URL);
    assert.equal(status.muse.pageUrl, 'https://control.tatovacesta.cz/muse');
    assert.equal(status.muse.manifestUrl, 'https://control.tatovacesta.cz/muse/connector.json');
    assert.ok(status.missing.includes('SYNTHESIS_API_KEY'));
    assert.ok(!status.missing.includes('SYNTHESIS_CONTROL_URL'));
  });

  test('SYNTHESIS_CONTROL_ENABLED=false veřejný rozcestník výslovně vypne', async () => {
    process.env.SYNTHESIS_CONTROL_ENABLED = 'false';
    mockFetch(() => { throw new Error('fetch nesmí být volán'); });
    assert.equal(controlBaseConfigured(), false);
    assert.equal(await fetchProjectCatalog(), null);
    assert.equal(fetchCalls.length, 0);
    assert.equal(controlConfigStatus().publicCatalog, 'disabled');
  });

  test('neplatná env adresa Controlu napojení vypne, klíč nikam neodejde', async () => {
    process.env.SYNTHESIS_CONTROL_ENABLED = 'true';
    process.env.SYNTHESIS_CONTROL_URL = 'http://cizi.example.cz';
    process.env.SYNTHESIS_API_KEY = 'test-api-key-value';
    mockFetch(() => { throw new Error('fetch nesmí být volán'); });
    assert.equal(controlBaseConfigured(), false);
    assert.equal(controlConfigured(), false);
    assert.equal(await fetchProjectCatalog(), null);
    assert.equal(fetchCalls.length, 0);
    assert.ok(controlConfigStatus().missing.includes('SYNTHESIS_CONTROL_URL'));
  });

  test('rozcestník se cachuje a při výpadku Controlu drží poslední verzi', async () => {
    let fail = false;
    mockFetch(() => {
      if (fail) throw new Error('Control neodpovídá');
      return jsonRes(200, {
        ok: true,
        projects: [{ slug: 'tata-ma-pravo', status: 'active', url: 'https://tatovacesta.cz/' }],
      });
    });
    const first = await fetchProjectCatalog();
    const second = await fetchProjectCatalog();
    assert.equal(fetchCalls.length, 1, 'druhé čtení jde z cache');
    assert.deepEqual(second, first);
    fail = true;
    // Po expiraci cache by se volalo znovu; tady ověřujeme jen
    // to, že čerstvá cache výpadek vůbec neřeší.
    assert.deepEqual(await fetchProjectCatalog(), first);
  });
});

describe('Táta na Control/Muse — manifest', () => {
  test('manifest nese kartu rozcestníku s health/version a Muse blok, bez tajemství', () => {
    process.env.SYNTHESIS_API_KEY = 'test-api-key-value';
    process.env.SYNTHESIS_LICENCE_KEY = 'test-licence-value';
    const m = buildProjectRegistrationManifest(APP_VERSION);
    assert.equal(m.manifestVersion, '0.2.0');
    assert.equal(m.directory.slug, 'tata-ma-pravo');
    assert.equal(m.directory.url, 'https://tatovacesta.cz/');
    assert.equal(m.directory.healthUrl, 'https://tatovacesta.cz/api/health');
    assert.equal(m.directory.versionUrl, 'https://tatovacesta.cz/api/version');
    assert.equal(m.directory.sortOrder, 10);
    assert.equal(m.control.baseUrl, 'https://control.tatovacesta.cz');
    assert.equal(m.control.musePageUrl, 'https://control.tatovacesta.cz/muse');
    assert.equal(m.control.museManifestUrl, 'https://control.tatovacesta.cz/muse/connector.json');
    assert.equal(m.control.museGuideUrl, 'https://control.tatovacesta.cz/muse/navod');
    // Pravdivost: dobrovolnický token v Controlu zatím platí
    // jen pro Sama; Táta je připravený, ne zapnutý.
    assert.equal(m.control.museVolunteerProject, 'prepared-not-enabled-in-control');
    assert.equal(m.control.agentCapabilitiesPath, '/api/agent/capabilities');
    assert.equal(m.control.sofieProfilePath, '/sofie');
    const serialized = JSON.stringify(m);
    assert.ok(!serialized.includes('test-api-key-value'));
    assert.ok(!serialized.includes('test-licence-value'));
  });

  test('stránka projektů odkazuje Control i Control/Muse a říká zdroj dat', () => {
    const page = readFileSync(
      new URL('../src/components/public/EcosystemProjectsPage.tsx', import.meta.url), 'utf-8');
    assert.ok(page.includes('https://control.tatovacesta.cz/'));
    assert.ok(page.includes('https://control.tatovacesta.cz/muse'));
    assert.ok(page.includes('vlastním tokenem'));
    assert.ok(page.includes('Rozcestník je napojený na Synthesis Control'));
    assert.ok(page.includes('min-h-[44px]'));
  });

  test('dokumentace popisuje obě úrovně i pravdivý stav Muse projektu', () => {
    const doc = readFileSync(
      new URL('../docs/synthesis-control-napojeni.md', import.meta.url), 'utf-8');
    assert.ok(doc.includes('control.tatovacesta.cz/muse'));
    assert.ok(doc.includes('prepared-not-enabled-in-control'));
    assert.ok(doc.includes('SYNTHESIS_CONTROL_ENABLED=false'));
  });
});
