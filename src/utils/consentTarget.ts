// Cíl zápisu souhlasu (P0 směna 18. 12. 2026).
// Dřív šlo poslat cizí userId v těle požadavku — i bez přihlášení —
// a server zapsal souhlas/podepsání za jiného člověka.
// Pravidlo: zapisuje se vždy za přihlášeného; cizí userId smí použít
// jen ADMIN/SUPER_ADMIN. Bez přihlášení vrací null (volající rozhodne,
// jestli je anonymní zápis vůbec povolený, a pak použije guest id).
export function resolveConsentTargetUserId(
  user: { id?: string; role?: string } | undefined | null,
  requestedUserId: unknown,
): string | null {
  if (!user?.id) return null;
  if (
    typeof requestedUserId === 'string' &&
    requestedUserId &&
    requestedUserId !== user.id &&
    (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')
  ) {
    return requestedUserId;
  }
  return user.id;
}
