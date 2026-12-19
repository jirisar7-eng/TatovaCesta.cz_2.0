// Viditelnost nepublikovaného obsahu (P0 směna 18. 12. 2026).
// Veřejné CMS endpointy vracely i stránky/články s published=false,
// takže odpublikování nemělo účinek. Admin vidí vše (správa draftů),
// ostatní jen publikované. Chybějící published = historicky publikované.
const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN', 'CONTENT_MANAGER', 'LEGAL_EDITOR'];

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

// Stavové kolekce (studie, wiki, průvodci, videa, kvízy, memento):
// veřejnost vidí jen PUBLISHED, požadovaný ?status= se pro ni ignoruje,
// aby nešlo vyžádat koncepty ani archiv. Chybějící status = historicky
// publikované (stejná zásada jako u published).
export function publicStatusFilter(
  user: { role?: string } | undefined | null,
  requested: string | undefined,
): string | undefined {
  return canSeeUnpublished(user) ? requested : 'PUBLISHED';
}

export function isVisibleStatus(
  item: { status?: string } | null | undefined,
  user: { role?: string } | undefined | null,
): boolean {
  if (!item) return false;
  return !item.status || item.status === 'PUBLISHED' || canSeeUnpublished(user);
}

export function isVisiblePublished(
  item: { published?: boolean } | null | undefined,
  user: { role?: string } | undefined | null,
): boolean {
  if (!item) return false;
  return item.published !== false || canSeeUnpublished(user);
}
