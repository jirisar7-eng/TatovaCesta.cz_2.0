import crypto from 'node:crypto';

// Idempotence CoParent zápisů proti dvojímu odeslání a souběhu
// (20. 12. 2026). Stejný vzor jako ruční předání: obsahový SHA-256
// dedupeKey s unikátním indexem v DB, ne jen findFirst v aplikaci.
// Existující řádky mají dedupeKey NULL (unique NULL neblokuje),
// nové zápisy klíč vždy nastaví. Normalizace: trim, malá písmena,
// sjednocení mezer — „Jan  Novák“ a „jan novák“ je totéž dítě.

export function normalizeDedupeText(value: unknown): string {
  return String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function coparentDedupeKey(parts: Array<string | number | null | undefined>): string {
  return crypto.createHash('sha256')
    .update(parts.map((p) => (p === null || p === undefined ? '' : String(p))).join('|'))
    .digest('hex');
}

export function childDedupeKey(
  spaceId: string, firstName: string, lastName: string, birthDate?: string | null,
): string {
  return coparentDedupeKey([
    'child', spaceId,
    normalizeDedupeText(firstName), normalizeDedupeText(lastName),
    birthDate || '',
  ]);
}

export function eventDedupeKey(
  spaceId: string, title: string, startDate: Date, endDate?: Date | null, category?: string,
): string {
  return coparentDedupeKey([
    'event', spaceId, normalizeDedupeText(title),
    startDate.toISOString(), endDate ? endDate.toISOString() : '', category || '',
  ]);
}

export function dailyUpdateDedupeKey(
  spaceId: string, childId: string, date: Date,
  mood: string, healthNotes?: string | null, schoolNotes?: string | null,
): string {
  return coparentDedupeKey([
    'daily', spaceId, childId, date.toISOString(), mood,
    normalizeDedupeText(healthNotes), normalizeDedupeText(schoolNotes),
  ]);
}

export function handoverDedupeKey(
  spaceId: string, scheduledAt: Date, location: string, status: string,
): string {
  // Shodné s dosavadním ručním předáním v coparentSharing, aby
  // generované předání z rozsudku a ruční záznam kolidovaly v DB.
  return crypto.createHash('sha256')
    .update(`${spaceId}|${scheduledAt.toISOString()}|${location}|${status}`)
    .digest('hex');
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === 'P2002';
}
