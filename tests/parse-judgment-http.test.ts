import test from 'node:test';
import assert from 'node:assert';
import net from 'node:net';
import express from 'express';

// Audit 01, 7. kolo: HTTP integracni test toku parse-judgment.
// ClamAV, parser a MinIO jsou stubovane staticke metody, zbytek
// (Express routing, multer, autorizace pripadu, atestace) bezi realne.
process.env.JWT_SECRET = 'test-only-parse-judgment-http-secret';
delete process.env.SCAN_ATTESTATION_SECRET;

import { registerCaseCareRoutes } from '../src/routes/caseCareRoutes';
import { ClamAvService, parseClamAvResponse } from '../src/services/clamAvService';
import { JudgmentParserService } from '../src/services/judgmentParserService';
import { MinioStorageService } from '../src/services/minioStorageService';
import { dbStore } from '../src/services/dbStore';

const caseId = 'case-parse-judgment-http-7';
const user: any = {
  id: 'user-parse-judgment-http-7',
  email: 'parse-http@example.com',
  name: 'Parse HTTP Test',
  role: 'CLIENT',
  status: 'ACTIVE',
  totpEnabled: false,
};

const calls = { scan: 0, parse: 0, upload: 0, deleted: [] as Array<[string | undefined, string]> };
let scanImpl: () => Promise<any> = async () => ({ status: 'CLEAN', details: 'stream: OK' });

function resetCalls() {
  calls.scan = 0;
  calls.parse = 0;
  calls.upload = 0;
  calls.deleted = [];
}

async function withServer(fn: (base: string) => Promise<void>) {
  const app = express();
  const router = express.Router();
  router.use((req: any, _res, next) => { req.user = user; next(); });
  registerCaseCareRoutes(router);
  app.use('/api/cases', router);
  const server = app.listen(0);
  try {
    const port = (server.address() as any).port;
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

async function postJudgment(base: string) {
  const form = new FormData();
  form.append('document', new Blob([Buffer.from('%PDF-1.4 test')], { type: 'application/pdf' }), 'rozsudek.pdf');
  const res = await fetch(`${base}/api/cases/${caseId}/parse-judgment`, { method: 'POST', body: form });
  return { status: res.status, body: await res.json() as any };
}

test('7. kolo: ClamAV CLEAN jen z presne odpovedi stream: OK, jinak fail-closed', async () => {
  assert.strictEqual(parseClamAvResponse('stream: OK').status, 'CLEAN');
  assert.strictEqual(parseClamAvResponse('stream: OK\0').status, 'CLEAN');
  for (const bad of [
    'stream: OK FOUND',
    'stream: Eicar-Test-Signature FOUND',
    'stream: ERROR OK',
    'OK',
    'stream: OK extra',
    'stream:  OK',
    '',
    'stream: OK\nstream: Virus FOUND',
  ]) {
    assert.throws(() => parseClamAvResponse(bad), /ClamAV/, JSON.stringify(bad));
  }

  // Realny TCP tok scanBuffer proti falesnemu clamd.
  const replies = ['stream: OK\0', 'stream: OK FOUND\0'];
  const fake = net.createServer((socket) => {
    // Skutecny clamd odpovi po nulovem chunku, neceka na zavreni spojeni.
    let replied = false;
    socket.on('data', () => {
      if (replied) return;
      replied = true;
      setTimeout(() => socket.end(replies.shift()), 20);
    });
  });
  await new Promise<void>((resolve) => fake.listen(0, '127.0.0.1', resolve));
  const prevHost = process.env.CLAMAV_HOST;
  const prevPort = process.env.CLAMAV_PORT;
  process.env.CLAMAV_HOST = '127.0.0.1';
  process.env.CLAMAV_PORT = String((fake.address() as any).port);
  try {
    assert.strictEqual((await ClamAvService.scanBuffer(Buffer.from('cisty'))).status, 'CLEAN');
    await assert.rejects(() => ClamAvService.scanBuffer(Buffer.from('skodlivy')), /ClamAV Infected/);
  } finally {
    if (prevHost === undefined) delete process.env.CLAMAV_HOST; else process.env.CLAMAV_HOST = prevHost;
    if (prevPort === undefined) delete process.env.CLAMAV_PORT; else process.env.CLAMAV_PORT = prevPort;
    await new Promise<void>((resolve) => fake.close(() => resolve()));
  }
});

test('7. kolo: HTTP parse-judgment cisty soubor -> 200, atestace, zadne mazani', async () => {
  setupStubs();
  resetCalls();
  scanImpl = async () => ({ status: 'CLEAN', details: 'stream: OK' });
  await withServer(async (base) => {
    const { status, body } = await postJudgment(base);
    assert.strictEqual(status, 200, JSON.stringify(body));
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.fileMetadata.scanStatus, 'CLEAN');
    assert.ok(body.fileMetadata.scanAttestation, 'serverova atestace v odpovedi');
    assert.strictEqual(calls.scan, 1);
    assert.strictEqual(calls.parse, 1);
    assert.strictEqual(calls.upload, 1);
    assert.deepStrictEqual(calls.deleted, []);
  });
});

test('7. kolo: HTTP parse-judgment zamitnuty sken -> 503 REJECTED, parser ani upload nebezi', async () => {
  setupStubs();
  resetCalls();
  scanImpl = async () => { throw new Error('[ClamAV Infected] stream: Virus FOUND'); };
  await withServer(async (base) => {
    const { status, body } = await postJudgment(base);
    assert.strictEqual(status, 503, JSON.stringify(body));
    assert.strictEqual(body.scanStatus, 'REJECTED');
    assert.strictEqual(calls.scan, 1);
    assert.strictEqual(calls.parse, 0, 'parser nesmi bezet po zamitnutem skenu');
    assert.strictEqual(calls.upload, 0, 'soubor se nesmi ulozit do MinIO');
    assert.deepStrictEqual(calls.deleted, []);
  });
});

test('7. kolo: HTTP parse-judgment selhani HMAC atestace -> 503 a nahrany MinIO soubor smazan', async () => {
  setupStubs();
  resetCalls();
  scanImpl = async () => ({ status: 'CLEAN', details: 'stream: OK' });
  const prevJwt = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  delete process.env.SCAN_ATTESTATION_SECRET;
  try {
    await withServer(async (base) => {
      const { status, body } = await postJudgment(base);
      assert.strictEqual(status, 503, JSON.stringify(body));
      assert.strictEqual(body.scanStatus, 'REJECTED');
      assert.strictEqual(calls.upload, 1, 'upload probehl pred atestaci');
      assert.deepStrictEqual(
        calls.deleted,
        [['tatovacesta-studies', 'studies/rozsudek-http.pdf']],
        'osirely MinIO objekt musi byt smazan',
      );
    });
  } finally {
    process.env.JWT_SECRET = prevJwt;
  }
});

let stubsReady = false;
function setupStubs() {
  if (stubsReady) return;
  stubsReady = true;
  if (!dbStore.users.some((u: any) => u.id === user.id)) dbStore.users.push(user);
  if (!dbStore.cases.some((c: any) => c.id === caseId)) {
    dbStore.cases.push({
      id: caseId,
      ownerId: user.id,
      title: 'Parse judgment HTTP',
      caseNumber: '',
      court: 'Okresni soud',
      caseType: 'OPATROVNICKE',
      status: 'ACTIVE',
      description: '',
      currentCareType: 'STRIDAVA',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      children: [],
      participants: [],
    } as any);
  }
  (ClamAvService as any).scanBuffer = async () => { calls.scan += 1; return scanImpl(); };
  (JudgmentParserService as any).parseJudgmentFile = async () => {
    calls.parse += 1;
    return { extractedData: { court: 'Okresni soud', caseNumber: '1 P 1/2026' } };
  };
  (MinioStorageService as any).uploadPdf = async (buffer: Buffer) => {
    calls.upload += 1;
    return {
      bucket: 'tatovacesta-studies',
      objectKey: 'studies/rozsudek-http.pdf',
      pdfUrl: '/api/studies/pdf-file/studies%2Frozsudek-http.pdf',
      size: buffer.length,
      mimeType: 'application/pdf',
      fileHash: 'a'.repeat(64),
      storageProvider: 'MinIO',
    };
  };
  (MinioStorageService as any).deleteObject = async (bucket: string | undefined, objectKey: string) => {
    calls.deleted.push([bucket, objectKey]);
  };
}
