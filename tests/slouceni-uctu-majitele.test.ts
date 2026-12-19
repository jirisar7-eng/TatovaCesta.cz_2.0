import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ownerGoogleEmail } from '../src/services/secretVaultCrypto.ts';

// Bez env žádný Google e-mail majitele (nic se nehádá).
delete process.env.OWNER_GOOGLE_EMAIL;
assert.equal(ownerGoogleEmail(), '');
process.env.OWNER_GOOGLE_EMAIL = '  Majitel@Gmail.com ';
assert.equal(ownerGoogleEmail(), 'majitel@gmail.com');
delete process.env.OWNER_GOOGLE_EMAIL;

// Migrace slučuje druhý účet do majitele včetně identity, 2FA a dat.
const sql = readFileSync('prisma/migrations/20261219_slouceni_uctu_majitele/migration.sql', 'utf8');
assert.match(sql, /sarji@seznam\.cz/);
assert.match(sql, /mallfuriionn@gmail\.com/);
assert.match(sql, /"googleId" = COALESCE\("googleId", src\."googleId"\)/);
assert.match(sql, /"totpEnabled" = "totpEnabled" OR src\."totpEnabled"/);
assert.match(sql, /pg_constraint/);
assert.match(sql, /DELETE FROM "User" WHERE "id" = source_id/);
assert.match(sql, /SUPER_ADMIN_OWNER/);

// Google přihlášení majitele nikdy nezaloží druhý účet, seed také ne.
const auth = readFileSync('src/routes/authRoutes.ts', 'utf8');
assert.match(auth, /isOwnerGoogle/);
assert.match(auth, /ownerAccountEmail\(\)/);
const seed = readFileSync('src/services/seedAdmin.ts', 'utf8');
assert.match(seed, /ownerGoogleEmail\(\)/);
console.log('slouceni-uctu-majitele PASS');
