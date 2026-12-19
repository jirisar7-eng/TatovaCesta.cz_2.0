import crypto from 'crypto';
import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import {
  decryptSecret, encryptSecret, isVaultOwner, ownerAccountEmail, vaultKeyFromEnv,
} from './secretVaultCrypto';
import { findExpectedSecret } from './secretCatalog';

// Zabezpečená složka tajemství majitele (19. 12. 2026).
// - Číst, odhalit a mazat smí jen majitel (SUPER_ADMIN_OWNER + jeho e-mail).
// - Sofie (agentní token, scope vault:write) smí jen ZAPISOVAT pro majitele,
//   nikdy číst: vklad je jednosměrná schránka.
// - Hodnoty jsou šifrované AES-256-GCM, klíč jen v serverovém prostředí.
// - Audit nikdy neobsahuje hodnotu, jen id a popisek záznamu.

export class VaultError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

function db(): any {
  if (!isPrismaAvailable()) throw new VaultError(503, 'Databáze není dostupná.');
  return getPrismaClient() as any;
}

function key(): Buffer {
  const k = vaultKeyFromEnv();
  if (!k) throw new VaultError(503, 'Trezor není nastavený: chybí SECRET_VAULT_KEY v serverovém prostředí.');
  return k;
}

export async function auditVault(actor: { id?: string; email?: string } | null, action: string, details: string, ip?: string) {
  if (!isPrismaAvailable()) return;
  try {
    await (getPrismaClient() as any).auditLog.create({
      data: {
        userId: actor?.id, userEmail: actor?.email,
        action: 'SECRET_VAULT_' + action, module: 'SECRET_VAULT',
        details, ipAddress: ip || '127.0.0.1',
      },
    });
  } catch {}
}

async function findOwner(prisma: any) {
  const owner = await prisma.user.findUnique({ where: { email: ownerAccountEmail() } });
  if (!owner || !isVaultOwner(owner)) {
    throw new VaultError(503, 'Účet majitele s rolí SUPER_ADMIN_OWNER neexistuje, trezor je uzavřený.');
  }
  return owner;
}

const META_SELECT = {
  id: true, label: true, alias: true, category: true, createdBy: true,
  revealedAt: true, revealCount: true, lastUsedAt: true, lastVerifiedAt: true,
  createdAt: true, updatedAt: true,
};

export async function depositSecret(
  input: { label: string; category: string; value: string },
  actor: { id?: string; email?: string; via: string },
  ip?: string,
) {
  const prisma = db();
  const k = key();
  const owner = await findOwner(prisma);
  const id = crypto.randomUUID();
  const enc = encryptSecret(input.value, owner.id, id, k);
  const entry = await prisma.secretVaultEntry.create({
    data: {
      id, ownerId: owner.id, label: input.label,
      alias: findExpectedSecret(input.label)?.alias || null,
      category: findExpectedSecret(input.label)?.category || input.category,
      ...enc, createdById: actor.id || null, createdBy: actor.via,
    },
    select: META_SELECT,
  });
  await auditVault(actor, 'DEPOSIT', `Vklad ${entry.id} „${entry.label}“ přes ${actor.via}.`, ip);
  return entry;
}

export async function listSecrets(ownerUser: any, ip?: string) {
  const prisma = db();
  const entries = await prisma.secretVaultEntry.findMany({
    where: { ownerId: ownerUser.id, deletedAt: null },
    select: META_SELECT, orderBy: { createdAt: 'desc' },
  });
  await auditVault(ownerUser, 'LIST', `Výpis trezoru (${entries.length} záznamů).`, ip);
  return entries;
}

export async function revealSecret(ownerUser: any, id: string, ip?: string) {
  const prisma = db();
  const k = key();
  const entry = await prisma.secretVaultEntry.findFirst({
    where: { id, ownerId: ownerUser.id, deletedAt: null },
  });
  if (!entry) throw new VaultError(404, 'Záznam nenalezen.');
  let value: string;
  try {
    value = decryptSecret(entry, ownerUser.id, entry.id, k);
  } catch {
    await auditVault(ownerUser, 'REVEAL_FAILED', `Dešifrování záznamu ${entry.id} selhalo.`, ip);
    throw new VaultError(500, 'Záznam se nepodařilo dešifrovat (klíč nebo data nesedí).');
  }
  await prisma.secretVaultEntry.update({
    where: { id: entry.id },
    data: { revealedAt: new Date(), revealCount: { increment: 1 } },
  }).catch(() => {});
  await auditVault(ownerUser, 'REVEAL', `Odhalení záznamu ${entry.id} „${entry.label}“.`, ip);
  return { id: entry.id, label: entry.label, category: entry.category, value };
}

export async function deleteSecret(ownerUser: any, id: string, ip?: string) {
  const prisma = db();
  const entry = await prisma.secretVaultEntry.findFirst({
    where: { id, ownerId: ownerUser.id, deletedAt: null }, select: { id: true, label: true },
  });
  if (!entry) throw new VaultError(404, 'Záznam nenalezen.');
  // Tvrdé smazání včetně šifrotextu: tajemství nemá zůstávat ani jako koš.
  await prisma.secretVaultEntry.delete({ where: { id: entry.id } });
  await auditVault(ownerUser, 'DELETE', `Smazání záznamu ${entry.id} „${entry.label}“.`, ip);
  return { success: true };
}

/**
 * Přesun hodnoty z .env do trezoru uvnitř serveru: hodnota se nikdy
 * nevypíše ani nevrátí, do auditu jde jen alias. Bootstrap tajemství
 * se nepřesouvají (bez nich trezor nejde otevřít).
 */
export async function migrateEnvSecretToVault(
  alias: string, actor: { id?: string; email?: string }, ip?: string,
): Promise<{ alias: string; migrated: boolean; reason?: string }> {
  const expected = findExpectedSecret(alias);
  if (!expected) throw new VaultError(400, 'Neznámý alias tajemství.');
  if (expected.bootstrap) {
    return { alias: expected.alias, migrated: false, reason: 'Bootstrap tajemství musí zůstat v serverovém .env.' };
  }
  const prisma = db();
  const owner = await findOwner(prisma);
  const existing = await prisma.secretVaultEntry.findMany({
    where: { ownerId: owner.id, deletedAt: null }, select: { alias: true, label: true },
  });
  if (existing.some((e: any) => (e.alias || e.label || '').trim().toUpperCase() === expected.alias)) {
    return { alias: expected.alias, migrated: false, reason: 'V trezoru už záznam s tímto aliasem je.' };
  }
  const value = expected.envVars.map((name) => process.env[name]?.trim()).find(Boolean);
  if (!value) return { alias: expected.alias, migrated: false, reason: 'V .env hodnota není, není co přesunout.' };
  await depositSecret(
    { label: expected.alias, category: expected.category, value },
    { id: actor.id, email: actor.email, via: 'owner-migrate-env' }, ip,
  );
  await auditVault(actor, 'MIGRATE_ENV', `Přesun ${expected.alias} z .env do trezoru (bez hodnoty).`, ip);
  return { alias: expected.alias, migrated: true };
}
