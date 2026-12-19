import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VaultStepUpStore, VAULT_STEP_UP_TTL_MS } from '../src/services/vaultStepUpService';

test('Step-up: platnost 5 minut, vazba na účet, zamčení a expirace', () => {
  const store = new VaultStepUpStore();
  const now = 1_000_000;
  const { token, session } = store.create(
    { userId: 'owner-1', method: 'passkey', deviceName: 'Tablet' }, now);
  assert.equal(session.expiresAt - now, VAULT_STEP_UP_TTL_MS);
  assert.equal(store.verify(token, 'owner-1', now + 60_000)?.deviceName, 'Tablet');
  assert.equal(store.verify(token, 'jiny-ucet', now + 60_000), null);
  const second = store.create({ userId: 'owner-1', method: 'totp-emergency', deviceName: 'nouzové' }, now);
  assert.equal(store.verify(second.token, 'owner-1', now + VAULT_STEP_UP_TTL_MS + 1), null);
  const third = store.create({ userId: 'owner-1', method: 'passkey', deviceName: 'Telefon' }, now);
  store.revoke(third.token);
  assert.equal(store.verify(third.token, 'owner-1', now), null);
  assert.equal(store.verify(undefined, 'owner-1', now), null);
});

test('Trezor trasy: step-up brána na všem, nouzová cesta, audit, rate limit', () => {
  const routes = fs.readFileSync('src/routes/secretVaultRoutes.ts', 'utf8');
  for (const pattern of [
    /requireVaultStepUp/, /VAULT_STEP_UP_REQUIRED/, /step-up\/options/,
    /step-up\/verify/, /step-up\/totp/, /step-up\/lock/, /NO_PASSKEY/,
    /STEP_UP_OK/, /STEP_UP_FAILED/, /stepUpLimiter/,
    /userVerified/, /verifyPassword/, /verifyTokenStep/,
  ]) assert.match(routes, pattern);
  // Každý majitelský endpoint mimo step-up musí mít bránu.
  const gated = routes.match(/requireVaultOwner, requireVaultStepUp/g) || [];
  assert.ok(gated.length >= 7, `brána jen na ${gated.length} endpointech`);
  // Agentní vklad zůstává jen zápis bez čtení.
  assert.match(routes, /agent\/vault\/deposit/);
  assert.doesNotMatch(routes, /agent\/vault\/(list|reveal|catalog|step-up)/);
});

test('Passkey per zařízení: registrace po 2FA, typ zařízení, seznam', () => {
  const passkeyRoutes = fs.readFileSync('src/routes/authSecurity/passkeyRoutes.ts', 'utf8');
  assert.match(passkeyRoutes, /SUPER_ADMIN_OWNER.*tokenMfaVerified/s);
  assert.match(passkeyRoutes, /credentialDeviceType/);
  assert.match(passkeyRoutes, /credentialBackedUp/);
  assert.match(passkeyRoutes, /lastUsedAt/);
  const service = fs.readFileSync('src/services/passkeyService.ts', 'utf8');
  assert.match(service, /userVerification: 'required'/);
  assert.match(service, /requireUserVerification: true/);
  const tab = fs.readFileSync('src/components/private/profile/PasskeysTab.tsx', 'utf8');
  assert.match(tab, /telefon i tablet/);
  assert.match(tab, /Google Password Manager/);
  assert.doesNotMatch(tab, /text-xs|text-\[1[01]px\]/);
});

test('UI zámku, manuál, changelog a migrace', () => {
  const lock = fs.readFileSync('src/components/admin/VaultLockScreen.tsx', 'utf8');
  assert.match(lock, /Odemknout otiskem prstu/);
  assert.match(lock, /startAuthentication/);
  assert.match(lock, /Nouzové ověření heslem a kódem 2FA/);
  assert.match(lock, /min-h-11/);
  const manager = fs.readFileSync('src/components/admin/SecretVaultManager.tsx', 'utf8');
  assert.match(manager, /VaultLockScreen/);
  assert.match(manager, /Zamknout hned/);
  assert.match(fs.readFileSync('src/config/userManual.ts', 'utf8'), /trezor tajemství: otevření trezoru vyžaduje/);
  assert.match(fs.readFileSync('src/config/changelog.ts', 'utf8'), /Trezor tajemství vyžaduje otisk prstu/);
  assert.match(fs.readFileSync('docs/trezor-tajemstvi-majitele.md', 'utf8'), /Registrace na tabletu/);
  assert.match(
    fs.readFileSync('prisma/migrations/20261219_passkey_zarizeni_a_pouziti/migration.sql', 'utf8'),
    /lastUsedAt/);
});
