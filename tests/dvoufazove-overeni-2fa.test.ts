import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import speakeasy from 'speakeasy';
import { TotpService } from '../src/services/totpService';
import { roleRequiresMfa, isMfaSetupRoute } from '../src/services/mfaPolicy';
import { AuthService } from '../src/services/authService';
import { hash } from '@node-rs/argon2';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-pro-2fa-testy-0123456789';

test('TOTP: kód platí pro svůj krok, tolerance ±1, špatný kód neprojde', () => {
  const { base32 } = TotpService.generateSecret('uzivatel@example.cz');
  const now = Date.now();
  const code = speakeasy.totp({ secret: base32, encoding: 'base32', time: Math.floor(now / 1000) });
  assert.equal(TotpService.verifyTokenStep(base32, code, now), Math.floor(now / 30000));
  assert.equal(TotpService.verifyTokenStep(base32, ` ${code.slice(0, 3)} ${code.slice(3)} `, now), Math.floor(now / 30000));
  assert.equal(TotpService.verifyTokenStep(base32, '000000', now) === Math.floor(now / 30000), code === '000000');
  assert.equal(TotpService.verifyTokenStep(base32, 'abcdef', now), null);
  assert.equal(TotpService.verifyTokenStep(base32, 123456 as any, now), null);
  assert.equal(TotpService.verifyTokenStep(null, code, now), null);
});

test('secret se ukládá šifrovaný, legacy plaintext dál funguje, tamper selže', () => {
  const { base32, otpauthUrl } = TotpService.generateSecret('majitel@example.cz');
  assert.match(otpauthUrl || '', /T%C3%A1ta%20m%C3%A1%20pr%C3%A1vo|Táta má právo/);
  const encrypted = TotpService.encryptSecret(base32);
  assert.ok(TotpService.isEncryptedSecret(encrypted));
  assert.ok(!encrypted.includes(base32));
  assert.equal(TotpService.decryptSecret(encrypted), base32);
  assert.equal(TotpService.decryptSecret(base32), base32);
  assert.equal(TotpService.decryptSecret(encrypted.slice(0, -4) + 'AAAA'), null);
  const code = speakeasy.totp({ secret: base32, encoding: 'base32' });
  assert.equal(TotpService.verifyToken(encrypted, code), true);
});

test('záložní kódy: 10 silných, hash bez plaintextu, starý formát dál platí', () => {
  const codes = TotpService.generateBackupCodes(10);
  assert.equal(codes.length, 10);
  assert.equal(new Set(codes).size, 10);
  for (const code of codes) assert.match(code, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const hashes = codes.map((c) => TotpService.hashBackupCode(c));
  assert.ok(!hashes.join('').includes(codes[0].replace(/-/g, '')));
  assert.equal(TotpService.findBackupCodeIndex(hashes, codes[3].toLowerCase()), 3);
  assert.equal(TotpService.findBackupCodeIndex(hashes, codes[3].replace(/-/g, '')), 3);
  assert.equal(TotpService.findBackupCodeIndex(hashes, 'XXXX-XXXX-XXXX'), -1);
  // Legacy 8znakový kód z původního generátoru.
  const legacy = [TotpService.hashBackupCode('AB12CD34')];
  assert.equal(TotpService.findBackupCodeIndex(legacy, 'ab12cd34'), 0);
});

test('účet bez hesla heslem neprojde, správné heslo ano', async () => {
  assert.equal(await AuthService.verifyPassword({ passwordHash: null }, 'libovolne'), false);
  assert.equal(await AuthService.verifyPassword({}, 'libovolne'), false);
  const passwordHash = await hash('spravne-heslo-123');
  assert.equal(await AuthService.verifyPassword({ passwordHash }, 'spravne-heslo-123'), true);
  assert.equal(await AuthService.verifyPassword({ passwordHash }, 'spatne'), false);
  assert.equal(await AuthService.verifyPassword({ passwordHash }, ''), false);
});

test('MFA token: typ, jti a hash pro jednorázové spotřebování', () => {
  const a = AuthService.generateMfaToken('user-1');
  const b = AuthService.generateMfaToken('user-1');
  assert.notEqual(a, b);
  assert.equal(AuthService.verifyMfaToken(a)?.userId, 'user-1');
  assert.ok(AuthService.verifyMfaToken(a)?.jti);
  assert.notEqual(AuthService.mfaTokenHash(a), AuthService.mfaTokenHash(b));
  assert.equal(AuthService.verifyMfaToken('nesmysl'), null);
  // Běžný session token jako MFA token neprojde a naopak.
  const session = AuthService.generateToken({ id: 'user-1', role: 'USER' }, true);
  assert.equal(AuthService.verifyMfaToken(session), null);
});

test('povinné 2FA pro majitele a správce, allowlist jen pro nastavení', () => {
  for (const role of ['SUPER_ADMIN_OWNER', 'SUPER_ADMIN', 'SYSTEM_ADMIN', 'ADMIN', 'MODERATOR', 'CONTENT_MANAGER', 'LEGAL_EDITOR']) {
    assert.equal(roleRequiresMfa(role), true, role);
  }
  assert.equal(roleRequiresMfa('USER'), false);
  assert.equal(roleRequiresMfa('VOLUNTEER'), false);
  assert.equal(isMfaSetupRoute('POST', '/api/auth/2fa/generate'), true);
  assert.equal(isMfaSetupRoute('POST', '/api/auth/2fa/enable'), true);
  assert.equal(isMfaSetupRoute('GET', '/api/auth/me'), true);
  // Dřívější regex pouštěl cokoli s /profile nebo /2fa/ v cestě.
  assert.equal(isMfaSetupRoute('PUT', '/api/profile'), false);
  assert.equal(isMfaSetupRoute('POST', '/api/admin/2fa/reset'), false);
  assert.equal(isMfaSetupRoute('GET', '/api/admin/users'), false);
});

test('zapojení: OAuth neobchází místní 2FA, endpointy a UI jsou kompletní', () => {
  const authRoutes = readFileSync('src/routes/authRoutes.ts', 'utf8');
  assert.ok(!authRoutes.includes('OAuth provider already did MFA'));
  assert.equal((authRoutes.match(/issueMfaToken\(user\.id\)/g) || []).length, 2);
  assert.ok(!authRoutes.includes('generateToken(user, true)'));

  const routes = readFileSync('src/routes/authSecurity/twoFactorRoutes.ts', 'utf8');
  for (const path of ['/status', '/generate', '/cancel', '/enable', '/verify', '/backup-codes/regenerate', '/disable']) {
    assert.ok(routes.includes(`/api/auth/2fa${path}`) || routes.includes(`/api/auth/mfa${path}`), path);
  }
  assert.match(routes, /totpTempBackupCodes/);
  assert.match(routes, /totpLastUsedStep/);
  assert.match(routes, /consumeMfaToken/);
  assert.match(routes, /roleRequiresMfa\(user\.role\)/);
  assert.ok(!routes.includes('console.log'));

  const profileRoutes = readFileSync('src/routes/authSecurity/profileRoutes.ts', 'utf8');
  assert.ok(!profileRoutes.includes('/api/auth/2fa/generate'), 'generate jen na jednom místě');

  const tab = readFileSync('src/components/private/profile/TwoFactorTab.tsx', 'utf8');
  assert.match(tab, /Heslo k účtu/);
  assert.match(tab, /Aktuální kód z aplikace/);
  assert.match(tab, /backup-codes\/regenerate/);
  assert.match(tab, /min-h-11/);
  assert.ok(!tab.includes('totpBackupCodes: backupCodes'), 'záložní kódy nepatří do stavu uživatele');

  const login = readFileSync('src/components/public/LoginPage.tsx', 'utf8');
  assert.match(login, /autoComplete="one-time-code"/);
  assert.match(login, /SUPER_ADMIN_OWNER/);

  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  for (const field of ['totpTempBackupCodes', 'totpTempExpiresAt', 'totpEnabledAt', 'totpLastUsedStep', 'mfaPendingTokenHash']) {
    assert.ok(schema.includes(field), field);
  }
  const migration = readFileSync('prisma/migrations/20261219_2fa_mfa_oprava/migration.sql', 'utf8');
  assert.match(migration, /ADD COLUMN IF NOT EXISTS "totpLastUsedStep"/);
});
