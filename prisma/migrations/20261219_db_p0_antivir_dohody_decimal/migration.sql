-- P0 audit DB 19. 12. 2026: antivir fail-closed default, verzování dohod,
-- Decimal příprava peněz (additive, Float zůstává pro kompatibilitu).
ALTER TABLE "CaseDocument" ALTER COLUMN "scanStatus" SET DEFAULT 'NOT_SCANNED';
ALTER TABLE "Judgment" ALTER COLUMN "scanStatus" SET DEFAULT 'NOT_SCANNED';

ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "contentHash" TEXT;
ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "acceptedAt" TIMESTAMP(3);
ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "supersedesId" TEXT;
UPDATE "CoParentAgreement" SET "contentHash" = encode(sha256(convert_to("content", 'UTF8')), 'hex') WHERE "contentHash" IS NULL;
-- Historicke ACCEPTED dohody: acceptedAt zustava NULL (skutecny cas prijeti
-- neni znamy, createdAt by byl vymysleny dukaz). Plni se az u novych prijeti.
CREATE INDEX IF NOT EXISTS "CoParentAgreement_supersedesId_idx" ON "CoParentAgreement"("supersedesId");
-- FK na puvodni dohodu (revize nesmi odkazovat do prazdna) a jedinecnost:
-- jedna dohoda muze byt nahrazena nejvyse jednou revizi a v ramci prostoru
-- a nazvu nesmi existovat dve verze se stejnym cislem.
ALTER TABLE "CoParentAgreement" ADD CONSTRAINT "CoParentAgreement_supersedesId_fkey"
  FOREIGN KEY ("supersedesId") REFERENCES "CoParentAgreement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "CoParentAgreement_supersedesId_key" ON "CoParentAgreement"("supersedesId");
CREATE UNIQUE INDEX "CoParentAgreement_spaceId_title_version_key" ON "CoParentAgreement"("spaceId", "title", "version");
ALTER TABLE "CoParentAgreement" ADD CONSTRAINT "CoParentAgreement_version_positive" CHECK ("version" >= 1);

ALTER TABLE "CoParentExpense" ADD COLUMN IF NOT EXISTS "amountDecimal" DECIMAL(14,2);
UPDATE "CoParentExpense" SET "amountDecimal" = ROUND("amount"::numeric, 2) WHERE "amountDecimal" IS NULL;
ALTER TABLE "CareArrangement" ADD COLUMN IF NOT EXISTS "childSupportAmountDecimal" DECIMAL(14,2);
ALTER TABLE "CareArrangement" ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'CZK';
UPDATE "CareArrangement" SET "childSupportAmountDecimal" = ROUND("childSupportAmount"::numeric, 2) WHERE "childSupportAmount" IS NOT NULL AND "childSupportAmountDecimal" IS NULL;
ALTER TABLE "FinancialObligation" ADD COLUMN IF NOT EXISTS "monthlyAmountDecimal" DECIMAL(14,2);
ALTER TABLE "FinancialObligation" ADD COLUMN IF NOT EXISTS "totalArrearsDecimal" DECIMAL(14,2);
ALTER TABLE "FinancialObligation" ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'CZK';
UPDATE "FinancialObligation" SET "monthlyAmountDecimal" = ROUND("monthlyAmount"::numeric, 2) WHERE "monthlyAmount" IS NOT NULL AND "monthlyAmountDecimal" IS NULL;
UPDATE "FinancialObligation" SET "totalArrearsDecimal" = ROUND("totalArrears"::numeric, 2) WHERE "totalArrears" IS NOT NULL AND "totalArrearsDecimal" IS NULL;
