import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../db/prisma';
import { sendPortalEmail } from './emailService';

// Transactional outbox (audit nocni smeny): recovery proslych claimu,
// vyjimka send se pocita jako selhani, DEAD scrubuje payload (obsahuje
// reset odkazy), monitoring a rucni retry pro FAILED. DEAD po scrubu
// znovu poslat nejde zamerne - admin musi vyvolat novy tok (napr. novy
// reset), jinak by citlivy odkaz musel zustat v DB.
export const OUTBOX_MAX_ATTEMPTS = 8;
export function outboxBackoffMs(attempts: number): number {
  return Math.min(60 * 60 * 1000, 30_000 * 2 ** Math.max(0, attempts - 1));
}
export async function enqueueEmail(input: { to: string; subject: string; html: string; text: string; idempotencyKey?: string }, client: any = prisma) {
  const key = input.idempotencyKey || crypto.createHash('sha256').update(`${input.to}\0${input.subject}\0${input.text}`).digest('hex');
  if (!isPrismaAvailable()) {
    // V transakci (explicitni client) nesmi enqueue tise preskocit -
    // jinak by se token commitnul bez e-mailu. Rollback cele transakce.
    if (client !== prisma) throw new Error('DATABASE_UNAVAILABLE');
    return { queued: false, skipped: 'db-unavailable', idempotencyKey: key };
  }
  const row = await client.emailOutbox.upsert({
    where: { idempotencyKey: key },
    create: { idempotencyKey: key, recipient: input.to, subject: input.subject, html: input.html, text: input.text },
    update: {},
  });
  return { queued: true, id: row.id, status: row.status, idempotencyKey: key };
}
// Worker, ktery spadl uprostred odesilani, nechal radek v PROCESSING.
// Prosly claim se vraci do FAILED (nebo DEAD + scrub po vycerpani pokusu),
// aby zprava nezustala navzdy zasekla.
export async function recoverExpiredOutboxClaims(now = new Date()) {
  if (!isPrismaAvailable()) return { recovered: 0, dead: 0 };
  const dead = await (prisma as any).emailOutbox.updateMany({
    where: { status: 'PROCESSING', claimedUntil: { lt: now }, attempts: { gte: OUTBOX_MAX_ATTEMPTS } },
    data: { status: 'DEAD', claimedUntil: null, claimToken: null, lastError: 'claim-expired', html: '', text: '' },
  });
  const recovered = await (prisma as any).emailOutbox.updateMany({
    where: { status: 'PROCESSING', claimedUntil: { lt: now } },
    data: { status: 'FAILED', claimedUntil: null, claimToken: null, lastError: 'claim-expired-recovered', nextAttemptAt: now },
  });
  return { recovered: recovered.count, dead: dead.count };
}
export async function processEmailOutbox(limit = 20, send = sendPortalEmail) {
  if (!isPrismaAvailable()) return { processed: 0, sent: 0, failed: 0, dead: 0, recovered: 0 };
  const { recovered, dead: recoveredDead } = await recoverExpiredOutboxClaims();
  const now = new Date();
  const rows = await (prisma as any).emailOutbox.findMany({
    where: { status: { in: ['PENDING', 'FAILED'] }, nextAttemptAt: { lte: now } },
    orderBy: { createdAt: 'asc' }, take: limit,
  });
  let sent = 0, failed = 0, dead = recoveredDead;
  for (const row of rows) {
    // Fencing token claimu: dokonceni smi zapsat jen vlastnik claimu.
    // Kdyz claim mezitim vyprsi, recovery ho vrati a jiny worker si
    // zpravu vezme s novym tokenem, pomaly puvodni worker uz nesmi
    // prepsat jeho stav (SENT/FAILED/scrub) svym zastaralym vysledkem.
    const claimToken = crypto.randomUUID();
    const claim = await (prisma as any).emailOutbox.updateMany({
      where: { id: row.id, status: row.status, nextAttemptAt: { lte: new Date() } },
      data: { status: 'PROCESSING', claimedUntil: new Date(Date.now() + 120_000), claimToken, attempts: { increment: 1 } },
    });
    if (claim.count !== 1) continue;
    let result: { sent: boolean; skipped?: string };
    try {
      result = await send(row.recipient, row.subject, row.html, row.text);
    } catch {
      // Vyjimka odesilace nesmi shodit worker ani nechat claim viset.
      result = { sent: false, skipped: 'send-exception' };
    }
    if (result.sent) {
      const done = await (prisma as any).emailOutbox.updateMany({
        where: { id: row.id, status: 'PROCESSING', claimToken },
        data: { status: 'SENT', sentAt: new Date(), claimedUntil: null, claimToken: null, lastError: null, html: '', text: '' },
      });
      if (done.count === 1) sent++;
    } else {
      const attempts = row.attempts + 1;
      const isDead = attempts >= OUTBOX_MAX_ATTEMPTS;
      const done = await (prisma as any).emailOutbox.updateMany({
        where: { id: row.id, status: 'PROCESSING', claimToken },
        data: {
          status: isDead ? 'DEAD' : 'FAILED', claimedUntil: null, claimToken: null,
          lastError: result.skipped || 'send-failed',
          nextAttemptAt: new Date(Date.now() + outboxBackoffMs(attempts)),
          ...(isDead ? { html: '', text: '' } : {}),
        },
      });
      if (done.count === 1) { failed++; if (isDead) dead++; }
    }
  }
  return { processed: rows.length, sent, failed, dead, recovered };
}
// Monitoring pro administraci: pocty podle stavu, stari nejstarsi cekajici
// zpravy a pocet DEAD. Bez prijemcu a obsahu (zadne PII ven).
export async function getOutboxStats() {
  if (!isPrismaAvailable()) return null;
  const grouped = await (prisma as any).emailOutbox.groupBy({ by: ['status'], _count: { _all: true } });
  const counts: Record<string, number> = { PENDING: 0, PROCESSING: 0, SENT: 0, FAILED: 0, DEAD: 0 };
  for (const g of grouped) counts[g.status] = g._count._all;
  const oldest = await (prisma as any).emailOutbox.findFirst({
    where: { status: { in: ['PENDING', 'FAILED'] } }, orderBy: { createdAt: 'asc' }, select: { createdAt: true },
  });
  const stuck = await (prisma as any).emailOutbox.count({
    where: { status: 'PROCESSING', claimedUntil: { lt: new Date() } },
  });
  return {
    counts,
    oldestWaitingAgeMs: oldest ? Date.now() - new Date(oldest.createdAt).getTime() : null,
    stuckProcessing: stuck,
  };
}
// Rucni retry z administrace: jen FAILED/PENDING s neporusenym payloadem.
// DEAD je po scrubu neobnovitelne, SENT se znovu neposila.
export async function retryEmailOutbox(id: string) {
  if (!isPrismaAvailable()) return { ok: false, reason: 'db-unavailable' };
  const row = await (prisma as any).emailOutbox.findUnique({ where: { id } });
  if (!row) return { ok: false, reason: 'not-found' };
  if (row.status === 'DEAD') return { ok: false, reason: 'dead-payload-scrubbed' };
  if (row.status === 'SENT') return { ok: false, reason: 'already-sent' };
  if (row.status === 'PROCESSING' && row.claimedUntil && new Date(row.claimedUntil) > new Date()) {
    return { ok: false, reason: 'processing' };
  }
  const r = await (prisma as any).emailOutbox.updateMany({
    where: { id, status: row.status, claimToken: row.claimToken ?? null },
    data: { status: 'PENDING', attempts: 0, nextAttemptAt: new Date(), claimedUntil: null, claimToken: null, lastError: null },
  });
  return r.count === 1 ? { ok: true } : { ok: false, reason: 'conflict' };
}
let outboxWorkerTimer: ReturnType<typeof setInterval> | null = null;
export function startEmailOutboxWorker() {
  // Idempotentni start: opakovane volani (reload, test) nesmi zalozit
  // druhy worker. Prvni beh hned, ne az za minutu po startu serveru.
  if (outboxWorkerTimer) return outboxWorkerTimer;
  const tick = () => {
    processEmailOutbox()
      .then((r) => { if (r.dead > 0) console.warn(`[Outbox] ${r.dead} zprav preslo do DEAD, payload scrubovan.`); })
      .catch((err) => console.error('[Outbox] worker selhal:', err?.message || err));
  };
  tick();
  outboxWorkerTimer = setInterval(tick, 60_000);
  (outboxWorkerTimer as any).unref?.();
  return outboxWorkerTimer;
}
export function stopEmailOutboxWorker() {
  if (outboxWorkerTimer) clearInterval(outboxWorkerTimer);
  outboxWorkerTimer = null;
}
