import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-scan-attestation-secret';

import {
  issueJudgmentScanAttestation,
  verifiedJudgmentScanStatus,
  redactJudgmentDownload,
} from '../src/services/scanGate';
import { dbStore } from '../src/services/dbStore';
import { ClientCaseService } from '../src/services/clientCaseService';

const read = (p: string) => fs.readFileSync(p, 'utf8');
const caseId = 'case-scan-attestation-6';
const user: any = {
  id: 'user-scan-attestation-6',
  email: 'scan@example.com',
  name: 'Scan Test',
  role: 'CLIENT',
  status: 'ACTIVE',
  totpEnabled: false,
};

function metadata(overrides: Record<string, any> = {}) {
  return {
    fileName: 'rozsudek.pdf',
    fileUrl: '/api/studies/pdf-file/studies%2Frozsudek.pdf',
    s3Bucket: 'tatovacesta-studies',
    s3ObjectKey: 'studies/rozsudek.pdf',
    mimeType: 'application/pdf',
    size: 12345,
    fileHash: 'a'.repeat(64),
    storageProvider: 'MinIO',
    scanStatus: 'CLEAN',
    ...overrides,
  };
}

test('6. kolo: parse-judgment skenuje pred parsovanim i uploadem a vydava atestaci', () => {
  const route = read('src/routes/caseCareRoutes.ts');
  const parseRoute = route.slice(route.indexOf("router.post('/:caseId/parse-judgment'"));
  const scanAt = parseRoute.indexOf('ClamAvService.scanBuffer(file.buffer)');
  const parseAt = parseRoute.indexOf('JudgmentParserService.parseJudgmentFile');
  const uploadAt = parseRoute.indexOf('MinioStorageService.uploadPdf');
  assert.ok(scanAt >= 0 && scanAt < parseAt && scanAt < uploadAt, 'ClamAV musi byt prvni');
  assert.match(parseRoute, /scanStatus: 'REJECTED'/);
  assert.match(parseRoute, /issueJudgmentScanAttestation\(caseId, req\.user!\.id, fileMetadata\)/);
});

test('6. kolo: CLEAN jen z platne serverove atestace, ne z tvrzeni klienta', () => {
  const meta: any = metadata();
  assert.strictEqual(verifiedJudgmentScanStatus(caseId, user.id, meta), 'NOT_SCANNED');
  meta.scanAttestation = issueJudgmentScanAttestation(caseId, user.id, meta);
  assert.ok(meta.scanAttestation);
  assert.strictEqual(verifiedJudgmentScanStatus(caseId, user.id, meta), 'CLEAN');

  assert.strictEqual(
    verifiedJudgmentScanStatus(caseId, user.id, { ...meta, fileHash: 'b'.repeat(64) }),
    'NOT_SCANNED',
    'zmena hashe atestaci zneplatni',
  );
  assert.strictEqual(
    verifiedJudgmentScanStatus('jiny-pripad', user.id, meta),
    'NOT_SCANNED',
    'atestace je vazana na pripad',
  );
  assert.strictEqual(
    verifiedJudgmentScanStatus(caseId, 'jiny-uzivatel', meta),
    'NOT_SCANNED',
    'atestace je vazana na uzivatele',
  );
  assert.strictEqual(
    verifiedJudgmentScanStatus(caseId, user.id, { ...meta, fileUrl: '/zlo.pdf' }),
    'NOT_SCANNED',
    'zmena download cesty atestaci zneplatni',
  );

  const expired: any = metadata();
  expired.scanAttestation = issueJudgmentScanAttestation(caseId, user.id, expired, Date.now() - 3 * 60 * 60 * 1000);
  assert.strictEqual(verifiedJudgmentScanStatus(caseId, user.id, expired), 'NOT_SCANNED');
});

test('6. kolo: apply-judgment bez atestace zustava NOT_SCANNED, s atestaci CLEAN', async () => {
  dbStore.users.push(user);
  dbStore.cases.push({
    id: caseId,
    ownerId: user.id,
    title: 'Scan attestation',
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

  const base = {
    court: 'Okresni soud',
    caseNumber: '1 P 1/2026',
    childName: 'Test Dite',
    custodyType: 'SHARED',
    scheduleType: '7/7',
    handoverLocation: 'Test',
    handoverTime: '08:00',
  };

  const forged: any = await ClientCaseService.applyJudgmentToCase(
    caseId,
    user,
    { ...base, fileMetadata: metadata() },
    true,
  );
  assert.strictEqual(forged.document.scanStatus, 'NOT_SCANNED');
  assert.strictEqual(forged.document.fileUrl, '');
  assert.strictEqual(forged.document.s3ObjectKey, '');

  const meta: any = metadata();
  meta.scanAttestation = issueJudgmentScanAttestation(caseId, user.id, meta);
  const verified: any = await ClientCaseService.applyJudgmentToCase(
    caseId,
    user,
    { ...base, fileMetadata: meta },
    true,
  );
  assert.strictEqual(verified.document.scanStatus, 'CLEAN');
  assert.strictEqual(verified.document.fileUrl, meta.fileUrl);
  assert.strictEqual(verified.document.fileHash, meta.fileHash);

  const judgment = read('src/services/clientCase/judgment.ts');
  assert.ok(!judgment.includes("scanStatus: 'CLEAN'"), 'zadne hardcoded CLEAN v judgment.ts');
  assert.match(judgment, /verifiedJudgmentScanStatus\(caseId, requestingUser\.id, fileMeta\)/);
});

test('6. kolo: getJudgmentsByCaseId vraci fileUrl jen pri CLEAN rozsudku i dokumentu', () => {
  const doc = { scanStatus: 'CLEAN', fileUrl: '/x.pdf', s3Bucket: 'b', s3ObjectKey: 'k' };
  assert.strictEqual(redactJudgmentDownload({ scanStatus: 'CLEAN', document: doc }).document.fileUrl, '/x.pdf');
  for (const status of ['NOT_SCANNED', 'PENDING', 'INFECTED', 'REJECTED', undefined]) {
    const redacted = redactJudgmentDownload({ scanStatus: status, document: { ...doc } });
    assert.strictEqual(redacted.document.fileUrl, '', String(status));
    assert.strictEqual(redacted.document.s3ObjectKey, '', String(status));
  }
  const cleanJudgmentBadDoc = redactJudgmentDownload({
    scanStatus: 'CLEAN',
    document: { ...doc, scanStatus: 'NOT_SCANNED' },
  });
  assert.strictEqual(cleanJudgmentBadDoc.document.fileUrl, '');

  const exp = read('src/services/clientCase/export.ts');
  assert.match(exp, /judgments\.map\(\(j: any\) => redactJudgmentDownload\(j\)\)/);
});
