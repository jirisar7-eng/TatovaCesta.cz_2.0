-- P0 audit DB 19. 12. 2026: antivir fail-closed default, verzování dohod,
-- Decimal příprava peněz (additive, Float zůstává pro kompatibilitu).
ALTER TABLE "CaseDocument" ALTER COLUMN "scanStatus" SET DEFAULT 'NOT_SCANNED';
ALTER TABLE "Judgment" ALTER COLUMN "scanStatus" SET DEFAULT 'NOT_SCANNED';

ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "version" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "contentHash" TEXT;
ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "acceptedAt" TIMESTAMP(3);
ALTER TABLE "CoParentAgreement" ADD COLUMN IF NOT EXISTS "supersedesId" TEXT;
UPDATE "CoParentAgreement" SET "contentHash" = encode(sha256(convert_to("content", 'UTF8')), 'hex') WHERE "contentHash" IS NULL;
UPDATE "CoParentAgreement" SET "acceptedAt" = "createdAt" WHERE "status" = 'ACCEPTED' AND "acceptedAt" IS NULL;
CREATE INDEX IF NOT EXISTS "CoParentAgreement_supersedesId_idx" ON "CoParentAgreement"("supersedesId");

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
