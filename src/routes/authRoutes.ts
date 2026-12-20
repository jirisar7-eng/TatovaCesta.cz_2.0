import { getClearCookieOptions } from '../utils/cookieUtils';
import express from 'express';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { verify } from '@node-rs/argon2';
import { sendWelcomeEmail, sendPasswordResetEmail, sendAccountDeletedEmail, sendQuickCreateEmail } from '../services/emailService.ts';
import { getMailcowMailboxes, createMailcowMailbox, deleteMailcowMailbox, updateMailcowPassword, checkMailcowHealth, getMailcowDomains } from '../services/mailcowService.ts';
import { AuthService } from '../services/authService.ts';
import { TextService } from '../services/textService.ts';
import { ThemeService } from '../services/themeService.ts';
import { ModuleService } from '../services/moduleService.ts';
import { CmsService } from '../services/cmsService.ts';
import { StudyService } from '../services/studyService.ts';
import { MinioStorageService } from '../services/minioStorageService.ts';
import { ClamAvService } from '../services/clamAvService.ts';
import { ComplianceService } from '../services/complianceService.ts';
import { AuditService } from '../services/auditService.ts';
import { BrandingService } from '../services/brandingService.ts';
import { sanitizeSvg } from '../utils/svgSanitizer.ts';
import { SettingsService } from '../services/settingsService.ts';
import { seedDatabaseIfEmpty, ensureSuperAdminAccount } from '../services/seedService.ts';
import { ensureAcademyContentSeed } from '../services/academySeed.ts';
import { aiModelRegistry } from '../services/ai/aiModelRegistry.ts';
import { ensureAllModulePagesExist, convertAllPagesToPuck } from '../services/PageService.ts';
import { seedSystemTemplates } from '../services/templateService';
import { UserDataService } from '../services/userDataService.ts';
import { GithubPublisherService } from '../services/githubPublisherService.ts';
import { EsbirkaService } from '../services/EsbirkaService.ts';
import { EsbirkaScheduler } from '../services/esbirka/EsbirkaScheduler.ts';
import { EsbirkaLegalRepository } from '../services/esbirka/EsbirkaLegalRepository.ts';
import { subjektService } from '../services/subjektService.ts';
import { dbStore } from '../services/dbStore.ts';
import { StateAdminHubService } from '../services/stateAdmin/StateAdminHubService.ts';
import { OAuthService } from '../services/oauthService.ts';
import { generateAvatar, isGeneratedAvatar } from '../utils/avatarGenerator.ts';
import { oauthRedirectUri } from '../services/oauthRedirect.ts';
import { oauthEmailField, oauthIdField, parseOAuthLinkCookie, OAuthProvider } from '../services/oauthLinkedAccounts.ts';
import { ownerAccountEmail, ownerGoogleEmail, ownerMicrosoftEmail } from '../services/secretVaultCrypto.ts';
import { PasskeyService } from '../services/passkeyService.ts';
import { TotpService } from '../services/totpService.ts';
import { getDns, addDns, deleteDns } from '../controllers/dnsController.ts';
import { getPrismaClient, isPrismaAvailable, checkDatabaseReachable, markPrismaUnavailable, prisma, waitForDatabase } from '../db/prisma';
import { parseAuthToken, requireAuth, requireRole, requirePermission, AuthenticatedRequest } from '../middleware/authMiddleware';
import { sendHeartbeat, controlConfigured } from '../services/synthesisControlClient';
import { cookieOptions, authRateLimiter, auditRateLimiter } from './sharedServerHelpers';
import { safeLocalReturnUrl, escapeHtml, jsonForInlineScript } from '../utils/oauthPopupSecurity';
import { issueAuthToken, resetPasswordWithToken, verifyEmailWithToken } from '../services/authTokenService';
import { enqueueEmail } from '../services/outboxService';
import { hash } from '@node-rs/argon2';

const router = express.Router();


// Samoobsluzny reset hesla a overeni e-mailu pres jednorazovy token
// (hash v DB) a transactional outbox. Odpoved je vzdy stejna, aby
// neslo zjistit existenci uctu.
router.post('/api/auth/password-reset/request', authRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  try {
    if (email && isPrismaAvailable()) {
      const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } });
      if (user) {
        // Token a outbox zprava v jedne transakci: zadny platny token
        // bez odeslaneho odkazu ani odkaz na neexistujici token.
        await (prisma as any).$transaction(async (tx: any) => {
          const token = await issueAuthToken(user.id, 'PASSWORD_RESET', 60 * 60 * 1000, tx);
          const link = `https://tatovacesta.cz/reset-hesla?token=${encodeURIComponent(token)}`;
          await enqueueEmail({ to: user.email, subject: 'Reset hesla — Táta má právo',
            html: `<p>Dobrý den,</p><p>Heslo si nastavíte zde: <a href="${link}">${link}</a></p><p>Odkaz platí 1 hodinu. Pokud jste o reset nežádali, e-mail ignorujte.</p>`,
            text: `Dobrý den, heslo si nastavíte zde: ${link} Odkaz platí 1 hodinu.` }, tx);
        });
      }
    }
  } catch { /* stejna odpoved */ }
  return res.json({ ok: true, message: 'Pokud účet existuje, poslali jsme odkaz pro reset hesla.' });
});
router.post('/api/auth/password-reset/confirm', authRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  const password = String(req.body?.password || '');
  if (password.length < 8) return res.status(400).json({ error: 'Heslo musí mít minimálně 8 znaků.' });
  // Jedna transakce: spotreba tokenu + nove heslo + revokace relaci.
  const passwordHash = await hash(password);
  let userId: string | null;
  try {
    userId = await resetPasswordWithToken(String(req.body?.token || ''), passwordHash);
  } catch {
    return res.status(503).json({ error: 'Reset hesla se nepodařilo dokončit, zkuste to prosím znovu.' });
  }
  if (!userId) return res.status(400).json({ error: 'Odkaz je neplatný nebo vypršel.' });
  return res.json({ ok: true });
});
router.post('/api/auth/email-verify/request', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const userId = (req as any).user?.id;
  const user = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
  if (!user) return res.status(401).json({ error: 'Nejste přihlášeni.' });
  await (prisma as any).$transaction(async (tx: any) => {
    const token = await issueAuthToken(user.id, 'EMAIL_VERIFY', 24 * 60 * 60 * 1000, tx);
    const link = `https://tatovacesta.cz/overeni-emailu?token=${encodeURIComponent(token)}`;
    await enqueueEmail({ to: user.email, subject: 'Ověření e-mailu — Táta má právo',
      html: `<p>Dobrý den,</p><p>E-mail ověříte zde: <a href="${link}">${link}</a></p>`,
      text: `Dobrý den, e-mail ověříte zde: ${link}` }, tx);
  });
  return res.json({ ok: true });
});
router.post('/api/auth/email-verify/confirm', authRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  let userId: string | null;
  try {
    userId = await verifyEmailWithToken(String(req.body?.token || ''));
  } catch {
    return res.status(503).json({ error: 'Ověření e-mailu se nepodařilo dokončit, zkuste to prosím znovu.' });
  }
  if (!userId) return res.status(400).json({ error: 'Odkaz je neplatný nebo vypršel.' });
  return res.json({ ok: true });
});

router.post('/api/auth/login', authRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(401).json({ error: 'Neplatný e-mail nebo heslo.' });
    }
    const result = await AuthService.login(email, password);
    if (!result) {
      return res.status(401).json({ error: 'Neplatný e-mail nebo heslo.' });
    }

    if (result.mfaRequired && result.user) {
      if (req.session) {
        req.session.pendingMfaUserId = result.user.id;
      }
      res.cookie('pending_mfa_user', result.user.id, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        domain: process.env.COOKIE_DOMAIN || undefined,
        maxAge: 10 * 60 * 1000,
        path: '/',
      });
      return res.json({ mfaRequired: true, userId: result.user.id, mfaToken: result.mfaToken });
    }

    // Regenerate session if helper is present
    if (req.session && req.session.regenerate) {
      req.session.regenerate();
    }

    if (result.token && result.user) {
      res.cookie('token', result.token, cookieOptions(result.user.role));
      return res.json({ token: result.token, user: result.user });
    }

    res.status(401).json({ error: 'Neplatný e-mail nebo heslo.' });
  } catch (err: any) {
    if (err.message === 'DATABASE_UNAVAILABLE') {
      return res.status(503).json({ error: 'Databázová služba je dočasně nedostupná.' });
    }
    res.status(401).json({ error: err.message || 'Neplatný e-mail nebo heslo.' });
  }
});

router.post('/api/auth/register', authRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { name, email, password, profileData, childrenData, consents, gender, hasChildrenInitial } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'E-mail a heslo jsou povinné údaje.' });
    }

    const result = await AuthService.register(name, email, password, profileData, childrenData, gender, hasChildrenInitial);

    if (result.user) {
      sendWelcomeEmail(result.user.email, result.user.name).catch(console.error);

      // Record consents if provided
      if (Array.isArray(consents) && consents.length > 0) {
        for (const consent of consents) {
          if (consent.docKey) {
            try {
              await ComplianceService.recordConsent(
                result.user.id,
                consent.docKey,
                consent.docVersion || '1.0.0',
                'ACCEPTED',
                result.user.email,
                req.ip || '127.0.0.1'
              );
            } catch (cErr) {
              console.warn('Consent recording error during registration:', cErr);
            }
          }
        }
      }

      // Regenerate session if helper is present
      if (req.session && req.session.regenerate) {
        req.session.regenerate();
      }

      // Set cookie for logged in registered user
      res.cookie('token', result.token, cookieOptions(result.user.role));
      return res.json({ token: result.token, user: result.user });
    }
    res.status(400).json({ error: 'Registrace selhala.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Registrace selhala.' });
  }
});

router.get('/api/auth/me', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (req.user?.id) {
    try {
      const fullProfile = await UserDataService.getUserProfile(req.user.id);
      if (fullProfile) {
        return res.json({ user: { ...fullProfile.user, profile: fullProfile.profile } });
      }
    } catch (err) {
      console.warn('Error fetching full profile in /api/auth/me:', err);
    }
  }
  res.json({ user: req.user });
});


// ==========================================
// GOOGLE & MICROSOFT LOGIN ENDPOINTS
// ==========================================

// Helper to construct redirection targets inside popup or direct browser navigation
const respondWithPopupHtml = (res: any, data: any, customTargetUrl?: string) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  // Determine dynamic target URL
  let targetUrl = safeLocalReturnUrl(customTargetUrl, '/dashboard');
  if (!data.success) {
    targetUrl = '/login';
  } else if (data.mfaRequired && data.mfaToken) {
    targetUrl = `/login?mfa=true&token=${encodeURIComponent(data.mfaToken)}`;
  }

  const isSuccess = Boolean(data.success);
  const errorMessage = escapeHtml(data.error || 'Nastala neočekávaná chyba při ověřování přihlášení.');

  return res.send(`<!DOCTYPE html>
<html lang="cs">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${isSuccess ? 'Přihlášení dokončeno | Táta má právo' : 'Chyba přihlášení | Táta má právo'}</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      body { background-color: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 16px; }
      .card { background-color: #1e293b; border: 1px solid #334155; border-radius: 24px; padding: 36px 24px; max-width: 440px; width: 100%; text-align: center; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); }
      .icon-container { width: 64px; height: 64px; border-radius: 20px; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
      .icon-success { background-color: rgba(16, 185, 129, 0.15); border: 1px solid rgba(16, 185, 129, 0.3); color: #34d399; }
      .icon-error { background-color: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.3); color: #f87171; }
      h1 { font-size: 20px; font-weight: 700; margin-bottom: 8px; color: #ffffff; }
      p { font-size: 13px; line-height: 1.6; color: #94a3b8; margin-bottom: 24px; }
      .btn { display: inline-flex; align-items: center; justify-content: center; width: 100%; padding: 14px 20px; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 12px; transition: all 0.2s; cursor: pointer; }
      .btn-primary { background-color: #2563eb; color: #ffffff; box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3); }
      .btn-primary:hover { background-color: #1d4ed8; }
      .btn-danger { background-color: #dc2626; color: #ffffff; }
      .btn-danger:hover { background-color: #b91c1c; }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="icon-container ${isSuccess ? 'icon-success' : 'icon-error'}">
        ${isSuccess
          ? `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>`
          : `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
        }
      </div>

      <h1>${isSuccess ? 'Přihlášení dokončeno' : 'Přihlášení selhalo'}</h1>

      <p>
        ${isSuccess
          ? 'Probíhá automatické přesměrování do aplikace... Pokud se okno nezavře nebo nepřesměruje, klikněte na tlačítko níže.'
          : errorMessage
        }
      </p>

      <a id="btn-continue-to-app" href="${escapeHtml(targetUrl)}" class="btn ${isSuccess ? 'btn-primary' : 'btn-danger'}">
        ${isSuccess ? 'Pokračovat do aplikace' : 'Zpět na přihlášení'}
      </a>
    </div>

    <script>
      const authData = ${jsonForInlineScript({ type: 'OAUTH_AUTH_RESULT', ...data })};
      const redirectUrl = ${jsonForInlineScript(targetUrl)};

      // 1. If auth token is present, store it safely in localStorage
      if (authData.token) {
        try {
          localStorage.setItem('tatovacesta_auth_token', authData.token);
        } catch (e) {
          console.warn('LocalStorage error:', e);
        }
      }

      // 2. Notify opener window if popup was used
      let hasOpener = false;
      try {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(authData, window.location.origin);
          hasOpener = true;
          window.close();
        }
      } catch (e) {
        console.warn('Opener postMessage failed:', e);
      }

      // 3. If no opener (mobile device, direct redirection), redirect immediately to target URL
      if (!hasOpener) {
        window.location.replace(redirectUrl);
      } else {
        // Fallback for popups where window.close() was blocked by browser
        setTimeout(function() {
          window.location.replace(redirectUrl);
        }, 600);
      }
    </script>
  </body>
</html>`);
};


const oauthCookieOptions = { httpOnly: true, secure: true, sameSite: 'none' as const, signed: true, maxAge: 10 * 60 * 1000, path: '/' };

function beginOAuth(req: AuthenticatedRequest, res: any, provider: OAuthProvider, state: string, returnUrl: string, nonce: string): string | null {
  const linkRequested = req.query.link === '1' || req.query.link === 'true';
  if (linkRequested && !req.user) return 'Pro propojení účtu se nejdřív přihlaste.';
  res.cookie(`${provider}_oauth_state`, state, oauthCookieOptions);
  res.cookie(`${provider}_oauth_nonce`, nonce, oauthCookieOptions);
  res.cookie('oauth_return_url', returnUrl, oauthCookieOptions);
  if (linkRequested && req.user) res.cookie('oauth_link_user', `${provider}:${req.user.id}`, oauthCookieOptions);
  else res.clearCookie('oauth_link_user', { path: '/' });
  return null;
}

async function resolveOAuthLinkingUser(req: AuthenticatedRequest, provider: OAuthProvider, returnUrl: string) {
  const linkedUserId = parseOAuthLinkCookie(req.signedCookies.oauth_link_user, provider);
  if (!linkedUserId) {
    // Zpětná kompatibilita: starý odkaz z profilu bez link=1, ale jen z profilu.
    return req.user && returnUrl.startsWith('/portal/profil') ? req.user : null;
  }
  if (req.user && req.user.id !== linkedUserId) throw new Error('Přihlášený účet se během propojení změnil. Zkuste to prosím znovu.');
  const user = await AuthService.getUserById(linkedUserId);
  if (!user) throw new Error('Účet pro propojení nebyl nalezen. Přihlaste se prosím znovu.');
  return user;
}

async function linkOAuthAccount(user: any, provider: OAuthProvider, profile: any, cleanEmail: string) {
  const idField = oauthIdField(provider); const emailField = oauthEmailField(provider);
  if (isPrismaAvailable()) {
    const others = await prisma.user.findMany({ where: { OR: [{ [idField]: profile.providerAccountId }, { email: cleanEmail }] } as any });
    if (others.some((other: any) => other.id !== user.id)) throw new Error(`Tento ${provider === 'google' ? 'Google' : 'Microsoft'} účet již patří jinému uživatelskému profilu.`);
    // Chyba zápisu nesmí skončit falešným úspěchem.
    await prisma.user.update({ where: { id: user.id }, data: { [idField]: profile.providerAccountId, [emailField]: cleanEmail, ...(profile.avatar ? { avatar: profile.avatar } : {}) } as any });
  } else {
    const other = dbStore.users.find((u: any) => u.id !== user.id && (u[idField] === profile.providerAccountId || u.email.toLowerCase() === cleanEmail));
    if (other) throw new Error(`Tento ${provider === 'google' ? 'Google' : 'Microsoft'} účet již patří jinému uživatelskému profilu.`);
    const stored = dbStore.users.find((u: any) => u.id === user.id);
    if (stored) { stored[idField] = profile.providerAccountId; stored[emailField] = cleanEmail; if (profile.avatar) stored.avatar = profile.avatar; }
  }
  const existing = dbStore.accounts.find((a: any) => a.userId === user.id && a.provider === provider);
  if (existing) { existing.providerAccountId = profile.providerAccountId; existing.email = cleanEmail; }
  else dbStore.accounts.push({ id: 'acc-' + Date.now(), userId: user.id, provider, providerAccountId: profile.providerAccountId, email: cleanEmail });
}

router.get('/api/auth/google', async (req: AuthenticatedRequest, res) => {
  try {
    const redirectUri = oauthRedirectUri('google');
    const state = OAuthService.generateState();
    const nonce = OAuthService.generateState();
    const returnUrl = safeLocalReturnUrl(req.query.returnUrl || req.query.redirect, '/dashboard');

    const beginError = beginOAuth(req, res, 'google', state, returnUrl, nonce);
    if (beginError) return res.status(401).json({ error: beginError });

    const url = OAuthService.getGoogleAuthUrl(redirectUri, state, nonce);
    return res.redirect(url);
  } catch (err: any) {
    res.status(500).send(`Chyba při spuštění přihlášení přes Google: ${err.message}`);
  }
});

router.get('/api/auth/google/url', async (req: AuthenticatedRequest, res) => {
  try {
    const redirectUri = oauthRedirectUri('google');
    const state = OAuthService.generateState();
    const nonce = OAuthService.generateState();
    const returnUrl = safeLocalReturnUrl(req.query.returnUrl || req.query.redirect, '/dashboard');

    const beginError = beginOAuth(req, res, 'google', state, returnUrl, nonce);
    if (beginError) return res.status(401).json({ error: beginError });

    const url = OAuthService.getGoogleAuthUrl(redirectUri, state, nonce);
    res.json({ url });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Nelze vygenerovat autorizační URL pro Google.' });
  }
});

router.get('/api/auth/microsoft', async (req: AuthenticatedRequest, res) => {
  try {
    const redirectUri = oauthRedirectUri('microsoft');
    const state = OAuthService.generateState();
    const nonce = OAuthService.generateState();
    const returnUrl = safeLocalReturnUrl(req.query.returnUrl || req.query.redirect, '/dashboard');

    const beginError = beginOAuth(req, res, 'microsoft', state, returnUrl, nonce);
    if (beginError) return res.status(401).json({ error: beginError });

    const url = OAuthService.getMicrosoftAuthUrl(redirectUri, state, nonce);
    return res.redirect(url);
  } catch (err: any) {
    res.status(500).send(`Chyba při spuštění přihlášení přes Microsoft: ${err.message}`);
  }
});

router.get('/api/auth/microsoft/url', async (req: AuthenticatedRequest, res) => {
  try {
    const redirectUri = oauthRedirectUri('microsoft');
    const state = OAuthService.generateState();
    const nonce = OAuthService.generateState();
    const returnUrl = safeLocalReturnUrl(req.query.returnUrl || req.query.redirect, '/dashboard');

    const beginError = beginOAuth(req, res, 'microsoft', state, returnUrl, nonce);
    if (beginError) return res.status(401).json({ error: beginError });

    const url = OAuthService.getMicrosoftAuthUrl(redirectUri, state, nonce);
    res.json({ url });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Nelze vygenerovat autorizační URL pro Microsoft.' });
  }
});

router.get(['/api/auth/google/callback', '/api/auth/callback/google'], async (req: AuthenticatedRequest, res) => {
  const returnUrl = safeLocalReturnUrl(req.signedCookies.oauth_return_url || req.query.returnUrl, '/portal');
  res.clearCookie('oauth_return_url');

  try {
    const { code, state } = req.query;
    const cookieState = req.signedCookies.google_oauth_state;
    const cookieNonce = req.signedCookies.google_oauth_nonce;
    res.clearCookie('google_oauth_state');
    res.clearCookie('google_oauth_nonce');

    if (!state || !cookieState || state !== cookieState || !cookieNonce) {
      return respondWithPopupHtml(res, { success: false, error: 'Chyba zabezpečení: Neplatný stav relace (CSRF ochrana).' }, returnUrl);
    }

    const redirectUri = oauthRedirectUri('google');

    const profile = await OAuthService.exchangeGoogleCode(code as string, redirectUri, cookieNonce);

    const cleanEmail = (profile.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return respondWithPopupHtml(res, { success: false, error: 'Nepodařilo se získat platnou e-mailovou adresu z profilu Google.' }, returnUrl);
    }

    // 1. Výslovné propojení s přihlášeným účtem (link cookie ze startu).
    const linkingUser = await resolveOAuthLinkingUser(req, 'google', returnUrl);
    res.clearCookie('oauth_link_user', { path: '/' });
    if (linkingUser) {
      await linkOAuthAccount(linkingUser, 'google', profile, cleanEmail);
      dbStore.logAudit('GOOGLE_ACCOUNT_LINKED', 'AUTH', `Uživatel si propojil Google účet: ${cleanEmail}`, linkingUser);
      return respondWithPopupHtml(res, { success: true, user: linkingUser, linkedProvider: 'google', linkedEmail: cleanEmail }, '/portal/profil?success=google_linked');
    }

    // 2. Logging in / Auto-Registration mode. Google e-mail majitele
    // patří na účet majitele, druhý účet se pro něj nikdy nezakládá.
    const isOwnerGoogle = ownerGoogleEmail() !== '' && cleanEmail === ownerGoogleEmail();
    let user = isPrismaAvailable()
      ? (await prisma.user.findUnique({ where: { googleId: profile.providerAccountId } })
        || await prisma.user.findUnique({ where: { email: cleanEmail } })
        || await prisma.user.findFirst({ where: { googleEmail: { equals: cleanEmail, mode: 'insensitive' } } })
        || (isOwnerGoogle ? await prisma.user.findFirst({ where: { email: { equals: ownerAccountEmail(), mode: 'insensitive' } } }) : null))
      : dbStore.users.find((u: any) => u.googleId === profile.providerAccountId || u.email.toLowerCase() === cleanEmail
        || (u.googleEmail || '').toLowerCase() === cleanEmail
        || (isOwnerGoogle && u.email.toLowerCase() === ownerAccountEmail()));

    if (!user) {
      // Safe Auto-Registration
      const userName = profile.name || cleanEmail.split('@')[0];
      const avatarUrl = profile.avatar || generateAvatar('', userName);

      if (isPrismaAvailable()) {
        user = await prisma.user.create({
          data: {
            email: cleanEmail,
            name: userName,
            role: 'USER',
            status: 'ACTIVE',
            avatar: avatarUrl,
            googleId: profile.providerAccountId,
            googleEmail: cleanEmail,
          }
        });
      } else {
        const newId = 'usr-' + Date.now();
        user = {
          id: newId,
          email: cleanEmail,
          name: userName,
          role: 'USER',
          status: 'ACTIVE',
          totpEnabled: false,
          totpBackupCodes: [],
          avatar: avatarUrl,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        dbStore.users.unshift(user);
      }

      dbStore.logAudit('USER_REGISTER_OAUTH', 'AUTH', `Nový uživatel zaregistrován přes Google: ${cleanEmail}`, user);
    } else {
      if (isPrismaAvailable()) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              lastLoginAt: new Date(),
              googleId: profile.providerAccountId,
              googleEmail: cleanEmail,
              ...(profile.avatar && isGeneratedAvatar(user.avatar) ? { avatar: profile.avatar } : {}),
            }
          });
        } catch (e) {
          // non-blocking update
        }
      }
    }

    // Track linked account in dbStore for profile settings
    const existingAcc = dbStore.accounts.find(a => a.userId === user.id && a.provider === 'google');
    if (existingAcc) { existingAcc.providerAccountId = profile.providerAccountId; existingAcc.email = cleanEmail; }
    if (!existingAcc) {
      dbStore.accounts.push({
        id: 'acc-' + Date.now(),
        userId: user.id,
        provider: 'google',
        providerAccountId: profile.providerAccountId,
        email: cleanEmail,
      });
    }

    if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
      return respondWithPopupHtml(res, { success: false, error: 'Váš účet je zablokován.' }, returnUrl);
    }

    // Místní 2FA platí i pro OAuth: ověření u poskytovatele ho nenahrazuje.
    if (user.totpEnabled) {
      const mfaToken = await AuthService.issueMfaToken(user.id);
      dbStore.logAudit('GOOGLE_LOGIN_MFA_REQUIRED', 'AUTH', `Přihlášení přes Google čeká na místní 2FA: ${cleanEmail}`, user);
      return respondWithPopupHtml(res, { success: true, mfaRequired: true, mfaToken }, '/login');
    }
    const token = await AuthService.issueSessionToken(user, false);
    res.cookie('token', token, cookieOptions(user.role));
    console.log('[Google OAuth] Uživatel úspěšně přihlášen:', user.email);
    console.log('[Google OAuth] Přesměrovávám na /portal');
    dbStore.logAudit('GOOGLE_LOGIN_SUCCESS', 'AUTH', `Uživatel se úspěšně přihlásil přes Google: ${cleanEmail}`, user);

    return respondWithPopupHtml(res, { success: true, token, user: AuthService.sanitizeUser(user) }, '/portal');
  } catch (err: any) {
    console.error('Google OAuth callback error:', err);
    return respondWithPopupHtml(res, { success: false, error: err.message || 'Přihlášení přes Google selhalo.' }, returnUrl);
  }
});

router.get(['/api/auth/microsoft/callback', '/api/auth/callback/microsoft'], async (req: AuthenticatedRequest, res) => {
  const returnUrl = safeLocalReturnUrl(req.signedCookies.oauth_return_url || req.query.returnUrl, '/portal');
  res.clearCookie('oauth_return_url');

  try {
    const { code, state } = req.query;
    const cookieState = req.signedCookies.microsoft_oauth_state;
    const cookieNonce = req.signedCookies.microsoft_oauth_nonce;
    res.clearCookie('microsoft_oauth_state');
    res.clearCookie('microsoft_oauth_nonce');

    if (!state || !cookieState || state !== cookieState || !cookieNonce) {
      return respondWithPopupHtml(res, { success: false, error: 'Chyba zabezpečení: Neplatný stav relace (CSRF ochrana).' }, returnUrl);
    }

    const redirectUri = oauthRedirectUri('microsoft');

    const profile = await OAuthService.exchangeMicrosoftCode(code as string, redirectUri, cookieNonce);

    const cleanEmail = (profile.email || '').trim().toLowerCase();
    if (!cleanEmail) {
      return respondWithPopupHtml(res, { success: false, error: 'Nepodařilo se získat platnou e-mailovou adresu z profilu Microsoft.' }, returnUrl);
    }

    // 1. Výslovné propojení s přihlášeným účtem (link cookie ze startu).
    const linkingUser = await resolveOAuthLinkingUser(req, 'microsoft', returnUrl);
    res.clearCookie('oauth_link_user', { path: '/' });
    if (linkingUser) {
      await linkOAuthAccount(linkingUser, 'microsoft', profile, cleanEmail);
      dbStore.logAudit('MICROSOFT_ACCOUNT_LINKED', 'AUTH', `Uživatel si propojil Microsoft účet: ${cleanEmail}`, linkingUser);
      return respondWithPopupHtml(res, { success: true, user: linkingUser, linkedProvider: 'microsoft', linkedEmail: cleanEmail }, '/portal/profil?success=microsoft_linked');
    }

    const isOwnerMicrosoft = ownerMicrosoftEmail() !== '' && cleanEmail === ownerMicrosoftEmail();
    let user = isPrismaAvailable()
      ? (await prisma.user.findUnique({ where: { microsoftId: profile.providerAccountId } }) || await prisma.user.findUnique({ where: { email: cleanEmail } })
        || await prisma.user.findFirst({ where: { microsoftEmail: { equals: cleanEmail, mode: 'insensitive' } } })
        || (isOwnerMicrosoft ? await prisma.user.findFirst({ where: { email: { equals: ownerAccountEmail(), mode: 'insensitive' } } }) : null))
      : dbStore.users.find((u: any) => u.microsoftId === profile.providerAccountId || u.email.toLowerCase() === cleanEmail
        || (u.microsoftEmail || '').toLowerCase() === cleanEmail
        || (isOwnerMicrosoft && u.email.toLowerCase() === ownerAccountEmail()));

    if (!user) {
      // Safe Auto-Registration
      const userName = profile.name || cleanEmail.split('@')[0];
      const avatarUrl = profile.avatar || generateAvatar('', userName);

      if (isPrismaAvailable()) {
        user = await prisma.user.create({
          data: {
            email: cleanEmail,
            name: userName,
            role: 'USER',
            status: 'ACTIVE',
            avatar: avatarUrl,
            microsoftId: profile.providerAccountId,
            microsoftEmail: cleanEmail,
          }
        });
      } else {
        const newId = 'usr-' + Date.now();
        user = {
          id: newId,
          email: cleanEmail,
          name: userName,
          role: 'USER',
          status: 'ACTIVE',
          totpEnabled: false,
          totpBackupCodes: [],
          avatar: avatarUrl,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        dbStore.users.unshift(user);
      }

      dbStore.logAudit('USER_REGISTER_OAUTH', 'AUTH', `Nový uživatel zaregistrován přes Microsoft: ${cleanEmail}`, user);
    } else {
      if (isPrismaAvailable()) {
        try {
          await prisma.user.update({
            where: { id: user.id },
            data: {
              lastLoginAt: new Date(),
              microsoftId: profile.providerAccountId,
              microsoftEmail: cleanEmail,
              ...(profile.avatar && isGeneratedAvatar(user.avatar) ? { avatar: profile.avatar } : {}),
            }
          });
        } catch (e) {
          // non-blocking update
        }
      }
    }

    // Track linked account in dbStore for profile settings
    const existingAcc = dbStore.accounts.find(a => a.userId === user.id && a.provider === 'microsoft');
    if (existingAcc) { existingAcc.providerAccountId = profile.providerAccountId; existingAcc.email = cleanEmail; }
    if (!existingAcc) {
      dbStore.accounts.push({
        id: 'acc-' + Date.now(),
        userId: user.id,
        provider: 'microsoft',
        providerAccountId: profile.providerAccountId,
        email: cleanEmail,
      });
    }

    if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
      return respondWithPopupHtml(res, { success: false, error: 'Váš účet je zablokován.' }, returnUrl);
    }

    // Místní 2FA platí i pro OAuth: ověření u poskytovatele ho nenahrazuje.
    if (user.totpEnabled) {
      const mfaToken = await AuthService.issueMfaToken(user.id);
      dbStore.logAudit('MICROSOFT_LOGIN_MFA_REQUIRED', 'AUTH', `Přihlášení přes Microsoft čeká na místní 2FA: ${cleanEmail}`, user);
      return respondWithPopupHtml(res, { success: true, mfaRequired: true, mfaToken }, '/login');
    }
    const token = await AuthService.issueSessionToken(user, false);
    res.cookie('token', token, cookieOptions(user.role));
    console.log('[Microsoft OAuth] Uživatel úspěšně přihlášen:', user.email);
    console.log('[Microsoft OAuth] Přesměrovávám na /portal');
    dbStore.logAudit('MICROSOFT_LOGIN_SUCCESS', 'AUTH', `Uživatel se úspěšně přihlásil přes Microsoft: ${cleanEmail}`, user);

    return respondWithPopupHtml(res, { success: true, token, user: AuthService.sanitizeUser(user) }, '/portal');
  } catch (err: any) {
    console.error('Microsoft OAuth callback error:', err);
    return respondWithPopupHtml(res, { success: false, error: err.message || 'Přihlášení přes Microsoft selhalo.' }, returnUrl);
  }
});


// ==========================================
// WEBAUTHN / PASSKEYS ENDPOINTS
// ==========================================


export default router;
