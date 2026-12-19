import type { User } from '../../../types';

export const ROLE_LABELS: Record<string, string> = {
  USER: 'Uživatel', REGISTERED_USER: 'Registrovaný uživatel', VERIFIED_USER: 'Ověřený uživatel',
  VOLUNTEER: 'Dobrovolník', VERIFIED_CONTRIBUTOR: 'Ověřený přispěvatel', MODERATOR: 'Moderátor',
  LEGAL_EDITOR: 'Právní editor', CONTENT_MANAGER: 'Správce obsahu', SYSTEM_ADMIN: 'Systémový administrátor',
  ADMIN: 'Administrátor', SUPER_ADMIN: 'Super administrátor', SUPER_ADMIN_OWNER: 'Majitel (super administrátor)',
};
export const roleLabel = (role: string) => ROLE_LABELS[role] || role;

/** Odkaz na trezor tajemství v profilu vidí jen majitel; server přístup dál ověřuje. */
export const canSeeVaultLink = (user: Pick<User, 'role'>) => user.role === 'SUPER_ADMIN_OWNER';
export const VAULT_PROFILE_LINK = '/administrace/trezor';

export interface CompletenessItem { key: string; label: string; done: boolean; tab: string }
export function profileCompleteness(user: User, form?: { name?: string; phone?: string; city?: string; address?: string }): { percent: number; items: CompletenessItem[] } {
  const p = user.profile;
  const items: CompletenessItem[] = [
    { key: 'name', label: 'Jméno', done: Boolean((form?.name ?? user.name)?.trim()), tab: 'profile' },
    { key: 'email', label: 'E-mail', done: Boolean(user.email?.trim()), tab: 'profile' },
    { key: 'phone', label: 'Telefon', done: Boolean((form?.phone ?? user.phone ?? p?.phone)?.trim()), tab: 'profile' },
    { key: 'address', label: 'Adresa pro dokumenty', done: Boolean((form?.address ?? p?.address)?.trim() && (form?.city ?? p?.city)?.trim()), tab: 'profile' },
    { key: 'avatar', label: 'Avatar', done: Boolean(user.avatar?.trim()), tab: 'profile' },
  ];
  const done = items.filter(i => i.done).length;
  return { percent: Math.round((done / items.length) * 100), items };
}

export interface SecurityItem { key: string; label: string; done: boolean; hint: string; tab: string }
export function securityChecklist(input: { totpEnabled?: boolean; passkeyCount: number; linkedCount: number; phone?: string }): { percent: number; items: SecurityItem[] } {
  const items: SecurityItem[] = [
    { key: '2fa', label: 'Dvoufázové ověření (2FA)', done: Boolean(input.totpEnabled), hint: input.totpEnabled ? 'Zapnuté' : 'Doporučujeme zapnout', tab: 'security' },
    { key: 'passkey', label: 'Bezpečnostní klíč (Passkey)', done: input.passkeyCount > 0, hint: input.passkeyCount > 0 ? `${input.passkeyCount} zaregistrovaný` : 'Žádný klíč', tab: 'passkeys' },
    { key: 'oauth', label: 'Propojený Google/Microsoft účet', done: input.linkedCount > 0, hint: input.linkedCount > 0 ? `${input.linkedCount} propojený` : 'Nepropojeno', tab: 'social' },
    { key: 'phone', label: 'Telefon pro obnovu přístupu', done: Boolean(input.phone?.trim()), hint: input.phone?.trim() ? 'Vyplněný' : 'Nevyplněný', tab: 'profile' },
  ];
  const done = items.filter(i => i.done).length;
  return { percent: Math.round((done / items.length) * 100), items };
}

export function passwordStrength(pw: string): { score: number; label: string; checks: { label: string; done: boolean }[] } {
  const checks = [
    { label: 'Alespoň 8 znaků', done: pw.length >= 8 },
    { label: 'Malé i velké písmeno', done: /[a-záčďéěíňóřšťúůýž]/.test(pw) && /[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(pw) },
    { label: 'Číslice', done: /\d/.test(pw) },
    { label: 'Speciální znak', done: /[^A-Za-z0-9áčďéěíňóřšťúůýžÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(pw) },
    { label: 'Alespoň 12 znaků', done: pw.length >= 12 },
  ];
  const score = checks.filter(c => c.done).length;
  const label = !pw ? '' : score <= 2 ? 'Slabé' : score === 3 ? 'Střední' : score === 4 ? 'Silné' : 'Velmi silné';
  return { score, label, checks };
}

export const isDirtyProfile = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  Object.keys(a).some(k => String(a[k] ?? '') !== String(b[k] ?? ''));
