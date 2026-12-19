import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

// Session Cookie Options Helper - supports custom domain and secure options
export const cookieOptions = (role: string, customSameSite?: 'lax' | 'none' | 'strict') => {
  const maxAge = (role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'SUPER_ADMIN_OWNER' || role === 'SYSTEM_ADMIN')
    ? 2 * 60 * 60 * 1000 // 2 hodiny
    : 24 * 60 * 60 * 1000; // 24 hodin

  return {
    httpOnly: true,
    secure: true,
    sameSite: (customSameSite || (process.env.NODE_ENV === 'production' ? 'lax' : 'none')) as any,
    domain: process.env.COOKIE_DOMAIN || undefined,
    signed: true,
    maxAge,
    path: '/',
  };
};

// Rate limiter for login/register (max. 5 attempts / 15 minutes)
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { error: 'Neplatný e-mail nebo heslo.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for audit log (max. 60 requests per 15 minutes)
export const auditRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { error: 'Překročen limit pro zápis do audit logu.' },
  standardHeaders: true,
  legacyHeaders: false,
});


// Rate limiter pro veřejné zápisy bez přihlášení (formuláře, ankety,
// fórum, zájem o podporu). Bez něj šlo neomezeně spamovat DB i paměť.
export const publicWriteRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { error: 'Příliš mnoho požadavků. Zkuste to prosím za chvíli.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter pro 2FA: počítá jen neúspěšné pokusy, úspěšné nastavení
// ani ověření uživatele nezablokuje. Klíč je IP + účet, aby sdílená IP
// (domácnost, škola) nezamkla cizí účty.
export const mfaRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req: any) => `${ipKeyGenerator(req.ip || 'unknown')}:${req.user?.id || req.body?.mfaToken?.slice(-24) || 'anon'}`,
  message: { error: 'Příliš mnoho neúspěšných pokusů o ověření. Zkuste to prosím za 15 minut.' },
  standardHeaders: true,
  legacyHeaders: false,
});
