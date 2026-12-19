// Kanonické OAuth callbacky. Google i Microsoft vyžadují přesnou shodu
// redirect_uri s hodnotou registrovanou v jejich konzoli, proto se nesmí
// odvozovat z hlavičky Host (www vs. bez www, proxy, dev doména).
export type OAuthProvider = 'google' | 'microsoft';

export function oauthRedirectUri(provider: OAuthProvider, env: NodeJS.ProcessEnv = process.env): string {
  const explicit = provider === 'google' ? env.GOOGLE_REDIRECT_URI : env.MICROSOFT_REDIRECT_URI;
  if (explicit) return explicit.replace(/\/$/, '');
  const base = (env.PUBLIC_BASE_URL || 'https://tatovacesta.cz').replace(/\/$/, '');
  return `${base}/api/auth/${provider}/callback`;
}
