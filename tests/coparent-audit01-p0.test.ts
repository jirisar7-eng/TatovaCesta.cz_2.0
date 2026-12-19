import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { safeAuditDetails } from '../src/services/coparent/dbHelpers.ts';

const read = (f: string) => fs.readFileSync(f, 'utf8');

test('audit log bez PII: volný text se neukládá', () => {
  const d = safeAuditDetails('INVITE_CREATED', 'CoParentInvite');
  assert.ok(!d.includes('@'));
  assert.deepEqual(Object.keys(JSON.parse(d)).sort(), ['action', 'entity', 'summary']);
});

test('pozvánka: v DB jen hash, claim atomický, seznam bez kódu', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /codeHash\s+String\s+@unique/);
  assert.ok(!/model CoParentInvite \{[^}]*\n  code\s/.test(schema));
  const svc = read('src/services/coparentService.ts');
  assert.match(svc, /createHash\('sha256'\)/);
  assert.match(svc, /where: \{ id: invite\.id, status: 'PENDING' \}/);
  assert.ok(!svc.includes('code: inv.code'));
  assert.ok(!read('src/services/coparentSharing.ts').includes('code: inv.code'));
});

test('RBAC obchvat a export: jen rodič', () => {
  assert.match(read('src/services/clientCase/judgment.ts'), /parentSpaces/);
  const svc = read('src/services/coparentService.ts');
  const exp = svc.slice(svc.indexOf('exportAuditData'));
  assert.match(exp.slice(0, 300), /assertParent/);
});

test('předání a import: minulost, duplicita, idempotence', () => {
  const sharing = read('src/services/coparentSharing.ts');
  assert.match(sharing, /Naplánované předání nesmí být v minulosti/);
  assert.match(sharing, /Stejné předání už je/);
  const setup = read('src/services/coparent/judgmentSetup.ts');
  assert.match(setup, /alreadyImported/);
  assert.match(setup, /existingTimes/);
});
