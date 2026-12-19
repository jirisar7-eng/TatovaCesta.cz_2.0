-- Kód pozvánky už se neukládá čitelně: jen SHA-256 hash.
-- Čekající pozvánky se zneplatní, nový kód vydá tlačítko Znovu poslat.
ALTER TABLE "CoParentInvite" ADD COLUMN "codeHash" TEXT;
UPDATE "CoParentInvite" SET "codeHash" = encode(sha256(convert_to("code", 'UTF8')), 'hex');
UPDATE "CoParentInvite" SET "status" = 'REVOKED' WHERE "status" = 'PENDING';
ALTER TABLE "CoParentInvite" ALTER COLUMN "codeHash" SET NOT NULL;
CREATE UNIQUE INDEX "CoParentInvite_codeHash_key" ON "CoParentInvite"("codeHash");
DROP INDEX IF EXISTS "CoParentInvite_code_idx";
ALTER TABLE "CoParentInvite" DROP COLUMN "code";
CREATE INDEX "CoParentInvite_codeHash_idx" ON "CoParentInvite"("codeHash");
