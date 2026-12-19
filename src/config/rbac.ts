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
