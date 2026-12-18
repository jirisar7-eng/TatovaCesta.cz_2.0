import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dedupeFindings, findingKey } from '../src/services/audit/auditDedup';
import { RegressionEngine } from '../src/services/audit/regressionEngine';

const f = (code: string, title: string, status: any, severity: any = 'P1') => ({
  id: `${code}-${title}-${status}`, auditId: 'a', code, title, description: '',
  severity, status, firstDetectedAt: '', lastSeenAt: '',
});
const rec = (id: string, date: string, findings: any[], sha = id) => ({
  id, filename: `${id}.md`, title: id, type: 'GENERAL', date, scope: [], status: 'UNKNOWN',
  metrics: { p0Count: 0, p1Count: 0, p2Count: 0, p3Count: 0, testsTotal: 0, testsPassed: 0, testsFailed: 0 },
  source: id, sourceSha: sha, trustLevel: 'UNKNOWN', findings, createdAt: '', updatedAt: '',
}) as any;

test('stejný nález v mnoha historických auditech = jeden otevřený', () => {
  const records = Array.from({ length: 50 }, (_, i) =>
    rec(`a${i}`, `2026-08-${String(i % 28 + 1).padStart(2, '0')}`, [f('SEC-01', 'Chybí MFA', 'OPEN')]));
  const d = dedupeFindings(records);
  assert.equal(d.current.length, 1);
  assert.equal(d.open.length, 1);
  assert.equal(d.duplicateOccurrences, 49);
});

test('nejnovější zmínka vyhrává: opravený nález není otevřený', () => {
  const d = dedupeFindings([
    rec('old', '2026-08-01', [f('SEC-01', 'Chybí MFA', 'OPEN')]),
    rec('new', '2026-09-01', [f('SEC-01', 'Chybí MFA', 'FIXED')]),
  ]);
  assert.equal(d.open.length, 0);
  assert.equal(d.historical.length, 1);
});

test('recyklovaný kód s jiným titulem je jiný nález', () => {
  const d = dedupeFindings([
    rec('a', '2026-08-01', [f('P0-01', 'Únik hesla', 'OPEN')]),
    rec('b', '2026-08-02', [f('P0-01', 'Rozbitá záloha', 'OPEN')]),
  ]);
  assert.equal(d.current.length, 2);
  assert.notEqual(findingKey(f('P0-01', 'Únik hesla', 'OPEN') as any),
    findingKey(f('P0-01', 'Rozbitá záloha', 'OPEN') as any));
});

test('identický dokument se počítá jednou', () => {
  const d = dedupeFindings([
    rec('a', '2026-08-01', [f('SEC-01', 'Chybí MFA', 'OPEN')], 'same-sha'),
    rec('b', '2026-08-01', [f('SEC-01', 'Chybí MFA', 'OPEN')], 'same-sha'),
  ]);
  assert.equal(d.totalOccurrences, 1);
});

test('regrese jen znovuotevření po opravě, ne nové/trvající zmínky', () => {
  const records = [
    rec('a', '2026-08-01', [f('SEC-01', 'Chybí MFA', 'OPEN'), f('SEC-02', 'Slabý token', 'OPEN')]),
    rec('b', '2026-08-02', [f('SEC-01', 'Chybí MFA', 'FIXED'), f('SEC-03', 'Nový nález', 'OPEN')]),
    rec('c', '2026-08-03', [f('SEC-01', 'Chybí MFA', 'OPEN'), f('SEC-02', 'Slabý token', 'OPEN')]),
  ];
  const regs = RegressionEngine.analyzeAuditTimeline(records);
  assert.equal(regs.length, 1);
  assert.equal(regs[0].changeType, 'REGRESSION');
  assert.equal(regs[0].code, 'SEC-01');
});
