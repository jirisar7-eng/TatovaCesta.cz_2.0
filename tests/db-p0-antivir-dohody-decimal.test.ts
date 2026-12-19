import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { moneyDecimal } from '../src/services/money';

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('antivir default je NOT_SCANNED, ne CLEAN', () => {
  const schema = read('prisma/schema.prisma');
  assert.ok(!schema.includes('scanStatus      String   @default("CLEAN")'));
  assert.ok(!schema.includes('scanStatus         String        @default("CLEAN")'));
  assert.strictEqual((schema.match(/scanStatus\s+String\s+@default\("NOT_SCANNED"\)/g) || []).length, 2);
  for (const f of ['src/services/agentHandlers/documentProcessorHandler.ts', 'src/services/cms/content.ts']) {
    assert.ok(!read(f).includes("|| 'CLEAN'"), f);
  }
});

test('dohoda má verzi, hash, acceptedAt a revize nepřepisuje původní', () => {
  const schema = read('prisma/schema.prisma');
  for (const field of ['version      Int', 'contentHash  String?', 'acceptedAt   DateTime?', 'supersedesId String?']) {
    assert.ok(schema.includes(field), field);
  }
  const svc = read('src/services/coparentService.ts');
  assert.match(svc, /reviseAgreement/);
  assert.match(svc, /supersedesId: original\.id/);
  assert.match(svc, /version: Number\(original\.version \|\| 1\) \+ 1/);
  assert.ok(!/coParentAgreement[^\n]*\.update\(/.test(svc), 'žádný update dohody');
  assert.match(read('src/routes/coparentRoutes.ts'), /agreements\/:id\/revise/);
  assert.match(read('src/services/coparent/judgmentSetup.ts'), /contentHash: createHash\('sha256'\)/);
});

test('Decimal příprava: sloupce, dual-write, zaokrouhlení', () => {
  const schema = read('prisma/schema.prisma');
  for (const f of ['amountDecimal Decimal?', 'childSupportAmountDecimal Decimal?', 'monthlyAmountDecimal Decimal?', 'totalArrearsDecimal Decimal?']) {
    assert.ok(schema.includes(f), f);
  }
  assert.strictEqual(moneyDecimal(1234.567), '1234.57');
  assert.strictEqual(moneyDecimal('3000'), '3000.00');
  assert.strictEqual(moneyDecimal('x'), null);
  assert.match(read('src/services/coparentService.ts'), /amountDecimal: moneyDecimal\(amount\)/);
  const mig = read('prisma/migrations/20261219_db_p0_antivir_dohody_decimal/migration.sql');
  assert.match(mig, /ROUND\("amount"::numeric, 2\)/);
  assert.ok(!/DROP COLUMN|DROP TABLE/.test(mig), 'migrace je aditivní');
});

test('7 výstupů existuje a katalog má 149 modelů', () => {
  const doc = read('docs/db-rozsireni-7-vystupu-2026-12-19.md');
  for (const h of ['## 1.', '## 2.', '## 3.', '## 4.', '## 5.', '## 6.', '## 7.']) assert.ok(doc.includes(h), h);
  assert.match(doc, /Celkem 149 modelů/);
  assert.match(doc, /\*\*32\*\*/);
});

import { isDownloadable, redactDocumentDownload, redactCaseDownloads } from '../src/services/scanGate';

test('5. kolo: historicky acceptedAt se nevyplnuje, FK a unikatni omezeni dohod', () => {
  const mig = read('prisma/migrations/20261219_db_p0_antivir_dohody_decimal/migration.sql');
  assert.ok(!/SET "acceptedAt" = "createdAt"/.test(mig), 'zadny vymysleny acceptedAt');
  assert.match(mig, /FOREIGN KEY \("supersedesId"\) REFERENCES "CoParentAgreement"\("id"\)/);
  assert.match(mig, /CREATE UNIQUE INDEX "CoParentAgreement_supersedesId_key"/);
  assert.match(mig, /CREATE UNIQUE INDEX "CoParentAgreement_spaceId_title_version_key"/);
  assert.match(mig, /CHECK \("version" >= 1\)/);
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /supersedesId String\?\s+@unique/);
  assert.match(schema, /@@unique\(\[spaceId, title, version\]\)/);
  assert.match(schema, /@relation\("AgreementRevision", fields: \[supersedesId\]/);
});

test('5. kolo: download fail-closed pri NOT_SCANNED', () => {
  assert.strictEqual(isDownloadable('CLEAN'), true);
  for (const s of ['NOT_SCANNED', 'PENDING', 'INFECTED', 'REJECTED', undefined, null, '']) {
    assert.strictEqual(isDownloadable(s), false, String(s));
  }
  const blocked = redactDocumentDownload({ scanStatus: 'NOT_SCANNED', fileUrl: '/x.pdf', s3Bucket: 'b', s3ObjectKey: 'k' });
  assert.strictEqual(blocked.fileUrl, '');
  assert.strictEqual(blocked.s3ObjectKey, '');
  const clean = redactDocumentDownload({ scanStatus: 'CLEAN', fileUrl: '/x.pdf' });
  assert.strictEqual(clean.fileUrl, '/x.pdf');
  const c = redactCaseDownloads({ documents: [{ scanStatus: 'PENDING', fileUrl: '/y' }], evidence: [{ document: { scanStatus: 'NOT_SCANNED', fileUrl: '/z' } }] });
  assert.strictEqual(c.documents[0].fileUrl, '');
  assert.strictEqual(c.evidence[0].document.fileUrl, '');
  assert.match(read('src/services/clientCase/core.ts'), /redactCaseDownloads/);
  assert.match(read('src/services/clientCase/careTimeline.ts'), /isDownloadable/);
});

test('5. kolo: CI novou migraci vykona pres migrate deploy, ne jen resolve', () => {
  const sh = read('scripts/ci-clean-db.sh');
  assert.match(sh, /NEW_MIGRATION="20261219_db_p0_antivir_dohody_decimal"/);
  assert.ok(sh.indexOf('migrate deploy') > sh.indexOf('migrate resolve'), 'deploy po resolve ostatnich');
  assert.match(sh, /ci-verify-db-p0\.mjs/);
  const verify = read('scripts/ci-verify-db-p0.mjs');
  assert.match(verify, /finished_at/);
  assert.match(verify, /acceptedAt === null/);
});

test('5. kolo: dukaz zalohy bez osobnich dat', () => {
  const doc = read('docs/zaloha-obnova-dukaz-2026-12-19.md');
  assert.match(doc, /9 636 409 B/);
  assert.match(doc, /RESTORE_OK/);
  assert.match(doc, /NOT_VERIFIED/);
  assert.ok(!/@/.test(doc), 'zadne e-maily');
});
