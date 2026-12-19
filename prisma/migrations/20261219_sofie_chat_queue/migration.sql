CREATE TABLE "SofieChatQuestion" (
    "id" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "route" TEXT NOT NULL DEFAULT '/',
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "pollTokenHash" TEXT NOT NULL,
    "claimedBy" TEXT,
    "claimedUntil" TIMESTAMP(3),
    "answer" TEXT,
    "answeredAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SofieChatQuestion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SofieChatQuestion_status_createdAt_idx" ON "SofieChatQuestion"("status", "createdAt");
