import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import crypto from 'crypto';
import {
  decryptSecret, encryptSecret, isVaultOwner, parseVaultKey, validateVaultDeposit,
} from '../src/services/secretVaultCrypto';
import { AGENT_SCOPES, AGENT_SCOPE_ROLES, agentCan } from '../src/services/agentTokenService';
import { isValidRole } from '../src/services/agentApiValidation';
import { AuthService } from '../src/services/authService';
import { RBAC_ROLES } from '../src/config/rbac';

const KEY = crypto.randomBytes(32);

test('šifrování AES-256-GCM: roundtrip, žádný plaintext, tamper selže', () => {
  const enc = encryptSecret('tmpr_tajny-token', 'owner-1', 'entry-1', KEY);
  assert.equal(decryptSecret(enc, 'owner-1', 'entry-1', KEY), 'tmpr_tajny-token');
  assert.ok(!JSON.stringify(enc).includes('tmpr_tajny-token'));
  // Jiný vlastník/záznam (AAD) i pozměněný šifrotext dešifrování rozbijí.
  assert.throws(() => decryptSecret(enc, 'owner-2', 'entry-1', KEY));
  assert.throws(() => decryptSecret(enc, 'owner-1', 'entry-2', KEY));
  const tampered = { ...enc, ciphertext: Buffer.from('x'.repeat(20)).toString('base64') };
  assert.throws(() => decryptSecret(tampered, 'owner-1', 'entry-1', KEY));
  assert.throws(() => decryptSecret(enc, 'owner-1', 'entry-1', crypto.randomBytes(32)));
});

test('klíč jen 32 bajtů base64/hex, jinak fail-closed', () => {
  assert.equal(parseVaultKey(undefined), null);
  assert.equal(parseVaultKey('kratky'), null);
  assert.equal(parseVaultKey(KEY.toString('base64'))?.length, 32);
  assert.equal(parseVaultKey(KEY.toString('hex'))?.length, 32);
});

test('trezor čte jen majitel: role + e-mail + aktivní účet současně', () => {
  assert.equal(isVaultOwner({ role: 'SUPER_ADMIN_OWNER', email: 'sarji@seznam.cz', status: 'ACTIVE' }), true);
  assert.equal(isVaultOwner({ role: 'SUPER_ADMIN', email: 'sarji@seznam.cz', status: 'ACTIVE' }), false);
  assert.equal(isVaultOwner({ role: 'SUPER_ADMIN_OWNER', email: 'sofie@tatovacesta.cz', status: 'ACTIVE' }), false);
  assert.equal(isVaultOwner({ role: 'SUPER_ADMIN_OWNER', email: 'sarji@seznam.cz', status: 'SUSPENDED' }), false);
  assert.equal(isVaultOwner(null), false);
});

test('role majitele je nad SUPER_ADMIN a nelze ji udělit přes API', () => {
  assert.ok((RBAC_ROLES as readonly string[]).includes('SUPER_ADMIN_OWNER'));
  assert.equal(AuthService.hasPermission('SUPER_ADMIN_OWNER' as any, 'SUPER_ADMIN'), true);
  assert.equal(AuthService.hasPermission('SUPER_ADMIN', 'SUPER_ADMIN_OWNER' as any), false);
  assert.equal(isValidRole('SUPER_ADMIN_OWNER'), false);
  assert.equal(isValidRole('SUPER_ADMIN'), true);
  const auth = readFileSync('src/services/authService.ts', 'utf8');
  assert.match(auth, /Roli majitele nelze udělit přes API/);
});

test('agentní token smí do trezoru jen zapisovat, a to jen SUPER_ADMIN+', () => {
  assert.ok((AGENT_SCOPES as readonly string[]).includes('vault:write'));
  assert.deepEqual([...AGENT_SCOPE_ROLES['vault:write']], ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER']);
  assert.equal(agentCan({ token: { scopes: ['vault:write'] }, user: { role: 'SUPER_ADMIN' } }, 'vault:write'), true);
  assert.equal(agentCan({ token: { scopes: ['vault:write'] }, user: { role: 'ADMIN' } }, 'vault:write'), false);
  assert.equal(agentCan({ token: { scopes: ['chat:read'] }, user: { role: 'SUPER_ADMIN' } }, 'vault:write'), false);
  // Žádný scope na čtení trezoru neexistuje.
  assert.ok(!(AGENT_SCOPES as readonly string[]).some((s) => s.startsWith('vault:') && s !== 'vault:write'));
});

test('validace vkladu a zapojení rout/auditu bez hodnoty v logu', () => {
  assert.deepEqual(validateVaultDeposit({ label: ' Token ', value: 'x', category: 'token' }),
    { label: 'Token', category: 'token', value: 'x' });
  assert.equal(validateVaultDeposit({ label: '', value: 'x' }), null);
  assert.equal(validateVaultDeposit({ label: 'a', value: '' }), null);
  assert.equal(validateVaultDeposit({ label: 'a', value: 'x'.repeat(8193) }), null);

  const routes = readFileSync('src/routes/secretVaultRoutes.ts', 'utf8');
  assert.match(routes, /requireVaultOwner/);
  assert.match(routes, /Cache-Control', 'no-store'/);
  assert.match(routes, /\/agent\/vault\/deposit/);
  const service = readFileSync('src/services/secretVaultService.ts', 'utf8');
  assert.match(service, /SECRET_VAULT_/);
  assert.ok(!/auditVault\([^)]*input\.value/.test(service));
  assert.ok(!/auditVault\([^)]*\bvalue\b/.test(service));
  const server = readFileSync('server.ts', 'utf8');
  assert.match(server, /app\.use\('\/api', secretVaultRoutes\)/);
  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  assert.match(schema, /SUPER_ADMIN_OWNER/);
  assert.match(schema, /model SecretVaultEntry/);
});

test('seed majitele nikdy nesníží a migrace ho znovu povýší', () => {
  const seed = readFileSync('src/services/seedAdmin.ts', 'utf8');
  // Příčina 19. 12. 2026: seed při restartu přepisoval OWNER na SUPER_ADMIN.
  assert.match(seed, /desiredRole = isOwnerAccount \? OWNER_ROLE : 'SUPER_ADMIN'/);
  assert.match(seed, /existingSuperAdmin\.role !== desiredRole && existingSuperAdmin\.role !== OWNER_ROLE/);
  assert.ok(!/if \(existingSuperAdmin\.role !== 'SUPER_ADMIN'\)/.test(seed));
  assert.match(seed, /key: 'SUPER_ADMIN_OWNER'/);
  const migration = readFileSync(
    'prisma/migrations/20261219_secret_vault_repromote_owner/migration.sql', 'utf8');
  assert.match(migration, /SET "role" = 'SUPER_ADMIN_OWNER'/);
  assert.match(migration, /lower\("email"\) = 'sarji@seznam\.cz'/);
  assert.match(migration, /INSERT INTO "UserRole"/);
  const auth = readFileSync('src/services/authService.ts', 'utf8');
  assert.match(auth, /Roli majitele nelze změnit přes API/);
  assert.match(auth, /Účet majitele nelze smazat přes API/);
});
