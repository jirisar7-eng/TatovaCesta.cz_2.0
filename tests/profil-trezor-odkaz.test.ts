import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canSeeVaultLink, VAULT_PROFILE_LINK } from '../src/components/private/profile/profileModel';

assert.equal(VAULT_PROFILE_LINK, '/administrace/trezor');
assert.equal(canSeeVaultLink({ role: 'SUPER_ADMIN_OWNER' } as any), true, 'majitel odkaz vidí');
for (const role of ['SUPER_ADMIN', 'ADMIN', 'SYSTEM_ADMIN', 'USER', 'VOLUNTEER']) {
  assert.equal(canSeeVaultLink({ role } as any), false, `${role} odkaz na trezor vidět nesmí`);
}

const header = readFileSync('src/components/private/profile/ProfileHeader.tsx', 'utf8');
assert.match(header, /canSeeVaultLink\(user\)/, 'viditelnost odkazu řídí role majitele');
assert.match(header, /href=\{VAULT_PROFILE_LINK\}/, 'odkaz míří na trezor v administraci');
assert.match(header, /Trezor tajemství/);
assert.match(header, /min-h-11/, 'dotykový cíl odkazu je alespoň 44 px');
console.log('profil-trezor-odkaz PASS');
