import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-night-shift-audit-fixes';
process.env.SCAN_ATTESTATION_SECRET = 'test-scan-secret';

// Minimalni in-memory fake Prisma pro pouzite operace.
function matchWhere(row: any, where: any = {}): boolean {
  for (const [k, v] of Object.entries(where)) {
    if (v && typeof v === 'object' && !(v instanceof Date)) {
      const cond: any = v;
      if ('in' in cond && !cond.in.includes(row[k])) return false;
      if ('lt' in cond && !(row[k] < cond.lt)) return false;
      if ('lte' in cond && !(row[k] <= cond.lte)) return false;
      if ('gt' in cond && !(row[k] > cond.gt)) return false;
      if ('gte' in cond && !(row[k] >= cond.gte)) return false;
    } else if ((row[k] ?? null) !== (v ?? null)) return false;
  }
  return true;
}
function applyData(row: any, data: any) {
  for (const [k, v] of Object.entries(data)) {
    if (v && typeof v === 'object' && 'increment' in (v as any)) row[k] = (row[k] || 0) + (v as any).increment;
    else row[k] = v;
  }
}
function makeModel(rows: any[]) {
  return {
    rows,
    async create({ data }: any) { const r = { ...data }; rows.push(r); return r; },
    async findUnique({ where }: any) {
      if (where.bucket_objectKey) return rows.find((r) => r.bucket === where.bucket_objectKey.bucket && r.objectKey === where.bucket_objectKey.objectKey) || null;
      return rows.find((r) => matchWhere(r, where)) || null;
    },
    async findFirst({ where, orderBy }: any = {}) {
      let found = rows.filter((r) => matchWhere(r, where));
      if (orderBy?.seq === 'desc') found = [...found].sort((a, b) => Number(b.seq) - Number(a.seq));
      if (orderBy?.createdAt === 'asc') found = [...found].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
      return found[0] || null;
    },
    async findMany({ where, orderBy, take }: any = {}) {
      let found = rows.filter((r) => matchWhere(r, where));
      if (orderBy?.seq === 'asc') found = [...found].sort((a, b) => Number(a.seq) - Number(b.seq));
      if (orderBy?.createdAt === 'asc') found = [...found].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
      return take ? found.slice(0, take) : found;
    },
    async updateMany({ where, data }: any) {
      let count = 0;
      for (const r of rows) if (matchWhere(r, where)) { applyData(r, data); count++; }
      return { count };
    },
    async upsert({ where, create, update }: any) {
      const existing = await this.findUnique({ where });
      if (existing) { applyData(existing, update); return existing; }
      const r = { id: `id-${rows.length + 1}`, ...create }; rows.push(r); return r;
    },
    async count({ where }: any = {}) { return rows.filter((r) => matchWhere(r, where)).length; },
    async groupBy({ by }: any) {
      const map = new Map<string, number>();
      for (const r of rows) map.set(r[by[0]], (map.get(r[by[0]]) || 0) + 1);
      return [...map.entries()].map(([status, n]) => ({ status, _count: { _all: n } }));
    },
  };
}

let fake: any;
let svc: any = {};

beforeAll(async () => {
  const { setPrismaClientForTest } = await import('../src/db/prisma');
  fake = {
    authSession: makeModel([]),
    emailOutbox: makeModel([]),
    auditEvent: makeModel([]),
    storedFile: makeModel([]),
    user: makeModel([{ id: 'u1', email: 'a@b.cz', name: 'A', role: 'USER', status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() }]),
  };
  // Mutex simuluje pg_advisory_xact_lock: transakce bezi serializovane.
  let txChain: Promise<any> = Promise.resolve();
  fake.$transaction = (cb: any) => {
    const run = txChain.then(() => cb({ ...fake, $executeRaw: async () => 1 }));
    txChain = run.catch(() => {});
    return run;
  };
  setPrismaClientForTest(fake);
  svc.authToken = await import('../src/services/authTokenService');
  svc.auth = (await import('../src/services/authService')).AuthService;
  svc.middleware = await import('../src/middleware/authMiddleware');
  svc.outbox = await import('../src/services/outboxService');
  svc.audit = await import('../src/services/auditEventService');
  svc.scanGate = await import('../src/services/scanGate');
});

async function runMiddleware(token: string) {
  const req: any = { headers: { authorization: `Bearer ${token}` }, cookies: {}, signedCookies: {} };
  const res: any = { clearCookie: () => {} };
  await svc.middleware.parseAuthToken(req, res, () => {});
  return req;
}

describe('1 AuthSession ridi autentizaci', () => {
  it('JWT se sid projde, po revokaci (reset) neprojde, legacy bez sid neprojde', async () => {
    const token = await svc.auth.issueSessionToken({ id: 'u1', role: 'USER' }, false);
    let req = await runMiddleware(token);
    expect(req.session.userId).toBe('u1');
    expect(req.session.sessionId).toBeTruthy();

    await svc.authToken.revokeAllAuthSessions('u1'); // jako password-reset/confirm
    req = await runMiddleware(token);
    expect(req.session.userId).toBeUndefined();
    expect(req.user).toBeUndefined();

    const legacy = svc.auth.generateToken({ id: 'u1', role: 'USER' }, false);
    req = await runMiddleware(legacy);
    expect(req.session.userId).toBeUndefined();
  });
  it('cizi sid a prosla relace neprojdou', async () => {
    const other = await svc.authToken.createSessionRecord('u2');
    const forged = svc.auth.generateToken({ id: 'u1', role: 'USER' }, false, other.id);
    expect((await runMiddleware(forged)).session.userId).toBeUndefined();
    const expired = await svc.authToken.createSessionRecord('u1', undefined, -1000);
    const expiredToken = svc.auth.generateToken({ id: 'u1', role: 'USER' }, false, expired.id);
    expect((await runMiddleware(expiredToken)).session.userId).toBeUndefined();
  });
});

describe('2 Outbox recovery, vyjimka, DEAD scrub, monitoring, retry', () => {
  it('prosly PROCESSING se obnovi a odesle; vyjimka send neshodi worker', async () => {
    fake.emailOutbox.rows.push(
      { id: 'm1', recipient: 'a@b.cz', subject: 'S', html: 'h', text: 't', status: 'PROCESSING', attempts: 1, claimedUntil: new Date(Date.now() - 1000), nextAttemptAt: new Date(), createdAt: new Date() },
      { id: 'm2', recipient: 'a@b.cz', subject: 'S', html: 'h', text: 't', status: 'PENDING', attempts: 0, claimedUntil: null, nextAttemptAt: new Date(), createdAt: new Date() },
    );
    let calls = 0;
    const send = async () => { calls++; if (calls === 2) throw new Error('smtp boom'); return { sent: true }; };
    const r = await svc.outbox.processEmailOutbox(20, send);
    expect(r.recovered).toBe(1);
    expect(r.sent).toBe(1);
    expect(r.failed).toBe(1);
    const m2 = fake.emailOutbox.rows.find((x: any) => x.id === 'm2');
    expect(m2.status).toBe('FAILED');
    expect(m2.lastError).toBe('send-exception');
    expect(m2.claimedUntil).toBeNull();
  });
  it('DEAD scrubuje payload, retry DEAD odmita, FAILED retry povoli, statistiky bez PII', async () => {
    fake.emailOutbox.rows.push(
      { id: 'm3', recipient: 'a@b.cz', subject: 'Reset', html: 'odkaz', text: 'odkaz', status: 'FAILED', attempts: 7, claimedUntil: null, nextAttemptAt: new Date(), createdAt: new Date() },
    );
    const r = await svc.outbox.processEmailOutbox(20, async () => ({ sent: false, skipped: 'smtp-down' }));
    expect(r.dead).toBe(1);
    const m3 = fake.emailOutbox.rows.find((x: any) => x.id === 'm3');
    expect(m3.status).toBe('DEAD');
    expect(m3.html).toBe('');
    expect(m3.text).toBe('');
    expect(await svc.outbox.retryEmailOutbox('m3')).toEqual({ ok: false, reason: 'dead-payload-scrubbed' });
    expect(await svc.outbox.retryEmailOutbox('m2')).toEqual({ ok: true });
    const stats = await svc.outbox.getOutboxStats();
    expect(stats.counts.DEAD).toBe(1);
    expect(JSON.stringify(stats)).not.toContain('a@b.cz');
  });
});

describe('3 AuditEvent hash a retez', () => {
  it('hash kryje actorId a metadata', () => {
    const base = svc.audit.auditEventHash(null, 'u1', 'A', 'User', '1', { status: 'OK' }, '2026-12-20T00:00:00.000Z', 1n);
    expect(svc.audit.auditEventHash(null, 'u2', 'A', 'User', '1', { status: 'OK' }, '2026-12-20T00:00:00.000Z', 1n)).not.toBe(base);
    expect(svc.audit.auditEventHash(null, 'u1', 'A', 'User', '1', { status: 'FAIL' }, '2026-12-20T00:00:00.000Z', 1n)).not.toBe(base);
    expect(svc.audit.canonicalAuditMetadata({ version: '1', status: 'OK', email: 'x@y.cz' }))
      .toBe(svc.audit.canonicalAuditMetadata({ status: 'OK', version: '1' }));
  });
  it('soubezne zapisy tvori jeden retez a verify projde; zasah do zaznamu verify odhali', async () => {
    await Promise.all(Array.from({ length: 5 }, (_, i) =>
      svc.audit.recordAuditEvent({ actorId: `u${i}`, action: 'TEST', entityType: 'User', entityId: '1', metadata: { count: i } })));
    expect(fake.auditEvent.rows).toHaveLength(5);
    expect(new Set(fake.auditEvent.rows.map((r: any) => String(r.seq))).size).toBe(5);
    expect(await svc.audit.verifyAuditChain()).toEqual({ ok: true, checked: 5 });
    fake.auditEvent.rows[2].actorId = 'utocnik';
    const bad = await svc.audit.verifyAuditChain();
    expect(bad.ok).toBe(false);
    expect(bad.badSeq).toBe('3');
  });
  it('migrace obsahuje append-only trigger a seq', () => {
    const mig = fs.readFileSync('prisma/migrations/20261220_nocni_smena_z_opravy_auditu/migration.sql', 'utf8');
    expect(mig).toContain('BEFORE UPDATE OR DELETE ON "AuditEvent"');
    expect(mig).toContain('BIGSERIAL');
    expect(mig).not.toContain('DROP TABLE');
  });
});

describe('4 StoredFile scanStatus jen serverova atestace', () => {
  it('klientsky CLEAN bez atestace se ignoruje, platna atestace projde, zmena obsahu CLEAN zrusi', async () => {
    const meta = { bucket: 'b', objectKey: 'k1', fileHash: 'h1', size: 10 };
    let row = await svc.audit.registerStoredFile({ ...meta, mimeType: 'application/pdf', scanStatus: 'CLEAN' } as any);
    expect(row.scanStatus).toBe('NOT_SCANNED');

    const att = svc.scanGate.issueStoredFileScanAttestation(meta, 'CLEAN');
    row = await svc.audit.registerStoredFile({ ...meta, mimeType: 'application/pdf', scanAttestation: att });
    expect(row.scanStatus).toBe('CLEAN');
    expect(row.scanAttestationHash).toMatch(/^[a-f0-9]{64}$/);

    // Stejny hash bez atestace: drive atestovany CLEAN zustava.
    row = await svc.audit.registerStoredFile({ ...meta, mimeType: 'application/pdf' });
    expect(row.scanStatus).toBe('CLEAN');
    // Novy obsah pod stejnym klicem bez atestace: zpet na NOT_SCANNED.
    row = await svc.audit.registerStoredFile({ ...meta, fileHash: 'h2', mimeType: 'application/pdf' });
    expect(row.scanStatus).toBe('NOT_SCANNED');
    // Atestace pro jiny hash neplati.
    row = await svc.audit.registerStoredFile({ ...meta, fileHash: 'h2', mimeType: 'application/pdf', scanAttestation: att });
    expect(row.scanStatus).toBe('NOT_SCANNED');
  });
});
