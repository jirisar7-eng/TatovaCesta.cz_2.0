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

// Výdaj: stejný autor, název, částka a měna do dvou minut od
// předchozího záznamu = dvojí odeslání. Rozhoduje klouzavé okno nad
// skutečným createdAt, ne pevný časový bucket: záznamy těsně před a
// po hranici bucketu jsou pořád duplicita. Obsahový klíč bez času
// serializuje souběžné pokusy advisory lockem v transakci; bucketový
// dedupeKey zůstává jen jako druhá unikátní pojistka v DB.
export const EXPENSE_DEDUPE_WINDOW_MS = 2 * 60 * 1000;

export function expenseContentKey(
  spaceId: string, createdBy: string, title: string,
  amount: number, currency: string,
): string {
  return coparentDedupeKey([
    'expense-content', spaceId, createdBy, normalizeDedupeText(title),
    Number(amount).toFixed(2), String(currency || 'CZK').toUpperCase(),
  ]);
}

export function expenseDedupeKey(
  spaceId: string, createdBy: string, title: string,
  amount: number, currency: string, now: Date = new Date(),
): string {
  const bucket = Math.floor(now.getTime() / EXPENSE_DEDUPE_WINDOW_MS);
  return coparentDedupeKey([
    expenseContentKey(spaceId, createdBy, title, amount, currency), bucket,
  ]);
}

/** Hranice klouzavého okna: přesně po 2 minutách už nový výdaj projde. */
export function expenseDuplicateCutoff(now: Date): Date {
  return new Date(now.getTime() - EXPENSE_DEDUPE_WINDOW_MS);
}

export function isExpenseWithinDedupeWindow(createdAt: Date, now: Date): boolean {
  return createdAt.getTime() > expenseDuplicateCutoff(now).getTime();
}

export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string } | null)?.code === 'P2002';
}
