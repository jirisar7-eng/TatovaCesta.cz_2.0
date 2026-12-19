import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import crypto from 'crypto';

// TOTP/MFA jádro. Secret se do DB ukládá šifrovaný (AES-256-GCM), záložní
// kódy jen jako SHA-256 hash normalizovaného kódu. Staré plaintext secrety
// a 8znakové záložní kódy dál fungují a při úspěšném ověření se secret
// přepíše do šifrované podoby.

const ENCRYPTED_PREFIX = 'enc:v1:';
const BACKUP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez 0/O/1/I

function encryptionKey(): Buffer {
  const configured = process.env.TOTP_ENCRYPTION_KEY || process.env.SECRET_VAULT_KEY || '';
  if (configured) {
    const fromBase64 = Buffer.from(configured, 'base64');
    if (fromBase64.length === 32) return fromBase64;
    const fromHex = Buffer.from(configured, 'hex');
    if (fromHex.length === 32) return fromHex;
  }
  // Bez dedikovaného klíče odvoď z JWT secretu (doménová separace přes info).
  // Únik samotné DB tak secret neodhalí; doporučené je nastavit
  // TOTP_ENCRYPTION_KEY (32 bajtů base64/hex) v serverovém prostředí.
  const jwtSecret = process.env.JWT_SECRET || '';
  return Buffer.from(crypto.hkdfSync('sha256', jwtSecret, 'tata-ma-pravo', 'totp-secret-encryption-v1', 32));
}

export class TotpService {
  static normalizeCode(code: unknown): string {
    return typeof code === 'string' ? code.trim().replace(/[\s-]+/g, '').toUpperCase() : '';
  }

  static isTotpCode(code: unknown): boolean {
    return /^\d{6}$/.test(TotpService.normalizeCode(code));
  }

  static hashBackupCode(code: string): string {
    return crypto.createHash('sha256').update(TotpService.normalizeCode(code)).digest('hex');
  }

  /** Index shodného hashe záložního kódu, nebo -1. Porovnání v konstantním čase. */
  static findBackupCodeIndex(storedHashes: string[], code: unknown): number {
    const input = Buffer.from(TotpService.hashBackupCode(String(code ?? '')), 'hex');
    let found = -1;
    for (let i = 0; i < storedHashes.length; i++) {
      const stored = Buffer.from(String(storedHashes[i] || ''), 'hex');
      if (stored.length === input.length && crypto.timingSafeEqual(stored, input)) found = i;
    }
    return found;
  }

  static generateBackupCodes(count = 10): string[] {
    const codes: string[] = [];
    while (codes.length < count) {
      const bytes = crypto.randomBytes(12);
      let raw = '';
      for (const byte of bytes) raw += BACKUP_ALPHABET[byte % BACKUP_ALPHABET.length];
      const formatted = `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
      if (!codes.includes(formatted)) codes.push(formatted);
    }
    return codes;
  }

  static generateSecret(email: string) {
    const secret = speakeasy.generateSecret({
      name: `Táta má právo:${email}`,
      issuer: 'Táta má právo',
      length: 20,
    });
    return {
      otpauthUrl: secret.otpauth_url,
      base32: secret.base32,
      backupCodes: TotpService.generateBackupCodes(10),
    };
  }

  static async generateQrCodeDataUrl(otpauthUrl: string): Promise<string> {
    return QRCode.toDataURL(otpauthUrl, { errorCorrectionLevel: 'M', margin: 2, width: 320 });
  }

  static encryptSecret(plainSecret: string): string {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(plainSecret, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return ENCRYPTED_PREFIX + [iv, tag, ciphertext].map((b) => b.toString('base64url')).join(':');
  }

  static isEncryptedSecret(stored: string | null | undefined): boolean {
    return !!stored && stored.startsWith(ENCRYPTED_PREFIX);
  }

  /** Vrátí plaintext secret; legacy plaintext projde, poškozený šifrotext vrátí null. */
  static decryptSecret(stored: string | null | undefined): string | null {
    if (!stored) return null;
    if (!TotpService.isEncryptedSecret(stored)) return stored;
    try {
      const [ivB64, tagB64, dataB64] = stored.slice(ENCRYPTED_PREFIX.length).split(':');
      const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivB64, 'base64url'));
      decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
      return Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64url')), decipher.final()]).toString('utf8');
    } catch {
      return null;
    }
  }

  /**
   * Ověří TOTP kód a vrátí časový krok, pro který platí (proti replay),
   * nebo null. Tolerance ±1 krok (30 s) kvůli rozjetým hodinám telefonu.
   */
  static verifyTokenStep(storedSecret: string | null | undefined, code: unknown, nowMs = Date.now()): number | null {
    const secret = TotpService.decryptSecret(storedSecret);
    const token = TotpService.normalizeCode(code);
    if (!secret || !/^\d{6}$/.test(token)) return null;
    const delta = speakeasy.totp.verifyDelta({
      secret,
      encoding: 'base32',
      token,
      window: 1,
      time: Math.floor(nowMs / 1000),
    });
    if (!delta) return null;
    return Math.floor(nowMs / 30000) + delta.delta;
  }

  static verifyToken(storedSecret: string | null | undefined, code: unknown): boolean {
    return TotpService.verifyTokenStep(storedSecret, code) !== null;
  }
}
