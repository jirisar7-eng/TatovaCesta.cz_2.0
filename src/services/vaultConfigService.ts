// Backend si tajemství čte z trezoru majitele sám (19. 12. 2026).
// - Hodnota se nikdy nevrací přes API, do UI, logů ani auditu; ven jde
//   jen stav nastaveno/chybí a zdroj (trezor/.env).
// - Sofie (agentní token) trezor dál nečte: toto čtení je vnitřní
//   funkce serveru, žádný endpoint hodnotu nevydává.
// - Pořadí: trezor > .env (fallback/záloha). Bootstrap tajemství
//   (SECRET_VAULT_KEY, DATABASE_URL, JWT_SECRET…) zůstávají v .env.
// - loadVaultSecretsIntoEnv() při startu a každých 5 minut propíše
//   hodnoty z trezoru do process.env, takže i kód čtoucí jen .env
//   (AI poskytovatelé, e-Sbírka, OAuth…) dostane hodnotu z trezoru.
//   Moduly čtoucí env už při importu potřebují restart serveru.
import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import { decryptSecret, isVaultOwner, ownerAccountEmail, vaultKeyFromEnv } from './secretVaultCrypto';
import { EXPECTED_SECRETS, ExpectedSecret, VAULT_SECRETS, findExpectedSecret } from './secretCatalog';

export type SecretSource = 'vault' | 'env' | 'missing' | 'bootstrap-env' | 'bootstrap-missing';

export interface SecretCatalogStatus {
  alias: string;
  purpose: string;
  category: string;
  bootstrap: boolean;
  optional: boolean;
  note?: string;
  source: SecretSource;
  inVault: boolean;
  inEnv: boolean;
  lastUsedAt: string | null;
  lastVerifiedAt: string | null;
  updatedAt: string | null;
}

const CACHE_TTL_MS = 60 * 1000;
const cache = new Map<string, { value: string | null; at: number }>();
const loadedFromVault = new Set<string>();

export function resolveFromSources(
  vaultValue: string | null, env: NodeJS.ProcessEnv, envVars: string[],
): { value: string | null; source: 'vault' | 'env' | 'missing' } {
  if (vaultValue) return { value: vaultValue, source: 'vault' };
  for (const name of envVars) {
    const value = env[name]?.trim();
    if (value) return { value, source: 'env' };
  }
  return { value: null, source: 'missing' };
}

async function findVaultEntry(alias: string): Promise<any | null> {
  if (!isPrismaAvailable() || !vaultKeyFromEnv()) return null;
  const prisma = getPrismaClient() as any;
  const owner = await prisma.user.findUnique({ where: { email: ownerAccountEmail() } });
  if (!owner || !isVaultOwner(owner)) return null;
  const entries = await prisma.secretVaultEntry.findMany({
    where: { ownerId: owner.id, deletedAt: null },
    orderBy: { updatedAt: 'desc' },
  });
  return entries.find((e: any) => (e.alias || e.label || '').trim().toUpperCase() === alias) || null;
}

/** Vnitřní čtení pro backend. Nikdy nevolat z endpointu vracejícího hodnotu. */
export async function getVaultSecret(alias: string): Promise<string | null> {
  const expected = findExpectedSecret(alias);
  if (!expected || expected.bootstrap) return null;
  const hit = cache.get(expected.alias);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  let value: string | null = null;
  try {
    const entry = await findVaultEntry(expected.alias);
    const key = vaultKeyFromEnv();
    if (entry && key) {
      value = decryptSecret(entry, entry.ownerId, entry.id, key);
      const lastUsed = entry.lastUsedAt ? new Date(entry.lastUsedAt).getTime() : 0;
      if (Date.now() - lastUsed > 60 * 60 * 1000) {
        await (getPrismaClient() as any).secretVaultEntry.update({
          where: { id: entry.id }, data: { lastUsedAt: new Date() },
        }).catch(() => {});
      }
    }
  } catch {
    value = null; // fail-soft na .env fallback; hodnota se nikam neloguje
  }
  cache.set(expected.alias, { value, at: Date.now() });
  return value;
}

export async function resolveSecret(alias: string): Promise<{ value: string | null; source: 'vault' | 'env' | 'missing' }> {
  const expected = findExpectedSecret(alias);
  if (!expected) return { value: null, source: 'missing' };
  return resolveFromSources(await getVaultSecret(alias), process.env, expected.envVars);
}

export function clearVaultConfigCache() { cache.clear(); }

/** Propíše tajemství z trezoru do process.env (jen aliasy do logu). */
export async function loadVaultSecretsIntoEnv(): Promise<string[]> {
  clearVaultConfigCache();
  const loaded: string[] = [];
  for (const expected of VAULT_SECRETS) {
    const value = await getVaultSecret(expected.alias);
    if (value) {
      process.env[expected.envVars[0]] = value;
      loadedFromVault.add(expected.alias);
      loaded.push(expected.alias);
    }
  }
  if (loaded.length) {
    console.log(`[Trezor] Konfigurace načtena z trezoru: ${loaded.join(', ')}`);
  }
  return loaded;
}

export async function secretCatalogStatus(): Promise<SecretCatalogStatus[]> {
  let entries: any[] = [];
  try {
    if (isPrismaAvailable()) {
      const prisma = getPrismaClient() as any;
      const owner = await prisma.user.findUnique({ where: { email: ownerAccountEmail() } });
      if (owner && isVaultOwner(owner)) {
        entries = await prisma.secretVaultEntry.findMany({
          where: { ownerId: owner.id, deletedAt: null },
          select: { alias: true, label: true, lastUsedAt: true, lastVerifiedAt: true, updatedAt: true },
          orderBy: { updatedAt: 'desc' },
        });
      }
    }
  } catch { entries = []; }
  return EXPECTED_SECRETS.map((expected: ExpectedSecret) => {
    const entry = entries.find((e) => (e.alias || e.label || '').trim().toUpperCase() === expected.alias);
    const inVault = Boolean(entry);
    const inEnv = expected.envVars.some((name) => Boolean(process.env[name]?.trim()));
    const source: SecretSource = expected.bootstrap
      ? (inEnv ? 'bootstrap-env' : 'bootstrap-missing')
      : inVault ? 'vault' : inEnv ? 'env' : 'missing';
    return {
      alias: expected.alias, purpose: expected.purpose, category: expected.category,
      bootstrap: Boolean(expected.bootstrap), optional: Boolean(expected.optional),
      note: expected.note, source, inVault, inEnv,
      lastUsedAt: entry?.lastUsedAt ? new Date(entry.lastUsedAt).toISOString() : null,
      lastVerifiedAt: entry?.lastVerifiedAt ? new Date(entry.lastVerifiedAt).toISOString() : null,
      updatedAt: entry?.updatedAt ? new Date(entry.updatedAt).toISOString() : null,
    };
  });
}

export async function markSecretVerified(alias: string): Promise<void> {
  try {
    const entry = await findVaultEntry(alias.toUpperCase());
    if (entry) {
      await (getPrismaClient() as any).secretVaultEntry.update({
        where: { id: entry.id }, data: { lastVerifiedAt: new Date() },
      }).catch(() => {});
    }
  } catch {}
}
