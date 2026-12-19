// Kanonický katalog RBAC pro Táta má právo (sjednocení 18. 12. 2026).
// Jeden zdroj pravdy: role z enumu UserRoleType, aliasy z katalogu
// administrace a specializace dobrovolníků, které samy oprávnění nedávají.
export const RBAC_ROLES = [
  'USER', 'REGISTERED_USER', 'VERIFIED_USER', 'VOLUNTEER', 'VERIFIED_CONTRIBUTOR',
  'MODERATOR', 'LEGAL_EDITOR', 'CONTENT_MANAGER', 'SYSTEM_ADMIN', 'ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER',
] as const;
export type RbacRole = (typeof RBAC_ROLES)[number];

// Staré názvy z katalogu administrace -> kanonická role.
export const ROLE_ALIASES: Record<string, RbacRole> = {
  EDITOR: 'CONTENT_MANAGER',
  SYSTEM: 'SYSTEM_ADMIN',
  MENTOR: 'VOLUNTEER',
  EXPERT: 'VERIFIED_CONTRIBUTOR',
  LAWYER: 'LEGAL_EDITOR',
  PSYCHOLOGIST: 'VERIFIED_CONTRIBUTOR',
};

export function canonicalRole(role: string): RbacRole | null {
  if ((RBAC_ROLES as readonly string[]).includes(role)) return role as RbacRole;
  return ROLE_ALIASES[role] ?? null;
}

// Specializace dobrovolníků: oblast působení, ne oprávnění.
// Přístup vzniká až přidělením RBAC role po schválení.
export const VOLUNTEER_SPECIALIZATIONS = [
  'mentor', 'pravni-revize', 'psychologie', 'odborna-revize',
  'obsah-a-komunita', 'vyvoj-a-technologie', 'testovani', 'preklady',
] as const;

// Hierarchie rolí (19. 12. 2026): jediný zdroj pro backend i frontend.
// Vyšší role zahrnuje nižší — majitel (SUPER_ADMIN_OWNER) je nad
// SUPER_ADMIN a nesmí dostat 403 tam, kde stačí ADMIN/SUPER_ADMIN
// (e-Sbírka manuální sync majitele dřív odmítal přesným seznamem rolí).
// Neznámá role i neznámý požadavek = fail-closed (false / úroveň 0).
export const ROLE_LEVELS: Record<RbacRole, number> = {
  USER: 1,
  REGISTERED_USER: 1,
  VERIFIED_USER: 2,
  VOLUNTEER: 3,
  VERIFIED_CONTRIBUTOR: 3,
  MODERATOR: 4,
  LEGAL_EDITOR: 4,
  CONTENT_MANAGER: 4,
  SYSTEM_ADMIN: 5,
  ADMIN: 5,
  SUPER_ADMIN: 6,
  SUPER_ADMIN_OWNER: 7,
};

export function roleLevel(role: unknown): number {
  const canonical = typeof role === 'string' ? canonicalRole(role) : null;
  return canonical ? ROLE_LEVELS[canonical] : 0;
}

/** Má role aspoň úroveň požadované? (majitel projde vším pod sebou) */
export function roleAtLeast(role: unknown, required: unknown): boolean {
  const canonicalRequired = typeof required === 'string' ? canonicalRole(required) : null;
  if (!canonicalRequired) return false;
  return roleLevel(role) >= ROLE_LEVELS[canonicalRequired];
}
