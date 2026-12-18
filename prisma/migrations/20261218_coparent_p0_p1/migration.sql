-- CoParent P0/P1 (18. 12. 2026)
-- 1) Role na pozvánce (určuje zvoucí, ne přijímající).
-- 2) Skutečné tabulky pro deník předávání (IncidentRecord) a osobní spis
--    (CaseFile) — endpointy /api/incidents a /api/case-files dřív vracely
--    falešné 201 bez uložení, protože modely neexistovaly.

ALTER TABLE "CoParentInvite" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'PARENT';
CREATE INDEX "CoParentInvite_invitedBy_createdAt_idx" ON "CoParentInvite"("invitedBy", "createdAt");

CREATE TABLE "IncidentRecord" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "category" TEXT NOT NULL DEFAULT 'handover',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IncidentRecord_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "IncidentRecord_userId_category_date_idx" ON "IncidentRecord"("userId", "category", "date");
ALTER TABLE "IncidentRecord" ADD CONSTRAINT "IncidentRecord_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CaseFile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'agreement',
    "content" TEXT NOT NULL DEFAULT '',
    "fileUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CaseFile_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CaseFile_userId_category_createdAt_idx" ON "CaseFile"("userId", "category", "createdAt");
ALTER TABLE "CaseFile" ADD CONSTRAINT "CaseFile_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
