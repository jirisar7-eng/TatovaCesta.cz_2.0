import crypto from 'crypto';
import { getPrismaClient, isPrismaAvailable } from '../db/prisma';

// Agentní přístup pro Muse dle RBAC (vlna D).
// Token patří konkrétnímu uživateli, nikdy není sdílený. Server vynucuje
// průnik scopes tokenu a role uživatele a každou akci audituje na člověka.
export const AGENT_SCOPES = ['content:read', 'content:write', 'users:read', 'users:write', 'forum:read', 'forum:write', 'tickets:read', 'tickets:write', 'settings:read', 'settings:write'] as const;
export type AgentScope = (typeof AGENT_SCOPES)[number];

// Kanonické role z enumu UserRoleType (EDITOR v enumu neexistuje, viz src/config/rbac.ts).
const WRITE_ROLES = ['CONTENT_MANAGER', 'LEGAL_EDITOR', 'ADMIN', 'SUPER_ADMIN'];

export function hashAgentToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createAgentToken(userId: string, name: string, scopes: string[], daysValid = 90) {
  if (!isPrismaAvailable()) throw new Error('DATABASE_UNAVAILABLE');
  if (!userId || typeof userId !== 'string') throw new Error('Chybí userId vlastníka tokenu.');
  const cleanName = String(name || 'Muse').trim().slice(0, 80) || 'Muse';
  const cleanScopes = [...new Set((Array.isArray(scopes) ? scopes : []).filter((s) => (AGENT_SCOPES as readonly string[]).includes(s)))];
  if (cleanScopes.length === 0) throw new Error('Token musí mít aspoň jeden platný scope.');
  const cleanDays = Math.min(365, Math.max(1, Math.floor(Number(daysValid)) || 90));
  const token = 'tmpr_' + crypto.randomBytes(32).toString('base64url');
  const record = await (getPrismaClient() as any).agentToken.create({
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
  if (!token || !isPrismaAvailable()) return null;
  const prisma = getPrismaClient() as any;
  const record = await prisma.agentToken.findUnique({ where: { tokenHash: hashAgentToken(token) } });
  if (!record || record.revokedAt || record.expiresAt < new Date()) return null;
  const user = await prisma.user.findUnique({ where: { id: record.userId } });
  if (!user || user.status !== 'ACTIVE') return null;
  await prisma.agentToken.update({ where: { id: record.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return { token: record, user };
}

export function agentCan(auth: { token: any; user: any }, scope: AgentScope): boolean {
  if (!auth.token.scopes?.includes(scope)) return false;
  const role = auth.user.role;
  if (scope === 'content:write' || scope === 'forum:write') return [...WRITE_ROLES, 'MODERATOR'].includes(role);
  if (scope === 'users:read' || scope === 'settings:read') return ['ADMIN', 'SUPER_ADMIN'].includes(role);
  if (scope === 'users:write' || scope === 'settings:write') return role === 'SUPER_ADMIN';
  if (scope === 'tickets:read' || scope === 'tickets:write') return ['VOLUNTEER', 'MODERATOR', 'ADMIN', 'SUPER_ADMIN'].includes(role);
  return true;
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
