-- Push na skutečné události: tazatel u dotazu pro Sofii (jen přihlášený,
-- anonymní dotaz zůstává bez účtu) a značka odeslané připomínky termínu/lhůty.
ALTER TABLE "SofieChatQuestion" ADD COLUMN IF NOT EXISTS "userId" TEXT;
ALTER TABLE "CaseDeadline" ADD COLUMN IF NOT EXISTS "pushRemindedAt" TIMESTAMP(3);
ALTER TABLE "CaseEvent" ADD COLUMN IF NOT EXISTS "pushRemindedAt" TIMESTAMP(3);
