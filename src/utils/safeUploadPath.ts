// Bezpečná cesta k lokálnímu uploadu (P0 směna 18. 12. 2026).
// Dřív šlo přes /api/studies/pdf-file/../../.env číst libovolný
// soubor serveru (path traversal v lokálním fallbacku).
import path from 'path';

export function resolveSafeUploadPath(objectKey: unknown, baseDir = process.cwd()): string | null {
  if (typeof objectKey !== 'string' || !objectKey) return null;
  let decoded: string;
  try { decoded = decodeURIComponent(objectKey); } catch { return null; }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  if (!decoded.toLowerCase().endsWith('.pdf')) return null;
  const uploadsDir = path.resolve(baseDir, 'uploads');
  const relative = decoded.startsWith('uploads/') ? decoded.slice('uploads/'.length) : decoded;
  const resolved = path.resolve(uploadsDir, relative);
  if (resolved !== uploadsDir && !resolved.startsWith(uploadsDir + path.sep)) return null;
  return resolved;
}

export function isPdfBuffer(buffer: Buffer): boolean {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString('latin1') === '%PDF-';
}
