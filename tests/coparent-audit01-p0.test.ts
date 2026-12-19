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
  assert.match(svc, /where: \{ id: invite\.id, status: 'PENDING', expiresAt: \{ gt: new Date\(\) \} \}/);
  assert.match(svc, /randomBytes\(10\)/); // 80 bitů entropie kódu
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

test('schéma: každý @@index/@@unique odkazuje na existující pole modelu', () => {
  const schema = read('prisma/schema.prisma');
  const models = schema.split(/^model /m).slice(1);
  assert.ok(models.length > 50);
  for (const block of models) {
    const name = block.split(/\s/)[0];
    const body = block.slice(0, block.indexOf('\n}'));
    const fields = new Set([...body.matchAll(/^  (\w+)\s/gm)].map((m) => m[1]));
    for (const idx of body.matchAll(/@@(?:index|unique)\(\[([^\]]+)\]\)/g)) {
      for (const raw of idx[1].split(',')) {
        const field = raw.trim().split(/[\s(]/)[0];
        assert.ok(fields.has(field), `${name}: index na neexistující pole ${field}`);
      }
    }
  }
  const invite = models.find((b) => b.startsWith('CoParentInvite ')) || '';
  assert.ok(!invite.includes('@@index([code])'), 'zbytkový index na smazané pole code');
});

test('předání: dedupeKey unikátní v DB, export maskuje historické PII', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /dedupeKey\s+String\?\s+@unique/);
  const sharing = read('src/services/coparentSharing.ts');
  assert.match(sharing, /dedupeKey/);
  assert.match(sharing, /P2002/);
  const svc = read('src/services/coparentService.ts');
  assert.match(svc, /•••@•••/);
});
