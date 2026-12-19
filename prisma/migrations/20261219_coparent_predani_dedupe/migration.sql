-- Idempotence ručního předání proti souběhu: unikátní dedupeKey.
-- Existující záznamy zůstávají s NULL (PostgreSQL NULL v unique indexu
-- neblokuje), nové ruční předání klíč vždy nastaví.
ALTER TABLE "CoParentHandover" ADD COLUMN "dedupeKey" TEXT;
CREATE UNIQUE INDEX "CoParentHandover_dedupeKey_key" ON "CoParentHandover"("dedupeKey");
