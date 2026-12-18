// Validace vstupů agentního API (P0 směna 18. 12. 2026).
// Dřív: libovolný řetězec jako role/stav tiketu/klíč nastavení,
// Boolean('false') === true publikovalo obsah a chybějící záznam
// shodil handler bez odpovědi.
import { RBAC_ROLES } from '../config/rbac';

export const TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;
export const TICKET_PRIORITIES = ['low', 'normal', 'high'] as const;

export function isValidTicketPriority(value: unknown): boolean {
  return typeof value === 'string' && (TICKET_PRIORITIES as readonly string[]).includes(value);
}

// Slug článku: jen malá písmena, číslice a pomlčky, žádná cesta ani tečky.
export function isValidSlug(value: unknown): boolean {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,199}$/.test(value);
}

// Klíč nastavení, jehož hodnota se přes agentní API nikdy nevrací ani
// nemění: tajemství a seznam schválených uživatelů laboratoře.
export function isSecretSettingKey(value: unknown): boolean {
  if (typeof value !== 'string') return true;
  if (value === 'experimental.approved_users') return true;
  return /(secret|token|password|passwd|api[_-]?key|private[_-]?key|credential)/i.test(value);
}

export function redactSetting(row: { key: string; value?: string; category?: string; updatedAt?: unknown }) {
  const secret = isSecretSettingKey(row.key);
  return {
    key: row.key,
    value: secret ? null : (row.value ?? null),
    redacted: secret,
    category: row.category ?? 'system',
    updatedAt: row.updatedAt ?? null,
  };
}

// Dobrovolník smí přes agentní API pracovat jen s tikety bez řešitele
// nebo přiřazenými sobě; ostatní role dle matice vidí všechny.
export function volunteerCanAccessTicket(role: unknown, userId: unknown, ticket: { assignedToId?: string | null } | null | undefined): boolean {
  if (role !== 'VOLUNTEER') return true;
  if (!ticket) return false;
  return !ticket.assignedToId || ticket.assignedToId === userId;
}

export function isValidRole(value: unknown): boolean {
  return typeof value === 'string' && (RBAC_ROLES as readonly string[]).includes(value);
}

export function isValidTicketStatus(value: unknown): boolean {
  return typeof value === 'string' && (TICKET_STATUSES as readonly string[]).includes(value);
}

// Klíč nastavení: jen bezpečný tvar a nikdy tajemství ani seznam
// schválených uživatelů experimentální laboratoře (privilege boundary).
export function isValidSettingKey(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(value)) return false;
  return !isSecretSettingKey(value);
}

// Pole obsahu: string s limitem, jinak undefined = neplatné.
export function validStringField(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string' || value.length > maxLength) return undefined;
  return value;
}

export function validBooleanField(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

export function clampDaysValid(value: unknown): number {
  const n = typeof value === 'number' ? Math.floor(value) : NaN;
  if (!Number.isFinite(n)) return 90;
  return Math.min(365, Math.max(1, n));
}
