// Jediný zdroj pravdy pro role, které bez aktivního 2FA nesmí do správy.
// Majitel (SUPER_ADMIN_OWNER) je v seznamu první: trezor tajemství na něm stojí.
export const ROLES_REQUIRING_MFA = [
  'SUPER_ADMIN_OWNER',
  'SUPER_ADMIN',
  'SYSTEM_ADMIN',
  'CONTENT_MANAGER',
  'LEGAL_EDITOR',
  'MODERATOR',
  'ADMIN',
] as const;

export function roleRequiresMfa(role: string | null | undefined): boolean {
  return !!role && (ROLES_REQUIRING_MFA as readonly string[]).includes(role);
}

// Přesný allowlist cest, kam smí administrátor bez aktivního 2FA, aby si ho
// mohl zapnout. Dřívější regex pouštěl cokoli obsahující /profile nebo /me.
const MFA_SETUP_ROUTES = new Set([
  'GET /api/auth/me',
  'GET /api/users/me',
  'GET /api/profile',
  'GET /api/auth/accounts',
  'GET /api/auth/passkey/list',
  'GET /api/auth/2fa/status',
  'POST /api/auth/2fa/generate',
  'POST /api/auth/2fa/enable',
  'POST /api/auth/2fa/cancel',
  'POST /api/auth/logout',
]);

export function isMfaSetupRoute(method: string, path: string): boolean {
  return MFA_SETUP_ROUTES.has(`${method.toUpperCase()} ${path}`);
}
