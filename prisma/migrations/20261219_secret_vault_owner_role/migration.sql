-- Nová role majitele nad SUPER_ADMIN a zabezpečená složka tajemství.
-- ALTER TYPE ... ADD VALUE nesmí běžet ve stejné transakci s použitím
-- nové hodnoty, proto povýšení účtu majitele řeší následující migrace.
ALTER TYPE "UserRoleType" ADD VALUE IF NOT EXISTS 'SUPER_ADMIN_OWNER';

CREATE TABLE "SecretVaultEntry" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'ostatni',
    "ciphertext" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "authTag" TEXT NOT NULL,
    "keyVersion" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT,
    "createdBy" TEXT NOT NULL DEFAULT 'owner',
    "revealedAt" TIMESTAMP(3),
    "revealCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    CONSTRAINT "SecretVaultEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SecretVaultEntry_ownerId_deletedAt_createdAt_idx" ON "SecretVaultEntry"("ownerId", "deletedAt", "createdAt");
ALTER TABLE "SecretVaultEntry" ADD CONSTRAINT "SecretVaultEntry_ownerId_fkey"
    FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
