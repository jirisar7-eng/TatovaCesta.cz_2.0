import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../db/prisma';
import { sendPortalEmail } from './emailService';

export function outboxBackoffMs(attempts: number): number {
  return Math.min(60 * 60 * 1000, 30_000 * 2 ** Math.max(0, attempts - 1));
}
export async function enqueueEmail(input: { to: string; subject: string; html: string; text: string; idempotencyKey?: string }) {
  const key = input.idempotencyKey || crypto.createHash('sha256').update(`${input.to}\0${input.subject}\0${input.text}`).digest('hex');
  if (!isPrismaAvailable()) return { queued: false, skipped: 'db-unavailable', idempotencyKey: key };
  const row = await (prisma as any).emailOutbox.upsert({
    where: { idempotencyKey: key },
    create: { idempotencyKey: key, recipient: input.to, subject: input.subject, html: input.html, text: input.text },
    update: {},
  });
  return { queued: true, id: row.id, status: row.status, idempotencyKey: key };
}
export async function processEmailOutbox(limit = 20, send = sendPortalEmail) {
  if (!isPrismaAvailable()) return { processed: 0, sent: 0, failed: 0 };
  const now = new Date();
  const rows = await (prisma as any).emailOutbox.findMany({
    where: { status: { in: ['PENDING', 'FAILED'] }, nextAttemptAt: { lte: now } },
    orderBy: { createdAt: 'asc' }, take: limit,
  });
  let sent = 0, failed = 0;
  for (const row of rows) {
    const claim = await (prisma as any).emailOutbox.updateMany({
      where: { id: row.id, status: row.status },
      data: { status: 'PROCESSING', claimedUntil: new Date(Date.now() + 120_000), attempts: { increment: 1 } },
    });
    if (claim.count !== 1) continue;
    const result = await send(row.recipient, row.subject, row.html, row.text);
    if (result.sent) {
      sent++;
      await (prisma as any).emailOutbox.update({ where: { id: row.id }, data: { status: 'SENT', sentAt: new Date(), claimedUntil: null, lastError: null, html: '', text: '' } });
    } else {
      failed++;
      const attempts = row.attempts + 1;
      await (prisma as any).emailOutbox.update({ where: { id: row.id }, data: {
        status: attempts >= 8 ? 'DEAD' : 'FAILED', claimedUntil: null,
        lastError: result.skipped || 'send-failed',
        nextAttemptAt: new Date(Date.now() + outboxBackoffMs(attempts)),
      } });
    }
  }
  return { processed: rows.length, sent, failed };
}
export function startEmailOutboxWorker() {
  const timer = setInterval(() => { processEmailOutbox().catch(() => {}); }, 60_000);
  (timer as any).unref?.();
  return timer;
}
