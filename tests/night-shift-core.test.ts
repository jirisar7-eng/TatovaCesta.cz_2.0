import { describe, it, expect } from 'vitest';
import fs from 'fs';
import { outboxBackoffMs } from '../src/services/outboxService';
import { hashAuthToken, newAuthToken } from '../src/services/authTokenService';
import { sanitizeAuditMetadata, auditEventHash } from '../src/services/auditEventService';

describe('nocni smena provozni jadro', () => {
  it('outbox backoff roste a je ohraniceny', () => {
    expect(outboxBackoffMs(1)).toBe(30_000);
    expect(outboxBackoffMs(3)).toBe(120_000);
    expect(outboxBackoffMs(99)).toBe(3_600_000);
  });
  it('auth token se uklada jen jako hash', () => {
    const t = newAuthToken();
    expect(t.length).toBeGreaterThan(30);
    expect(hashAuthToken(t)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashAuthToken(t)).not.toContain(t);
  });
  it('audit metadata bez PII a hash retez', () => {
    expect(sanitizeAuditMetadata({ status: 'OK', email: 'a@b.cz', ip: '1.2.3.4' })).toEqual({ status: 'OK' });
    expect(auditEventHash(null, 'u1', 'A', 'User', '1', { status: 'OK' }, '2026-12-20T00:00:00.000Z', 1n)).toMatch(/^[a-f0-9]{64}$/);
  });
  it('schema a migrace obsahuji nove modely', () => {
    const schema = fs.readFileSync('prisma/schema.prisma', 'utf8');
    for (const m of ['EmailOutbox', 'AuthSession', 'AuthToken', 'IdentityLink', 'StoredFile', 'AuditEvent', 'AiRun']) {
      expect(schema).toContain(`model ${m}`);
    }
    const mig = fs.readFileSync('prisma/migrations/20261220_nocni_smena_provozni_jadro/migration.sql', 'utf8');
    expect(mig).toContain('CREATE TABLE IF NOT EXISTS "EmailOutbox"');
    expect(mig).not.toContain('DROP TABLE');
  });
  it('reset endpoint neodhaluje existenci uctu', () => {
    const routes = fs.readFileSync('src/routes/authRoutes.ts', 'utf8');
    expect(routes).toContain('Pokud účet existuje');
    expect(routes).toContain('enqueueEmail');
  });
});
