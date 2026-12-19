-- Oprava 2FA/MFA (19. 12. 2026): dočasné záložní kódy oddělené od aktivních,
-- expirace nastavení, ochrana proti replay TOTP kódu a jednorázový MFA token.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "totpTempBackupCodes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "totpTempExpiresAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "totpEnabledAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "totpLastUsedStep" INTEGER;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaPendingTokenHash" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mfaPendingExpiresAt" TIMESTAMP(3);
