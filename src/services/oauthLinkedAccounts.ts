export type OAuthProvider = 'google' | 'microsoft';

export interface LinkedAccountView { provider: OAuthProvider; email: string }

export const oauthIdField = (provider: OAuthProvider) => provider === 'google' ? 'googleId' : 'microsoftId';
export const oauthEmailField = (provider: OAuthProvider) => provider === 'google' ? 'googleEmail' : 'microsoftEmail';

/** Trvalý zdroj pravdy je User.googleId/microsoftId (+ e-mail), dbStore je jen fallback. */
export function linkedAccountsFromSources(user: any, dbAccounts: any[] = []): LinkedAccountView[] {
  const result = new Map<OAuthProvider, LinkedAccountView>();
  for (const provider of ['google', 'microsoft'] as OAuthProvider[]) {
    if (user?.[oauthIdField(provider)]) {
      result.set(provider, { provider, email: user[oauthEmailField(provider)] || user.email || 'Propojeno' });
    }
  }
  for (const account of dbAccounts) {
    if ((account.provider === 'google' || account.provider === 'microsoft') && !result.has(account.provider)) {
      result.set(account.provider, { provider: account.provider, email: account.email || user?.email || 'Propojeno' });
    }
  }
  return [...result.values()];
}

export function parseOAuthLinkCookie(value: unknown, provider: OAuthProvider): string | null {
  if (typeof value !== 'string') return null;
  const prefix = `${provider}:`;
  return value.startsWith(prefix) && value.length > prefix.length ? value.slice(prefix.length) : null;
}
