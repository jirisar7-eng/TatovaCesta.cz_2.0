import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../db/prisma';
import { verifiedStoredFileScanStatus } from './scanGate';

// Strukturovany audit bez PII: metadata se filtruji na povolene klice,
// e-maily, IP a obsah se nikdy neukladaji.
// Hash retez (audit nocni smeny): eventHash kryje prevHash, seq, actorId,
// akci, entitu, kanonicka metadata i cas. Soubezne zapisy serializuje
// advisory lock v transakci a unikatni seq; append-only vynucuje DB trigger
// (migrace 20261220_nocni_smena_z_opravy_auditu).
const ALLOWED = new Set(['status', 'count', 'source', 'version']);
export function sanitizeAuditMetadata(input: Record<string, unknown> = {}) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) if (ALLOWED.has(k)) out[k] = v;
  return out;
}
export function canonicalAuditMetadata(metadata: Record<string, unknown> = {}): string {
  const clean = sanitizeAuditMetadata(metadata);
  return JSON.stringify(Object.keys(clean).sort().map((k) => [k, clean[k]]));
}
export function auditEventHash(
  prevHash: string | null,
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string | null,
  metadata: Record<string, unknown>,
  createdAt: string,
  seq?: number | bigint | null,
) {
  return crypto.createHash('sha256')
    .update(['v2', prevHash || '', seq == null ? '' : String(seq), actorId || '', action, entityType, entityId || '', canonicalAuditMetadata(metadata), createdAt].join('\0'))
    .digest('hex');
}
export async function recordAuditEvent(input: { actorId?: string; action: string; entityType: string; entityId?: string; metadata?: Record<string, unknown> }) {
  if (!isPrismaAvailable()) return null;
  const metadata = sanitizeAuditMetadata(input.metadata);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await (prisma as any).$transaction(async (tx: any) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('audit-event-chain'))`;
        const prev = await tx.auditEvent.findFirst({ orderBy: { seq: 'desc' } });
        const seq = BigInt(prev?.seq ?? 0) + 1n;
        const createdAt = new Date();
        const eventHash = auditEventHash(prev?.eventHash || null, input.actorId || null, input.action, input.entityType, input.entityId || null, metadata, createdAt.toISOString(), seq);
        return tx.auditEvent.create({ data: {
          seq, actorId: input.actorId, action: input.action, entityType: input.entityType,
          entityId: input.entityId, metadata, prevHash: prev?.eventHash || null, eventHash, createdAt,
        } });
      });
    } catch (err: any) {
      if (err?.code === 'P2002' && attempt < 2) continue;
      throw err;
    }
  }
  return null;
}
// Overeni retezu: poradi seq, vazba prevHash, prepocet hashu vcetne
// actorId a metadat. Vraci prvni vadne seq, jinak ok.
export async function verifyAuditChain(limit = 10000): Promise<{ ok: boolean; checked: number; badSeq?: string }> {
  if (!isPrismaAvailable()) return { ok: false, checked: 0 };
  const rows = await (prisma as any).auditEvent.findMany({ orderBy: { seq: 'asc' }, take: limit });
  let prevHash: string | null = null;
  for (const row of rows) {
    const expected = auditEventHash(prevHash, row.actorId || null, row.action, row.entityType, row.entityId || null, row.metadata || {}, new Date(row.createdAt).toISOString(), row.seq);
    if (row.prevHash !== prevHash || row.eventHash !== expected) return { ok: false, checked: rows.length, badSeq: String(row.seq) };
    prevHash = row.eventHash;
  }
  return { ok: true, checked: rows.length };
}
// StoredFile: scanStatus urcuje vyhradne serverova atestace po ClamAV
// skenu. Klientsky scanStatus se ignoruje (fail-closed NOT_SCANNED).
// Drive atestovany CLEAN zustava jen pri stejnem hashi obsahu.
export async function registerStoredFile(input: {
  ownerId?: string; bucket: string; objectKey: string; fileHash: string;
  size: number; mimeType: string; scanAttestation?: string;
}) {
  if (!isPrismaAvailable()) return null;
  const ownerId = input.ownerId ?? null;
  const meta = { bucket: input.bucket, objectKey: input.objectKey, fileHash: input.fileHash, size: input.size };
  const attested = verifiedStoredFileScanStatus(meta, input.scanAttestation);
  const findExisting = () => (prisma as any).storedFile.findUnique({
    where: { bucket_objectKey: { bucket: input.bucket, objectKey: input.objectKey } },
  });
  let existing = await findExisting();
  // Vlastnictvi: existujici soubor patri svemu vlastnikovi (i systemovy
  // bez vlastnika). Cizi registrace pod stejnym klicem nesmi prepsat
  // vlastnika, hash ani scanStatus - odmita se cela.
  if (existing && (existing.ownerId ?? null) !== ownerId) {
    throw new Error('STORED_FILE_OWNER_MISMATCH');
  }
  const keepClean = attested === 'NOT_SCANNED' && existing?.scanStatus === 'CLEAN' && existing?.fileHash === input.fileHash;
  const scanStatus = keepClean ? 'CLEAN' : attested;
  const data = {
    ownerId, bucket: input.bucket, objectKey: input.objectKey,
    fileHash: input.fileHash, size: input.size, mimeType: input.mimeType,
    scanStatus,
    scannedAt: scanStatus === 'NOT_SCANNED' ? null : (keepClean ? existing.scannedAt : new Date()),
    scanAttestationHash: attested === 'NOT_SCANNED'
      ? (keepClean ? existing.scanAttestationHash : null)
      : crypto.createHash('sha256').update(String(input.scanAttestation)).digest('hex'),
  };
  if (!existing) {
    try {
      return await (prisma as any).storedFile.create({ data });
    } catch (err: any) {
      // Soubezna registrace stejneho klice: rozhoduje vlastnictvi
      // viteze, porazeny s jinym vlastnikem se odmita nize.
      if (err?.code !== 'P2002') throw err;
      existing = await findExisting();
      if (!existing || (existing.ownerId ?? null) !== ownerId) {
        throw new Error('STORED_FILE_OWNER_MISMATCH');
      }
    }
  }
  // Update vazany na vlastnika (fencing): kdyz se vlastnik mezitim
  // zmenil, update neprobehne a registrace se odmita.
  const { ownerId: _o, bucket: _b, objectKey: _k, ...updateData } = data;
  const updated = await (prisma as any).storedFile.updateMany({
    where: { bucket: input.bucket, objectKey: input.objectKey, ownerId },
    data: updateData,
  });
  if (updated.count !== 1) throw new Error('STORED_FILE_OWNER_MISMATCH');
  return findExisting();
}
export async function recordAiRun(input: { provider: string; model: string; purpose: string; status: string; promptVersion?: string; inputTokens?: number; outputTokens?: number; latencyMs?: number; errorCode?: string }) {
  if (!isPrismaAvailable()) return null;
  return (prisma as any).aiRun.create({ data: { ...input, finishedAt: ['SUCCEEDED', 'FAILED'].includes(input.status) ? new Date() : null } });
}
