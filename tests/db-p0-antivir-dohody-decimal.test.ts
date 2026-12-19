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
