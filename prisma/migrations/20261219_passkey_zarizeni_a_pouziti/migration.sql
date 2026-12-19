-- Passkey per zařízení (telefon i tablet): typ zařízení, synchronizace
-- (Google Password Manager apod.) a poslední použití pro přehled
-- v profilu a audit otevření trezoru.
ALTER TABLE "Passkey" ADD COLUMN IF NOT EXISTS "deviceType" TEXT;
ALTER TABLE "Passkey" ADD COLUMN IF NOT EXISTS "backedUp" BOOLEAN;
ALTER TABLE "Passkey" ADD COLUMN IF NOT EXISTS "lastUsedAt" TIMESTAMP(3);
