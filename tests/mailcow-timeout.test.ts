import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  getMailcowConfig,
  describeMailcowTargets,
  describeMailcowTls,
  isPrivateMailcowHost,
  getMailcowMailboxes,
  makeMailcowRequest,
  checkMailcowHealth,
  MailcowRequestError,
} from '../src/services/mailcowService';

const servers: any[] = [];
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

describe('Mailcow TLS: interní certifikát nesedí na veřejné jméno', () => {
  const originalEnv = { ...process.env };
  // Self-signed certifikát pro mail.tatovacesta.cz — jako interní nginx,
  // který na 8443 neprezentuje veřejně ověřitelný certifikát pro SNI jméno.
  const dir = mkdtempSync(join(tmpdir(), 'mailcow-tls-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', join(dir, 'key.pem'), '-out', join(dir, 'cert.pem'), '-days', '1',
    '-subj', '/CN=mail.tatovacesta.cz', '-addext', 'subjectAltName=DNS:mail.tatovacesta.cz'], { stdio: 'ignore' });
  const key = readFileSync(join(dir, 'key.pem'), 'utf8');
  const cert = readFileSync(join(dir, 'cert.pem'), 'utf8');
  const listenTls = async (): Promise<number> => {
    const server = https.createServer({ key, cert }, jsonMailboxes);
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    return (server.address() as any).port;
  };
  beforeEach(() => {
    for (const key2 of Object.keys(process.env)) if (key2.startsWith('MAILCOW_')) delete process.env[key2];
    delete process.env.NODE_ENV;
    process.env.MAILCOW_API_KEY = 'test-key';
  });
  afterEach(async () => {
    process.env = { ...originalEnv };
    await Promise.all(servers.splice(0).map((srv) => new Promise<void>((r) => { srv.closeAllConnections?.(); srv.close(() => r()); })));
  });

  test('privátní host se pozná, veřejný ne', () => {
    assert.equal(isPrivateMailcowHost('nginx-mailcow'), true);
    assert.equal(isPrivateMailcowHost('172.22.1.8'), true);
    assert.equal(isPrivateMailcowHost('127.0.0.1'), true);
    assert.equal(isPrivateMailcowHost('mail.tatovacesta.cz'), false);
    assert.equal(isPrivateMailcowHost('91.241.9.124'), false);
  });

  test('interní privátní https cíl se self-signed certifikátem projde, diagnostika nelže', async () => {
    const port = await listenTls();
    process.env.MAILCOW_PUBLIC_URL = 'https://mail.tatovacesta.cz';
    process.env.MAILCOW_INTERNAL_URL = `https://127.0.0.1:${port}`;
    assert.deepEqual(describeMailcowTls(), [
      { kind: 'internal', tlsVerify: false },
      { kind: 'public', tlsVerify: true },
    ]);
    const mailboxes = await getMailcowMailboxes();
    assert.equal(mailboxes.length, 1);
    const health = await checkMailcowHealth();
    assert.equal(health.healthy, true);
    assert.equal(health.targetKind, 'internal');
    assert.equal(health.tlsValidation, false);
    assert.match(health.tlsValidationNote || '', /Veřejná cesta ověřuje vždy/);
  });

  test('veřejná cesta self-signed certifikát dál odmítá (ověření se nevypíná)', async () => {
    const port = await listenTls();
    process.env.MAILCOW_INTERNAL_DISCOVERY = 'false';
    process.env.MAILCOW_PUBLIC_URL = `https://127.0.0.1:${port}`;
    assert.deepEqual(describeMailcowTls(), [{ kind: 'public', tlsVerify: true }]);
    await assert.rejects(
      makeMailcowRequest({ method: 'GET', endpoint: '/api/v1/get/mailbox/all', timeoutMs: 3000 }),
      (err: any) => err instanceof MailcowRequestError && err.category === 'tls',
    );
  });

  test('MAILCOW_INTERNAL_TLS_VERIFY=true vrátí plné ověření i interně', async () => {
    const port = await listenTls();
    process.env.MAILCOW_PUBLIC_URL = 'http://127.0.0.1:9';
    process.env.MAILCOW_INTERNAL_URL = `https://127.0.0.1:${port}`;
    process.env.MAILCOW_INTERNAL_TLS_VERIFY = 'true';
    process.env.MAILCOW_INTERNAL_DISCOVERY = 'false';
    // Veřejný fallback by visel; stačí ověřit, že interní pokus padá na TLS.
    await assert.rejects(
      makeMailcowRequest({ method: 'GET', endpoint: '/api/v1/get/mailbox/all', timeoutMs: 1500 }),
      (err: any) => err instanceof MailcowRequestError && err.attempts[0].category === 'tls',
    );
  });

  test('MAILCOW_INTERNAL_CA zapne plné ověření interního cíle', async () => {
    const port = await listenTls();
    process.env.MAILCOW_PUBLIC_URL = 'https://mail.tatovacesta.cz';
    process.env.MAILCOW_INTERNAL_URL = `https://127.0.0.1:${port}`;
    process.env.MAILCOW_INTERNAL_CA = cert;
    assert.deepEqual(describeMailcowTls()[0], { kind: 'internal', tlsVerify: true });
    const mailboxes = await getMailcowMailboxes();
    assert.equal(mailboxes.length, 1);
    const health = await checkMailcowHealth();
    assert.equal(health.tlsValidation, true);
    assert.equal(health.tlsValidationNote, undefined);
  });
});
