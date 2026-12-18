// Validace vstupů agentního API (P0 směna 18. 12. 2026).
// Dřív: libovolný řetězec jako role/stav tiketu/klíč nastavení,
// Boolean('false') === true publikovalo obsah a chybějící záznam
// shodil handler bez odpovědi.
import { RBAC_ROLES } from '../config/rbac';

export const TICKET_STATUSES = ['open', 'in_progress', 'resolved', 'closed'] as const;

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
  if (value === 'experimental.approved_users') return false;
  return !/(secret|token|password|passwd|api[_-]?key|private[_-]?key|credential)/i.test(value);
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
