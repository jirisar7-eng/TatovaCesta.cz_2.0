import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {
  getMailcowConfig,
  describeMailcowTargets,
  getMailcowMailboxes,
  makeMailcowRequest,
  checkMailcowHealth,
  MailcowRequestError,
} from '../src/services/mailcowService';

const servers: http.Server[] = [];
const listen = async (handler: http.RequestListener): Promise<number> => {
  const server = http.createServer(handler);
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return (server.address() as any).port;
};
const jsonMailboxes: http.RequestListener = (_req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify([{ username: 'helena@tatovacesta.cz', name: 'Helena', active: 1, quota: 3072 }]));
};
const hang: http.RequestListener = () => { /* nikdy neodpoví */ };

describe('Mailcow timeout: interní cíl, fallback a celkový limit', () => {
  const originalEnv = { ...process.env };
  beforeEach(() => {
    for (const key of Object.keys(process.env)) {
      if (key.startsWith('MAILCOW_')) delete process.env[key];
    }
    delete process.env.NODE_ENV;
    process.env.MAILCOW_API_KEY = 'test-key';
  });
  afterEach(async () => {
    process.env = { ...originalEnv };
    await Promise.all(servers.splice(0).map((s) => new Promise<void>((r) => { s.closeAllConnections?.(); s.close(() => r()); })));
  });

  test('explicitní interní URL určuje hostname i port cíle (dřív se zahazovala)', async () => {
    const port = await listen(jsonMailboxes);
    process.env.MAILCOW_PUBLIC_URL = 'https://mail.tatovacesta.cz';
    process.env.MAILCOW_INTERNAL_URL = `http://127.0.0.1:${port}`;
    const config = getMailcowConfig();
    assert.equal(config.internalHost, '127.0.0.1');
    assert.equal(config.internalPort, port);
    assert.deepEqual(describeMailcowTargets(), ['internal', 'public']);
    const mailboxes = await getMailcowMailboxes();
    assert.equal(mailboxes[0].username, 'helena@tatovacesta.cz');
    const health = await checkMailcowHealth();
    assert.equal(health.healthy, true);
    assert.equal(health.targetKind, 'internal');
    assert.equal(health.attempts[0].category, 'ok');
    assert.equal(health.tlsValidation, false, 'http interní cíl nesmí tvrdit TLS validaci');
  });

  test('produkce bez interní adresy zkouší nejdřív službu na interní síti', () => {
    process.env.NODE_ENV = 'production';
    assert.equal(getMailcowConfig().discoveryHost, 'nginx-mailcow');
    assert.equal(getMailcowConfig().discoveryPort, 8443, 'interní nginx Mailcow poslouchá na 8443, ne 443');
    assert.deepEqual(describeMailcowTargets(), ['internal', 'public']);
    process.env.MAILCOW_INTERNAL_DISCOVERY = 'false';
    assert.deepEqual(describeMailcowTargets(), ['public']);
  });

  test('nedostupný interní cíl spadne na veřejnou adresu', async () => {
    const publicPort = await listen(jsonMailboxes);
    process.env.MAILCOW_PUBLIC_URL = `http://127.0.0.1:${publicPort}`;
    process.env.MAILCOW_INTERNAL_URL = 'http://127.0.0.1:9';
    const mailboxes = await getMailcowMailboxes();
    assert.equal(mailboxes.length, 1);
    const health = await checkMailcowHealth();
    assert.equal(health.targetKind, 'public');
    assert.equal(health.attempts.length, 2);
    assert.equal(health.attempts[0].category, 'connect');
    assert.equal(health.attempts[1].category, 'ok');
  });

  test('celkový limit platí pro všechny pokusy a diagnostika je pravdivá', async () => {
    const internalPort = await listen(hang);
    const publicPort = await listen(hang);
    process.env.MAILCOW_PUBLIC_URL = `http://127.0.0.1:${publicPort}`;
    process.env.MAILCOW_INTERNAL_URL = `http://127.0.0.1:${internalPort}`;
    const started = Date.now();
    await assert.rejects(
      makeMailcowRequest({ method: 'GET', endpoint: '/api/v1/get/mailbox/all', timeoutMs: 1200 }),
      (err: any) => {
        assert.ok(err instanceof MailcowRequestError);
        assert.equal(err.category, 'timeout');
        assert.equal(err.attempts.length, 2);
        assert.ok(!err.message.includes('127.0.0.1'));
        return true;
      },
    );
    assert.ok(Date.now() - started < 2500, 'nesmí viset násobek limitu');
  });

  test('zápis se po timeoutu na další cíl neopakuje', async () => {
    let publicHits = 0;
    const internalPort = await listen(hang);
    const publicPort = await listen((req, res) => { publicHits++; jsonMailboxes(req, res); });
    process.env.MAILCOW_PUBLIC_URL = `http://127.0.0.1:${publicPort}`;
    process.env.MAILCOW_INTERNAL_URL = `http://127.0.0.1:${internalPort}`;
    await assert.rejects(
      makeMailcowRequest({ method: 'POST', endpoint: '/api/v1/add/mailbox', body: {}, timeoutMs: 1200 }),
      (err: any) => err instanceof MailcowRequestError && err.category === 'timeout',
    );
    assert.equal(publicHits, 0);
  });
});

describe('Mailcow interní port 8443', () => {
  const originalEnv = { ...process.env };
  beforeEach(() => {
    for (const key of Object.keys(process.env)) if (key.startsWith('MAILCOW_')) delete process.env[key];
    delete process.env.NODE_ENV;
    process.env.MAILCOW_API_KEY = 'test-key';
  });
  afterEach(() => { process.env = { ...originalEnv }; });

  test('interní URL bez portu míří na 8443, explicitní port platí', () => {
    process.env.MAILCOW_INTERNAL_URL = 'https://nginx-mailcow';
    assert.equal(getMailcowConfig().internalPort, 8443);
    process.env.MAILCOW_INTERNAL_URL = 'https://nginx-mailcow:9443';
    assert.equal(getMailcowConfig().internalPort, 9443);
  });

  test('interní IP míří na 8443 a MAILCOW_INTERNAL_PORT přebíjí výchozí', () => {
    process.env.MAILCOW_INTERNAL_IP = '172.22.1.10';
    assert.equal(getMailcowConfig().internalPort, 8443);
    process.env.MAILCOW_INTERNAL_PORT = '9443';
    assert.equal(getMailcowConfig().internalPort, 9443);
    delete process.env.MAILCOW_INTERNAL_IP;
    process.env.NODE_ENV = 'production';
    assert.equal(getMailcowConfig().discoveryPort, 9443);
  });
});
