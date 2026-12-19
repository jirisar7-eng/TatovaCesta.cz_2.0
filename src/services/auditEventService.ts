import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../db/prisma';

// Strukturovany audit bez PII: metadata se filtruji na povolene klice,
// e-maily, IP a obsah se nikdy neukladaji.
const ALLOWED = new Set(['status', 'count', 'source', 'version']);
export function sanitizeAuditMetadata(input: Record<string, unknown> = {}) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) if (ALLOWED.has(k)) out[k] = v;
  return out;
}
export function auditEventHash(prevHash: string | null, action: string, entityType: string, entityId: string | null, createdAt: string) {
  return crypto.createHash('sha256').update(`${prevHash || ''}\0${action}\0${entityType}\0${entityId || ''}\0${createdAt}`).digest('hex');
}
export async function recordAuditEvent(input: { actorId?: string; action: string; entityType: string; entityId?: string; metadata?: Record<string, unknown> }) {
  if (!isPrismaAvailable()) return null;
  const prev = await (prisma as any).auditEvent.findFirst({ orderBy: { createdAt: 'desc' } });
  const createdAt = new Date();
  const eventHash = auditEventHash(prev?.eventHash || null, input.action, input.entityType, input.entityId || null, createdAt.toISOString());
  return (prisma as any).auditEvent.create({ data: {
    actorId: input.actorId, action: input.action, entityType: input.entityType,
    entityId: input.entityId, metadata: sanitizeAuditMetadata(input.metadata),
    prevHash: prev?.eventHash || null, eventHash, createdAt,
  } });
}
export async function registerStoredFile(input: { ownerId?: string; bucket: string; objectKey: string; fileHash: string; size: number; mimeType: string; scanStatus: string }) {
  if (!isPrismaAvailable()) return null;
  return (prisma as any).storedFile.upsert({
    where: { bucket_objectKey: { bucket: input.bucket, objectKey: input.objectKey } },
    create: { ...input, scannedAt: input.scanStatus === 'CLEAN' ? new Date() : null },
    update: { fileHash: input.fileHash, size: input.size, scanStatus: input.scanStatus, scannedAt: input.scanStatus === 'CLEAN' ? new Date() : null },
  });
}
export async function recordAiRun(input: { provider: string; model: string; purpose: string; status: string; promptVersion?: string; inputTokens?: number; outputTokens?: number; latencyMs?: number; errorCode?: string }) {
  if (!isPrismaAvailable()) return null;
  return (prisma as any).aiRun.create({ data: { ...input, finishedAt: ['SUCCEEDED', 'FAILED'].includes(input.status) ? new Date() : null } });
}
