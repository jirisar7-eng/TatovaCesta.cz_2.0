-- Trezor jako zdroj konfigurace backendu: alias tajemství (např.
-- MAPY_API_KEY), poslední použití backendem a poslední ověření.
-- Hodnoty zůstávají šifrované, sloupce nesou jen metadata.
ALTER TABLE "SecretVaultEntry" ADD COLUMN IF NOT EXISTS "alias" TEXT;
ALTER TABLE "SecretVaultEntry" ADD COLUMN IF NOT EXISTS "lastUsedAt" TIMESTAMP(3);
ALTER TABLE "SecretVaultEntry" ADD COLUMN IF NOT EXISTS "lastVerifiedAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "SecretVaultEntry_ownerId_alias_idx" ON "SecretVaultEntry"("ownerId", "alias");
