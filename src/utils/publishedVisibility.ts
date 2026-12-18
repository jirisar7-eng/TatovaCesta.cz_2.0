// Viditelnost nepublikovaného obsahu (P0 směna 18. 12. 2026).
// Veřejné CMS endpointy vracely i stránky/články s published=false,
// takže odpublikování nemělo účinek. Admin vidí vše (správa draftů),
// ostatní jen publikované. Chybějící published = historicky publikované.
const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'SYSTEM_ADMIN', 'CONTENT_MANAGER', 'LEGAL_EDITOR'];

export function canSeeUnpublished(user: { role?: string } | undefined | null): boolean {
  return !!user?.role && ADMIN_ROLES.includes(user.role);
}

export function filterPublished<T extends { published?: boolean }>(
  items: T[],
  user: { role?: string } | undefined | null,
): T[] {
  if (canSeeUnpublished(user)) return items;
  return items.filter((i) => i.published !== false);
}

export function isVisiblePublished(
  item: { published?: boolean } | null | undefined,
  user: { role?: string } | undefined | null,
): boolean {
  if (!item) return false;
  return item.published !== false || canSeeUnpublished(user);
}
