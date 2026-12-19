// Peníze: Decimal příprava (audit DB 19. 12. 2026). Float sloupce zůstávají
// pro kompatibilitu, nové Decimal sloupce se plní dual-write zaokrouhleně
// na 2 desetinná místa; přepnutí čtení až po ověření shody na kopii DB.
export function moneyDecimal(value: unknown): string | null {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
}
