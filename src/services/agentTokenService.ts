import crypto from 'crypto';
import { getPrismaClient, isPrismaAvailable } from '../db/prisma';

// Agentní přístup pro Muse dle RBAC (vlna D).
// Token patří konkrétnímu uživateli, nikdy není sdílený. Server vynucuje
// průnik scopes tokenu a role uživatele a každou akci audituje na člověka.
export const AGENT_SCOPES = ['content:read', 'content:write', 'users:read', 'users:write', 'forum:read', 'forum:write', 'tickets:read', 'tickets:write', 'settings:read', 'settings:write', 'audits:read', 'audits:write', 'qa:read', 'qa:write', 'chat:read', 'chat:answer', 'vault:write', 'analytics:read', 'operations:read', 'operations:write', 'ai:read', 'ai:write', 'compliance:read', 'compliance:write', 'infrastructure:read', 'moderation:read', 'moderation:write', 'team:read', 'team:write'] as const;
export type AgentScope = (typeof AGENT_SCOPES)[number];

// Průnik scopes a RBAC: explicitní matice rolí pro každý scope, výchozí
// je zákaz (neznámý scope i neznámá role = false). Dřív content:read a
// forum:read prošly každé roli včetně USER (i nepublikovaný obsah) a
// MODERATOR směl přes content:write publikovat články a stránky.
export const AGENT_SCOPE_ROLES: Record<AgentScope, readonly string[]> = {
  'content:read': ['VOLUNTEER', 'VERIFIED_CONTRIBUTOR', 'MODERATOR', 'LEGAL_EDITOR', 'CONTENT_MANAGER', 'SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'content:write': ['CONTENT_MANAGER', 'LEGAL_EDITOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'forum:read': ['VOLUNTEER', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'forum:write': ['MODERATOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'tickets:read': ['VOLUNTEER', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'tickets:write': ['VOLUNTEER', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'users:read': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'users:write': ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'settings:read': ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'settings:write': ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  // Audit/QA/release gate: čtení jako session requireRole('ADMIN')
  // (hierarchie 5 = SYSTEM_ADMIN/ADMIN/SUPER_ADMIN), zápis (sync auditů,
  // spuštění QA) užší jen ADMIN/SUPER_ADMIN. Dobrovolník ani moderátor
  // se k auditům přes token nedostane, i kdyby scope na tokenu měl.
  'audits:read': ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'audits:write': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'qa:read': ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'qa:write': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  // Fronta dotazů pro Sofii: dotazy návštěvníků mohou obsahovat osobní
  // údaje, proto jen ADMIN/SUPER_ADMIN (profil Sofie), ne dobrovolníci.
  'chat:read': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'chat:answer': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  // Trezor majitele: agent smí jen zapisovat (Sofie ukládá tajemství
  // pro Jiřího), číst smí výhradně majitel přes vlastní session.
  'vault:write': ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  // Doplnění napojení Sofie na celou administraci (19. 12. 2026).
  // Každá oblast má vlastní scope, aby token nešel použít plošně jen
  // proto, že existuje; zápisy do provozu/AI jen SUPER_ADMIN(+OWNER).
  'analytics:read': ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'operations:read': ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'operations:write': ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'ai:read': ['SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'ai:write': ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'compliance:read': ['LEGAL_EDITOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'compliance:write': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  // Infrastruktura jen čtení stavu bez tajemství; zápisy (schránky,
  // DNS, GitHub push, server) zůstávají člověku v session/Cockpitu.
  'infrastructure:read': ['SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'moderation:read': ['MODERATOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'moderation:write': ['MODERATOR', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'team:read': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
  'team:write': ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER'],
};

export function hashAgentToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createAgentToken(userId: string, name: string, scopes: string[], daysValid = 90) {
  if (!isPrismaAvailable()) throw new Error('DATABASE_UNAVAILABLE');
  if (!userId || typeof userId !== 'string') throw new Error('Chybí userId vlastníka tokenu.');
  const cleanName = String(name || 'Muse').trim().slice(0, 80) || 'Muse';
  const cleanScopes = [...new Set((Array.isArray(scopes) ? scopes : []).filter((s) => (AGENT_SCOPES as readonly string[]).includes(s)))] as AgentScope[];
  if (cleanScopes.length === 0) throw new Error('Token musí mít aspoň jeden platný scope.');
  const prisma = getPrismaClient() as any;
  // Fail-closed už při vydání: vlastník musí existovat a být ACTIVE
  // (AgentToken nemá FK na User, osiřelý token by jinak vznikl tiše)
  // a každý scope musí role vlastníka dovolovat. Průnik se dál vynucuje
  // i při každém použití (agentCan), takže snížení role token okamžitě
  // zúží; vydání nad rámec role ale nemá vzniknout vůbec.
  const owner = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true, status: true } });
  if (!owner) throw new Error('Vlastník tokenu neexistuje.');
  if (owner.status !== 'ACTIVE') throw new Error('Vlastník tokenu není aktivní účet.');
  const forbidden = cleanScopes.filter((scope) => !AGENT_SCOPE_ROLES[scope].includes(owner.role));
  if (forbidden.length > 0) {
    throw new Error(`Role ${owner.role} nedovoluje scopes: ${forbidden.join(', ')}.`);
  }
  // Jedno aktivní jméno tokenu na člověka: dvě aktivní identity se
  // stejným jménem by v auditu nešly rozlišit. Starý token nejdřív
  // zrušit, nebo nový pojmenovat jinak (např. podle klienta/úkolu).
  const duplicate = await prisma.agentToken.findFirst({
    where: { userId, name: cleanName, revokedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true },
  });
  if (duplicate) throw new Error(`Uživatel už má aktivní token se jménem „${cleanName}“. Nejdřív ho zrušte, nebo zvolte jiné jméno.`);
  const cleanDays = Math.min(365, Math.max(1, Math.floor(Number(daysValid)) || 90));
  const token = 'tmpr_' + crypto.randomBytes(32).toString('base64url');
  const record = await prisma.agentToken.create({
    data: {
      userId,
      name: cleanName,
      tokenHash: hashAgentToken(token),
      scopes: cleanScopes,
      expiresAt: new Date(Date.now() + cleanDays * 24 * 60 * 60 * 1000),
    },
  });
  // Token se vrací jen jednou při vytvoření, v DB je jen jeho hash.
  return { id: record.id, token, scopes: cleanScopes, expiresAt: record.expiresAt };
}

export async function revokeAgentToken(id: string) {
  if (!isPrismaAvailable()) throw new Error('DATABASE_UNAVAILABLE');
  await (getPrismaClient() as any).agentToken.update({ where: { id }, data: { revokedAt: new Date() } });
  return { success: true };
}

export async function authenticateAgentToken(token: string) {
  if (!token || typeof token !== 'string' || !isPrismaAvailable()) return null;
  try {
    const prisma = getPrismaClient() as any;
    const record = await prisma.agentToken.findUnique({ where: { tokenHash: hashAgentToken(token) } });
    if (!record || record.revokedAt || !(record.expiresAt > new Date())) return null;
    const user = await prisma.user.findUnique({ where: { id: record.userId } });
    if (!user || user.status !== 'ACTIVE') return null;
    await prisma.agentToken.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
    return { token: record, user };
  } catch {
    // Fail-closed: chyba DB při ověření = neplatný token, ne 500/průchod.
    return null;
  }
}

export function agentCan(auth: { token: any; user: any }, scope: AgentScope): boolean {
  if (!Array.isArray(auth?.token?.scopes) || !auth.token.scopes.includes(scope)) return false;
  const roles = AGENT_SCOPE_ROLES[scope];
  if (!roles) return false;
  return roles.includes(auth.user?.role);
}

export async function auditAgentAction(auth: { token: any; user: any }, action: string, details: string) {
  if (!isPrismaAvailable()) return;
  try {
    await (getPrismaClient() as any).auditLog.create({
      data: {
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: 'AGENT_' + action,
        module: 'AGENT_TOKEN',
        details: `Token ${auth.token.id} (${auth.token.name}): ${details}`,
      },
    });
  } catch {}
}

// Audit správy tokenů session adminem (vytvoření/zrušení). Bez něj šlo
// token založit i zrušit bez stopy v audit logu.
export async function auditAgentTokenManagement(actor: { id?: string; email?: string } | null | undefined, action: string, details: string) {
  if (!isPrismaAvailable()) return;
  try {
    await (getPrismaClient() as any).auditLog.create({
      data: {
        userId: actor?.id,
        userEmail: actor?.email,
        action: 'AGENT_TOKEN_' + action,
        module: 'AGENT_TOKEN',
        details,
      },
    });
  } catch {}
}

// Efektivní scopes = průnik scopes tokenu a role (pro /agent/me, aby
// agent viděl, co mu server skutečně dovolí, ne jen co je na tokenu).
export function effectiveAgentScopes(auth: { token: any; user: any }): AgentScope[] {
  return AGENT_SCOPES.filter((scope) => agentCan(auth, scope));
}
