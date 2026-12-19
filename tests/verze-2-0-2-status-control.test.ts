import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import request from 'supertest';
import { APP_VERSION } from '../src/config/appVersion';
import { applyStatusCors, STATUS_CORS_ORIGINS } from '../src/config/statusCors';
import { createControlIntegrationRouter } from '../src/routes/controlIntegrationRoutes';
import { buildProjectRegistrationManifest } from '../src/services/synthesisControlClient';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

describe('verze 2.0.2, status a Control', () => {
  test('jedna verze všude: package.json, appVersion, version.json', () => {
    assert.equal(APP_VERSION, '2.0.2');
    assert.equal(JSON.parse(read('package.json')).version, '2.0.2');
    const v = JSON.parse(read('public/version.json'));
    assert.equal(v.project, 'tata-ma-pravo');
    assert.equal(v.version, '2.0.2');
    assert.ok(v.changelog.includes('2.0.2'));
    assert.ok(read('public/sw.js').includes("tata-ma-pravo-v5"));
  });

  test('/api/version hlásí verzi statusu i Controlu', async () => {
    const app = express();
    app.use(createControlIntegrationRouter({
      adminGuard: [(_req: any, res: any) => res.status(401).json({})],
      evaluateReleaseGate: (() => ({})) as any,
      reportAuditStatus: (async () => ({ sent: false, reason: 'not_configured' })) as any,
    }));
    const res = await request(app).get('/api/version')
      .set('Origin', 'https://status.tatovacesta.cz');
    assert.equal(res.status, 200);
    assert.equal(res.body.version, '2.0.2');
    assert.equal(res.body.project, 'tata-ma-pravo');
    assert.equal(res.headers['access-control-allow-origin'], 'https://status.tatovacesta.cz');
    assert.equal(res.headers['cache-control'], 'no-store');
  });

  test('CORS jen pro status a Control, cizí origin nic nedostane', () => {
    const mk = () => {
      const h: Record<string, string> = {};
      return { h, res: { setHeader: (k: string, v: string) => { h[k] = v; } } };
    };
    for (const origin of STATUS_CORS_ORIGINS) {
      const { h, res } = mk();
      assert.equal(applyStatusCors({ headers: { origin } }, res), true);
      assert.equal(h['Access-Control-Allow-Origin'], origin);
      assert.ok(!('Access-Control-Allow-Credentials' in h));
    }
    const { h, res } = mk();
    assert.equal(applyStatusCors({ headers: { origin: 'https://evil.example' } }, res), false);
    assert.deepEqual(h, {});
    // health v server.ts CORS používá také
    assert.ok(read('server.ts').includes('applyStatusCors(req as any, res as any)'));
  });

  test('manifest pro Control nese novou verzi a cesty health/version', () => {
    const m = buildProjectRegistrationManifest(APP_VERSION);
    assert.equal(m.slug, 'tata-ma-pravo');
    assert.equal(m.version, '2.0.2');
    assert.equal(m.healthPath, '/api/health');
    assert.equal(m.versionPath, '/api/version');
    assert.ok(m.requestedScopes.includes('heartbeat'));
  });
});
