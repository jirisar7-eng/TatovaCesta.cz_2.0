-- Soukromé zprávy portálu: odpověď Sofie přihlášenému tazateli je pohled
-- na záznam fronty, obsah se neduplikuje a retence 7 dní platí dál.
ALTER TABLE "SofieChatQuestion" ADD COLUMN IF NOT EXISTS "messageReadAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "SofieChatQuestion_userId_status_answeredAt_idx"
  ON "SofieChatQuestion"("userId", "status", "answeredAt");
