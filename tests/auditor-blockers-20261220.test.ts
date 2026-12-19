import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-auditor-blockers';
process.env.SCAN_ATTESTATION_SECRET = 'test-scan-secret';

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
function makeModel(rows: any[], hooks: any = {}) {
  return {
    rows,
    async create({ data }: any) {
      if (hooks.beforeCreate) hooks.beforeCreate(data);
      if (data.bucket && data.objectKey && rows.some((r) => r.bucket === data.bucket && r.objectKey === data.objectKey)) {
        const e: any = new Error('unique'); e.code = 'P2002'; throw e;
      }
      const r = { id: data.id || `id-${rows.length + 1}-${Math.random()}`, ...data };
      rows.push(r); return r;
    },
    async findUnique({ where }: any) {
      if (where.bucket_objectKey) return rows.find((r) => r.bucket === where.bucket_objectKey.bucket && r.objectKey === where.bucket_objectKey.objectKey) || null;
      return rows.find((r) => matchWhere(r, where)) || null;
    },
    async findFirst({ where }: any = {}) { return rows.find((r) => matchWhere(r, where)) || null; },
    async findMany({ where, orderBy, take }: any = {}) {
      let found = rows.filter((r) => matchWhere(r, where));
      if (orderBy?.createdAt === 'asc') found = [...found].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
      return take ? found.slice(0, take) : found;
    },
    async update({ where, data }: any) {
      if (hooks.beforeUpdate) hooks.beforeUpdate(where, data);
      const r = rows.find((x) => matchWhere(x, where));
      if (!r) throw new Error('not found');
      applyData(r, data); return r;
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
  };
}

let fake: any;
let svc: any = {};
let failUserUpdate = false;

beforeAll(async () => {
  const prismaMod = await import('../src/db/prisma');
  svc.prismaMod = prismaMod;
  fake = {
    authSession: makeModel([]),
    authToken: makeModel([]),
    emailOutbox: makeModel([]),
    storedFile: makeModel([]),
    user: makeModel(
      [{ id: 'u1', email: 'a@b.cz', name: 'A', role: 'USER', status: 'ACTIVE', passwordHash: 'old-hash', createdAt: new Date(), updatedAt: new Date() }],
      { beforeUpdate: () => { if (failUserUpdate) throw new Error('db boom'); } },
    ),
  };
  // Transakce s rollbackem: snapshot radku, pri chybe obnova.
  fake.$transaction = async (cb: any) => {
    const models = ['authSession', 'authToken', 'emailOutbox', 'storedFile', 'user'];
    const snapshot = models.map((m) => structuredClone(fake[m].rows));
    try {
      return await cb(fake);
    } catch (err) {
      models.forEach((m, i) => { fake[m].rows.splice(0, fake[m].rows.length, ...snapshot[i]); });
      throw err;
    }
  };
  prismaMod.setPrismaClientForTest(fake);
  svc.authToken = await import('../src/services/authTokenService');
  svc.auth = (await import('../src/services/authService')).AuthService;
  svc.middleware = await import('../src/middleware/authMiddleware');
  svc.outbox = await import('../src/services/outboxService');
  svc.audit = await import('../src/services/auditEventService');
});

async function runMiddleware(token: string) {
  const req: any = { headers: { authorization: `Bearer ${token}` }, cookies: {}, signedCookies: {} };
  await svc.middleware.parseAuthToken(req, { clearCookie: () => {} } as any, () => {});
  return req;
}

describe('P0 fail-closed auth pri vypadku DB', () => {
  it('platny JWT po vypadku DB neprojde, login ani getUserById nepadaji na seed data', async () => {
    const token = await svc.auth.issueSessionToken({ id: 'u1', role: 'USER' }, false);
    expect((await runMiddleware(token)).session.userId).toBe('u1');

    const prevUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/db';
    svc.prismaMod.setPrismaDisabled(true);
    try {
      const req = await runMiddleware(token);
      expect(req.session.userId).toBeUndefined();
      expect(req.user).toBeUndefined();
      expect(await svc.auth.getUserById('u1')).toBeNull();
      await expect(svc.auth.login('a@b.cz', 'heslo123')).rejects.toThrow('DATABASE_UNAVAILABLE');
      await expect(svc.auth.issueSessionToken({ id: 'u1', role: 'USER' }, false)).rejects.toThrow('DATABASE_UNAVAILABLE');
    } finally {
      svc.prismaMod.setPrismaClientForTest(fake);
      if (prevUrl === undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL = prevUrl;
    }
    // Po obnove DB relace zase plati (nebyla revokovana, jen neoveritelna).
    expect((await runMiddleware(token)).session.userId).toBe('u1');
  });
});

describe('P1 transakce reset + token + revokace', () => {
  it('uspech: heslo zmeneno, token spotrebovan, relace i ostatni tokeny revokovany', async () => {
    await svc.authToken.createSessionRecord('u1');
    const token = await svc.authToken.issueAuthToken('u1', 'PASSWORD_RESET');
    const other = await svc.authToken.issueAuthToken('u1', 'PASSWORD_RESET');
    const userId = await svc.authToken.resetPasswordWithToken(token, 'new-hash');
    expect(userId).toBe('u1');
    expect(fake.user.rows[0].passwordHash).toBe('new-hash');
    expect(fake.authSession.rows.every((s: any) => s.revokedAt)).toBe(true);
    expect(fake.authToken.rows.every((t: any) => t.usedAt)).toBe(true);
    expect(await svc.authToken.resetPasswordWithToken(other, 'x')).toBeNull();
  });
  it('selhani uvnitr transakce: token nespotrebovan, heslo i relace nedotcene', async () => {
    const session = await svc.authToken.createSessionRecord('u1');
    const token = await svc.authToken.issueAuthToken('u1', 'PASSWORD_RESET');
    failUserUpdate = true;
    await expect(svc.authToken.resetPasswordWithToken(token, 'boom-hash')).rejects.toThrow('db boom');
    failUserUpdate = false;
    const row = fake.authToken.rows.find((t: any) => !t.usedAt);
    expect(row).toBeTruthy();
    expect(fake.user.rows[0].passwordHash).toBe('new-hash');
    const s = fake.authSession.rows.find((x: any) => x.id === session.id);
    expect(s.revokedAt ?? null).toBeNull();
    // Token jde po oprave pouzit.
    expect(await svc.authToken.resetPasswordWithToken(token, 'final-hash')).toBe('u1');
    expect(fake.user.rows[0].passwordHash).toBe('final-hash');
  });
  it('routy pouzivaji transakcni funkce, ne oddelene kroky', () => {
    const routes = fs.readFileSync('src/routes/authRoutes.ts', 'utf8');
    expect(routes).toContain('resetPasswordWithToken');
    expect(routes).toContain('verifyEmailWithToken');
    expect(routes).not.toContain('consumeAuthToken');
    expect(routes).toContain('$transaction');
  });
});

describe('Outbox worker start a fencing token claimu', () => {
  it('server.ts startuje worker staticky v listen, ne fire-and-forget importem', () => {
    const server = fs.readFileSync('server.ts', 'utf8');
    expect(server).toContain("import { startEmailOutboxWorker } from './src/services/outboxService';");
    expect(server).not.toContain("import('./src/services/outboxService')");
    const listenAt = server.indexOf('app.listen');
    expect(server.indexOf('startEmailOutboxWorker()', listenAt)).toBeGreaterThan(listenAt);
  });
  it('zastaraly worker po prevzeti claimu neprepise stav noveho vlastnika', async () => {
    fake.emailOutbox.rows.push({
      id: 'f1', recipient: 'a@b.cz', subject: 'S', html: 'h', text: 't', status: 'PENDING',
      attempts: 0, claimedUntil: null, claimToken: null, nextAttemptAt: new Date(), createdAt: new Date(),
    });
    const send = async () => {
      // Behem odesilani claim vyprsel, recovery ho vratila a jiny
      // worker si zpravu vzal s novym fencing tokenem.
      const row = fake.emailOutbox.rows.find((x: any) => x.id === 'f1');
      row.status = 'PROCESSING';
      row.claimToken = 'novy-vlastnik';
      row.claimedUntil = new Date(Date.now() + 120_000);
      return { sent: true };
    };
    const r = await svc.outbox.processEmailOutbox(20, send);
    const row = fake.emailOutbox.rows.find((x: any) => x.id === 'f1');
    expect(r.sent).toBe(0);
    expect(row.status).toBe('PROCESSING');
    expect(row.claimToken).toBe('novy-vlastnik');
    expect(row.html).toBe('h');
  });
  it('bezny claim nese token a po odeslani ho maze; migrace a schema token maji', async () => {
    fake.emailOutbox.rows.push({
      id: 'f2', recipient: 'a@b.cz', subject: 'S', html: 'h', text: 't', status: 'PENDING',
      attempts: 0, claimedUntil: null, claimToken: null, nextAttemptAt: new Date(), createdAt: new Date(),
    });
    let seenToken: any = null;
    const r = await svc.outbox.processEmailOutbox(20, async () => {
      seenToken = fake.emailOutbox.rows.find((x: any) => x.id === 'f2').claimToken;
      return { sent: true };
    });
    expect(r.sent).toBe(1);
    expect(seenToken).toMatch(/^[0-9a-f-]{36}$/);
    const row = fake.emailOutbox.rows.find((x: any) => x.id === 'f2');
    expect(row.status).toBe('SENT');
    expect(row.claimToken).toBeNull();
    expect(fs.readFileSync('prisma/schema.prisma', 'utf8')).toContain('claimToken String?');
    expect(fs.readFileSync('prisma/migrations/20261220_outbox_fencing_token/migration.sql', 'utf8')).toContain('"claimToken"');
  });
});

describe('StoredFile vlastnictvi', () => {
  it('cizi vlastnik ani anonym neprepisi soubor, stejny vlastnik ano', async () => {
    const meta = { bucket: 'b', objectKey: 'own1', fileHash: 'h1', size: 10, mimeType: 'application/pdf' };
    let row = await svc.audit.registerStoredFile({ ...meta, ownerId: 'u1' });
    expect(row.ownerId).toBe('u1');
    await expect(svc.audit.registerStoredFile({ ...meta, ownerId: 'u2', fileHash: 'evil' }))
      .rejects.toThrow('STORED_FILE_OWNER_MISMATCH');
    await expect(svc.audit.registerStoredFile({ ...meta, fileHash: 'evil' }))
      .rejects.toThrow('STORED_FILE_OWNER_MISMATCH');
    row = fake.storedFile.rows.find((x: any) => x.objectKey === 'own1');
    expect(row.ownerId).toBe('u1');
    expect(row.fileHash).toBe('h1');
    row = await svc.audit.registerStoredFile({ ...meta, ownerId: 'u1', fileHash: 'h2' });
    expect(row.fileHash).toBe('h2');
    expect(row.ownerId).toBe('u1');
  });
  it('systemovy soubor bez vlastnika si nikdo neprivlastni', async () => {
    const meta = { bucket: 'b', objectKey: 'sys1', fileHash: 'h1', size: 10, mimeType: 'application/pdf' };
    await svc.audit.registerStoredFile(meta);
    await expect(svc.audit.registerStoredFile({ ...meta, ownerId: 'u1' }))
      .rejects.toThrow('STORED_FILE_OWNER_MISMATCH');
    const row = await svc.audit.registerStoredFile({ ...meta, fileHash: 'h2' });
    expect(row.ownerId).toBeNull();
    expect(row.fileHash).toBe('h2');
  });
});
