// Step-up ověření pro otevření trezoru (19. 12. 2026): čerstvý otisk /
// obličej / PIN zařízení (passkey userVerification required) nad rámec
// přihlášení a 2FA. Platnost 5 minut, jen pro trezor, vázané na účet
// majitele a konkrétní zařízení. Stav je v paměti serveru — restart
// trezor znovu zamkne, což je žádoucí. Nouzová cesta při ztrátě
// zařízení: heslo + TOTP kód (nikdy obejití bez ověření).
import crypto from 'crypto';

export const VAULT_STEP_UP_TTL_MS = 5 * 60 * 1000;
export const VAULT_STEP_UP_COOKIE = 'vault_stepup';

export interface VaultStepUpSession {
  userId: string;
  method: 'passkey' | 'totp-emergency';
  deviceName: string;
  credentialId?: string;
  createdAt: number;
  expiresAt: number;
}

export class VaultStepUpStore {
  private sessions = new Map<string, VaultStepUpSession>();

  create(input: Omit<VaultStepUpSession, 'createdAt' | 'expiresAt'>, now = Date.now()): { token: string; session: VaultStepUpSession } {
    const token = crypto.randomBytes(32).toString('base64url');
    const session: VaultStepUpSession = {
      ...input, createdAt: now, expiresAt: now + VAULT_STEP_UP_TTL_MS,
    };
    this.sessions.set(token, session);
    return { token, session };
  }

  verify(token: string | undefined, userId: string, now = Date.now()): VaultStepUpSession | null {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    if (session.expiresAt <= now || session.userId !== userId) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  revoke(token: string | undefined) {
    if (token) this.sessions.delete(token);
  }

  revokeAllForUser(userId: string) {
    for (const [token, session] of this.sessions) {
      if (session.userId === userId) this.sessions.delete(token);
    }
  }
}

export const vaultStepUpStore = new VaultStepUpStore();

export function stepUpCookieOptions() {
  return {
    httpOnly: true,
    secure: true,
    sameSite: (process.env.NODE_ENV === 'production' ? 'lax' : 'none') as any,
    signed: true,
    maxAge: VAULT_STEP_UP_TTL_MS,
    path: '/api/admin/secret-vault',
  };
}
