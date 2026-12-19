-- Fencing token claimu outboxu (auditor 20. 12. 2026): dokonceni
-- smi zapsat jen vlastnik claimu, zastaraly worker po recovery a
-- prevzeti jinym workerem stav neprepise.
ALTER TABLE "EmailOutbox" ADD COLUMN IF NOT EXISTS "claimToken" TEXT;
