-- Soukromé zprávy mezi přihlášenými uživateli (vzájemné SZ).
CREATE TABLE IF NOT EXISTS "UserPrivateMessage" (
    "id" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserPrivateMessage_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "UserPrivateMessage_recipientId_readAt_createdAt_idx"
    ON "UserPrivateMessage"("recipientId", "readAt", "createdAt");
CREATE INDEX IF NOT EXISTS "UserPrivateMessage_senderId_createdAt_idx"
    ON "UserPrivateMessage"("senderId", "createdAt");
CREATE INDEX IF NOT EXISTS "UserPrivateMessage_recipientId_createdAt_idx"
    ON "UserPrivateMessage"("recipientId", "createdAt");
DO $$ BEGIN
    ALTER TABLE "UserPrivateMessage"
        ADD CONSTRAINT "UserPrivateMessage_senderId_fkey"
        FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
    ALTER TABLE "UserPrivateMessage"
        ADD CONSTRAINT "UserPrivateMessage_recipientId_fkey"
        FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
