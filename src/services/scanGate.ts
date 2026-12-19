import crypto from 'crypto';

// Antivir fail-closed (Audit 01, 5. a 6. kolo): soubor je stazitelny jen
// po skutecnem skenu se stavem CLEAN. NOT_SCANNED/PENDING/INFECTED/REJECTED
// i chybejici stav znamenaji zadnou download cestu v odpovedi API.
export function isDownloadable(scanStatus: unknown): boolean {
  return scanStatus === 'CLEAN';
}

export function redactDocumentDownload<T extends Record<string, any>>(doc: T): T {
  if (!doc || isDownloadable(doc.scanStatus)) return doc;
  return { ...doc, fileUrl: '', s3Bucket: '', s3ObjectKey: '', downloadBlocked: true };
}

export function redactCaseDownloads<T extends Record<string, any>>(caseObj: T): T {
  if (!caseObj) return caseObj;
  const documents = Array.isArray(caseObj.documents)
    ? caseObj.documents.map((d: any) => redactDocumentDownload(d))
    : caseObj.documents;
  const evidence = Array.isArray(caseObj.evidence)
    ? caseObj.evidence.map((e: any) => (e?.document ? { ...e, document: redactDocumentDownload(e.document) } : e))
    : caseObj.evidence;
  return { ...caseObj, documents, evidence };
}

// Rozsudek smi zpristupnit soubor jen tehdy, kdyz CLEAN nesou rozsudek
// i navazany dokument. Historicky zaznam s jednim CLEAN a druhym
// NOT_SCANNED se proto nikdy nevrati s download cestou.
export function redactJudgmentDownload<T extends Record<string, any>>(judgment: T): T {
  if (!judgment?.document) return judgment;
  const document = isDownloadable(judgment.scanStatus)
    ? redactDocumentDownload(judgment.document)
    : { ...judgment.document, fileUrl: '', s3Bucket: '', s3ObjectKey: '', downloadBlocked: true };
  return { ...judgment, document };
}

export interface JudgmentScanMetadata {
  fileName?: string;
  fileUrl?: string;
  s3Bucket?: string;
  s3ObjectKey?: string;
  mimeType?: string;
  size?: number;
  fileHash?: string;
  storageProvider?: string;
  scanStatus?: string;
  scanAttestation?: string;
}

const ATTESTATION_TTL_MS = 2 * 60 * 60 * 1000;

function attestationSecret(): string {
  return process.env.SCAN_ATTESTATION_SECRET || process.env.JWT_SECRET || '';
}

function attestationPayload(caseId: string, userId: string, meta: JudgmentScanMetadata, expiresAt: number): string {
  return JSON.stringify({
    v: 1,
    caseId,
    userId,
    fileHash: meta.fileHash || '',
    fileUrl: meta.fileUrl || '',
    s3Bucket: meta.s3Bucket || '',
    s3ObjectKey: meta.s3ObjectKey || '',
    size: Number(meta.size || 0),
    scanStatus: 'CLEAN',
    expiresAt,
  });
}

function sign(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

// Atestaci vydava server az po uspesnem ClamAV skenu a ulozeni souboru.
// Klient ji muze jen prenest z parse-judgment do apply-judgment; zmena
// hashe, URL, bucketu, klice, velikosti, pripadu nebo uzivatele ji zneplatni.
export function issueJudgmentScanAttestation(
  caseId: string,
  userId: string,
  meta: JudgmentScanMetadata,
  now = Date.now(),
): string | undefined {
  const secret = attestationSecret();
  if (!secret || !meta.fileHash || !meta.s3ObjectKey) return undefined;
  const payload = attestationPayload(caseId, userId, meta, now + ATTESTATION_TTL_MS);
  return `${Buffer.from(payload, 'utf8').toString('base64url')}.${sign(payload, secret)}`;
}

export function verifiedJudgmentScanStatus(
  caseId: string,
  userId: string,
  meta: JudgmentScanMetadata | undefined | null,
  now = Date.now(),
): 'CLEAN' | 'NOT_SCANNED' {
  const secret = attestationSecret();
  const token = meta?.scanAttestation;
  if (!secret || !meta || !token || typeof token !== 'string') return 'NOT_SCANNED';
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra) return 'NOT_SCANNED';
  let payload: string;
  let parsed: any;
  try {
    payload = Buffer.from(encoded, 'base64url').toString('utf8');
    parsed = JSON.parse(payload);
  } catch {
    return 'NOT_SCANNED';
  }
  const expected = sign(payload, secret);
  const given = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) return 'NOT_SCANNED';
  if (!parsed || parsed.v !== 1 || parsed.scanStatus !== 'CLEAN') return 'NOT_SCANNED';
  if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= now) return 'NOT_SCANNED';
  const expectedPayload = attestationPayload(caseId, userId, meta, parsed.expiresAt);
  return payload === expectedPayload ? 'CLEAN' : 'NOT_SCANNED';
}

// --- StoredFile atestace (audit nocni smeny) ---
// scanStatus smi nastavit jen server po skutecnem ClamAV skenu. Klientsky
// dodany scanStatus se ignoruje; CLEAN/INFECTED plati jen s platnou
// serverovou atestaci vazanou na bucket, klic, hash a velikost souboru.
export interface StoredFileScanMeta { bucket: string; objectKey: string; fileHash: string; size: number }
function storedFilePayload(meta: StoredFileScanMeta, status: string, expiresAt: number): string {
  return JSON.stringify({ v: 2, kind: 'stored-file', bucket: meta.bucket, objectKey: meta.objectKey, fileHash: meta.fileHash, size: Number(meta.size || 0), scanStatus: status, expiresAt });
}
export function issueStoredFileScanAttestation(meta: StoredFileScanMeta, status: 'CLEAN' | 'INFECTED', now = Date.now()): string | undefined {
  const secret = attestationSecret();
  if (!secret || !meta.bucket || !meta.objectKey || !meta.fileHash) return undefined;
  const payload = storedFilePayload(meta, status, now + ATTESTATION_TTL_MS);
  return `${Buffer.from(payload, 'utf8').toString('base64url')}.${sign(payload, secret)}`;
}
export function verifiedStoredFileScanStatus(meta: StoredFileScanMeta, attestation: unknown, now = Date.now()): 'CLEAN' | 'INFECTED' | 'NOT_SCANNED' {
  const secret = attestationSecret();
  if (!secret || typeof attestation !== 'string' || !attestation) return 'NOT_SCANNED';
  const [encoded, signature, extra] = attestation.split('.');
  if (!encoded || !signature || extra) return 'NOT_SCANNED';
  let payload: string; let parsed: any;
  try { payload = Buffer.from(encoded, 'base64url').toString('utf8'); parsed = JSON.parse(payload); } catch { return 'NOT_SCANNED'; }
  const given = Buffer.from(signature); const wanted = Buffer.from(sign(payload, secret));
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) return 'NOT_SCANNED';
  if (!parsed || parsed.v !== 2 || parsed.kind !== 'stored-file') return 'NOT_SCANNED';
  if (parsed.scanStatus !== 'CLEAN' && parsed.scanStatus !== 'INFECTED') return 'NOT_SCANNED';
  if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= now) return 'NOT_SCANNED';
  return payload === storedFilePayload(meta, parsed.scanStatus, parsed.expiresAt) ? parsed.scanStatus : 'NOT_SCANNED';
}
