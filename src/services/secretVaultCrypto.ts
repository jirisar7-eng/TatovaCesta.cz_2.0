import crypto from 'crypto';

// Zabezpečená složka tajemství majitele — čistá kryptografie a pravidla
// přístupu (bez DB, testovatelné). Hodnoty se šifrují AES-256-GCM klíčem
// výhradně ze serverového prostředí SECRET_VAULT_KEY (32 bajtů, base64
// nebo hex). Bez klíče vše selže uzavřeně (fail-closed), nikdy plaintext.

export const OWNER_ROLE = 'SUPER_ADMIN_OWNER';
// Účet majitele portálu. Lze přepsat jen serverovým prostředím.
export function ownerAccountEmail(): string {
  return (process.env.OWNER_ACCOUNT_EMAIL || 'sarji@seznam.cz').trim().toLowerCase();
}

// Google e-mail majitele: přihlášení přes něj patří na účet majitele,
// nikdy nesmí vytvořit druhý účet (19. 12. 2026 se tak stalo a účty
// se musely slučovat migrací). Nastavuje se jen serverovým prostředím.
export function ownerGoogleEmail(): string {
  // Výchozí je Jiřího Google e-mail (stejný jako v migraci sloučení):
  // bez něj pojistka v produkci neběžela, protože env nebyla nastavená,
  // a Google přihlášení 19. 12. 2026 založilo duplicitní účet USER.
  // Explicitně prázdná env pojistku vypne.
  return (process.env.OWNER_GOOGLE_EMAIL ?? 'mallfuriionn@gmail.com').trim().toLowerCase();
}

// Číst/odhalit/mazat smí jen majitel: role SUPER_ADMIN_OWNER A e-mail
// majitele A aktivní účet. Samotná role nestačí (kdyby ji někdo omylem
// přidělil jinému účtu), samotný e-mail také ne.
export function ownerMicrosoftEmail(): string {
  return (process.env.OWNER_MICROSOFT_EMAIL || '').trim().toLowerCase();
}
export function ownerIdentityEmails(): string[] {
  return [...new Set([ownerAccountEmail(), ownerGoogleEmail(), ownerMicrosoftEmail()].filter(Boolean))];
}
export function isOwnerIdentityEmail(email: string): boolean {
  return ownerIdentityEmails().includes((email || '').trim().toLowerCase());
}

export function isVaultOwner(user: { role?: string; email?: string; status?: string } | null | undefined): boolean {
  if (!user) return false;
  return user.role === OWNER_ROLE
    && String(user.email || '').trim().toLowerCase() === ownerAccountEmail()
    && (user.status === undefined || user.status === 'ACTIVE');
}

export function parseVaultKey(raw: string | undefined): Buffer | null {
  if (!raw) return null;
  const value = raw.trim();
  if (/^[0-9a-fA-F]{64}$/.test(value)) return Buffer.from(value, 'hex');
  try {
    const buf = Buffer.from(value, 'base64');
    return buf.length === 32 ? buf : null;
  } catch {
    return null;
  }
}

export function vaultKeyFromEnv(): Buffer | null {
  return parseVaultKey(process.env.SECRET_VAULT_KEY);
}

export interface EncryptedSecret { ciphertext: string; iv: string; authTag: string; keyVersion: number }

// AAD váže šifrotext na vlastníka a záznam: přenesení řádku jinému
// vlastníkovi nebo záměna záznamů dešifrování rozbije.
function aad(ownerId: string, entryId: string): Buffer {
  return Buffer.from(`secret-vault:v1:${ownerId}:${entryId}`, 'utf8');
}

export function encryptSecret(plaintext: string, ownerId: string, entryId: string, key: Buffer): EncryptedSecret {
  if (key.length !== 32) throw new Error('VAULT_KEY_INVALID');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(aad(ownerId, entryId));
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    authTag: cipher.getAuthTag().toString('base64'),
    keyVersion: 1,
  };
}

export function decryptSecret(entry: EncryptedSecret, ownerId: string, entryId: string, key: Buffer): string {
  if (key.length !== 32) throw new Error('VAULT_KEY_INVALID');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(entry.iv, 'base64'));
  decipher.setAAD(aad(ownerId, entryId));
  decipher.setAuthTag(Buffer.from(entry.authTag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(entry.ciphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}

export const VAULT_CATEGORIES = ['token', 'heslo', 'klic', 'ostatni'] as const;

export function validateVaultDeposit(body: any): { label: string; category: string; value: string } | null {
  if (!body || typeof body !== 'object') return null;
  const label = typeof body.label === 'string' ? body.label.trim() : '';
  const value = typeof body.value === 'string' ? body.value : '';
  const category = (VAULT_CATEGORIES as readonly string[]).includes(body.category) ? body.category : 'ostatni';
  if (!label || label.length > 120) return null;
  if (!value || value.length > 8192) return null;
  return { label, category, value };
}
