import { getClearCookieOptions } from '../utils/cookieUtils';
import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';
import { User, UserRole } from '../types';
import { prisma, isPrismaAvailable, isAuthFallbackAllowed } from '../db/prisma';
import { verifyAuthSession } from '../services/authTokenService';
import jwt from 'jsonwebtoken';
import { roleRequiresMfa, isMfaSetupRoute } from '../services/mfaPolicy';

export interface AuthenticatedRequest extends Request {
  session?: {
    userId?: string;
    pendingMfaUserId?: string;
    regenerate?: () => void;
    destroy?: () => void;
    [key: string]: any;
  };
  user?: User;
  tokenMfaVerified?: boolean;
}

export function isAiStudioPreview(): boolean {
  return (
    process.env.AI_STUDIO_PREVIEW_MODE === 'true' &&
    process.env.NODE_ENV === 'development' &&
    process.env.APPLET_ID === '193ad124-a5f6-4252-9655-797fec9c6873'
  );
}

export async function parseAuthToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  let userId: string | undefined = undefined;
  let sessionId: string | undefined = undefined;
  let tokenMfaVerified = false;

  // 1. Try Bearer header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    if (token && token !== 'null' && token !== 'undefined') {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string, { algorithms: ['HS256'] }) as any;
        if (decoded && decoded.type !== 'mfa_pending' && (decoded.sub || decoded.userId || decoded.id)) {
          userId = decoded.sub || decoded.userId || decoded.id;
          sessionId = typeof decoded.sid === 'string' ? decoded.sid : undefined;
          tokenMfaVerified = decoded.mfaVerified === true;
        }
      } catch (err) {
        // Token invalid or expired - do NOT set userId
      }
    }
  }

  // 2. Try signed or regular HttpOnly JWT token cookie if no Bearer token
  if (!userId) {
    const cookieToken = (req.signedCookies && req.signedCookies.token) || 
                        (req.cookies && req.cookies.token);
    if (cookieToken) {
      try {
        const decoded = jwt.verify(cookieToken, process.env.JWT_SECRET as string, { algorithms: ['HS256'] }) as any;
        if (decoded && decoded.type !== 'mfa_pending' && (decoded.sub || decoded.userId || decoded.id)) {
          userId = decoded.sub || decoded.userId || decoded.id;
          sessionId = typeof decoded.sid === 'string' ? decoded.sid : undefined;
          tokenMfaVerified = decoded.mfaVerified === true;
        }
      } catch (err) {
        // Token invalid or expired - do NOT set userId
      }
    }
  }

  // 2b. AuthSession ridi autentizaci: s dostupnou DB musi JWT nest sid
  // a zaznam musi existovat, patrit uzivateli, nebyti revokovany ani
  // prosly. Reset hesla/logout/2FA revokaci tak zneplatni i platny JWT.
  // Legacy token bez sid se s DB odmita (fail-closed).
  if (userId && isPrismaAvailable()) {
    const sessionOk = sessionId ? await verifyAuthSession(sessionId, userId).catch(() => false) : false;
    if (!sessionOk) {
      userId = undefined;
      sessionId = undefined;
      tokenMfaVerified = false;
    }
  } else if (userId && !isAuthFallbackAllowed()) {
    // P0 fail-closed: DB nedostupna (vypadek) nesmi znamenat, ze se
    // AuthSession proste neoveri a JWT projde. Bez overeni relace
    // zadna identita; vyjimkou je jen explicitni dev fallback bez DB.
    userId = undefined;
    sessionId = undefined;
    tokenMfaVerified = false;
  }

  // 3. Fallback for AI Studio Preview Mode
  if (!userId && isAiStudioPreview()) {
    userId = 'preview-actor';
  }

  // NOTE: x-user-id header and raw userId cookies are explicitly IGNORED for identity resolution.

  const pendingMfaCookie = (req.cookies && req.cookies.pending_mfa_user) || (req.signedCookies && req.signedCookies.pending_mfa_user);

  req.session = {
    ...req.session,
    userId,
    sessionId,
    pendingMfaUserId: req.session?.pendingMfaUserId || pendingMfaCookie,
    regenerate: () => {
      res.clearCookie('token', getClearCookieOptions(false));
    },
    destroy: () => {
      res.clearCookie('token', getClearCookieOptions(false));
      res.clearCookie('pending_mfa_user', getClearCookieOptions(true));
      if (req.session) {
        req.session.userId = undefined;
        req.session.pendingMfaUserId = undefined;
      }
    }
  };

  req.tokenMfaVerified = tokenMfaVerified;

  if (userId) {
    if (userId === 'preview-actor') {
      req.user = {
        id: 'preview-actor',
        email: 'preview-actor@ai-studio.local',
        name: 'AI Studio Preview',
        role: 'PREVIEW_ACTOR' as any,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    } else {
      try {
        const user = await AuthService.getUserById(userId);
        if (user) {
          req.user = user;
        }
      } catch (err) {
        console.error('Error in parseAuthToken database query:', err);
      }
      if (!req.user) {
        // Fail-closed: identita bez nacteneho uzivatele z DB se nesmi
        // propisovat do session, radu rout cte session.userId primo.
        if (req.session) {
          req.session.userId = undefined;
          req.session.sessionId = undefined;
        }
        req.tokenMfaVerified = false;
      }
    }
  }
  next();
}

function checkUserStatusAndMfa(user: User, req: Request, res: Response): boolean {
  const authReq = req as AuthenticatedRequest;

  // 1. Account status check
  if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
    res.status(403).json({ error: 'Přístup odepřen. Váš účet byl zablokován nebo pozastaven.' });
    return false;
  }

  // 2. MFA requirement check for user who has TOTP enabled in database
  if (user.totpEnabled && !authReq.tokenMfaVerified) {
    res.status(401).json({
      code: 'MFA_REQUIRED',
      error: 'Pro přístup k této sekci je vyžadováno dvoufázové ověření (MFA/2FA). Projděte prosím ověřením.',
    });
    return false;
  }

  // 3. MFA requirement check for administrative roles (except during MFA configuration/me routes)
  if (roleRequiresMfa(user.role) && !user.totpEnabled && !isMfaSetupRoute(req.method, String(req.originalUrl || req.path).split('?')[0])) {
    res.status(403).json({
      code: 'MFA_REQUIRED',
      error: 'Tato role vyžaduje aktivní dvoufázové ověření (2FA). Chcete-li pokračovat, aktivujte si 2FA v nastavení zabezpečení profilu.',
    });
    return false;
  }

  return true;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const userId = req.session?.userId;
  if (!userId) {
    return res.status(401).json({ error: 'Neautorizovaný přístup. Je vyžadováno přihlášení.' });
  }
  if (!req.user) {
    return res.status(401).json({ error: 'Neautorizovaný přístup. Uživatel nebyl nalezen v databázi.' });
  }
  if (!checkUserStatusAndMfa(req.user, req, res)) {
    return;
  }
  next();
}

export function requireRole(minRole: UserRole) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.session?.userId;
    if (!userId || !req.user) {
      return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });
    }

    try {
      const dbUser = await AuthService.getUserById(userId);
      if (!dbUser) {
        return res.status(401).json({ error: 'Uživatel nebyl nalezen v databázi.' });
      }

      if (!checkUserStatusAndMfa(dbUser, req, res)) {
        return;
      }

      if (!AuthService.hasPermission(dbUser.role, minRole)) {
        return res.status(403).json({
          error: `Přístup odepřen. Vyžadována role minimálně '${minRole}', vaše role je '${dbUser.role}'.`,
        });
      }

      req.user = dbUser;
      next();
    } catch (err) {
      console.error('Error in requireRole database query:', err);
      return res.status(500).json({ error: 'Chyba při verifikaci role v databázi.' });
    }
  };
}

export function requirePermission(permissionKey: string) {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.session?.userId;
    if (!userId || !req.user) {
      return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });
    }

    try {
      const dbUser = await AuthService.getUserById(userId);
      if (!dbUser) {
        return res.status(401).json({ error: 'Uživatel nebyl nalezen v databázi.' });
      }

      if (!checkUserStatusAndMfa(dbUser, req, res)) {
        return;
      }

      if (dbUser.role === 'SUPER_ADMIN' || dbUser.role === 'SUPER_ADMIN_OWNER') {
        req.user = dbUser;
        return next();
      }

      if (!prisma) {
        // Fail-closed: bez databáze nelze oprávnění ověřit, přístup se nepovoluje.
        return res.status(503).json({ error: 'Oprávnění nelze ověřit, databáze je nedostupná.' });
      }
      {
        const hasPerm = await (prisma as any).rolePermission.findFirst({
          where: {
            role: {
              key: dbUser.role
            },
            permission: {
              key: permissionKey
            }
          }
        });

        if (!hasPerm) {
          return res.status(403).json({
            error: `Přístup odepřen. Vyžadováno oprávnění '${permissionKey}'.`,
          });
        }
      }

      req.user = dbUser;
      next();
    } catch (err) {
      console.error('Error in requirePermission database query:', err);
      return res.status(500).json({ error: `Interní chyba serveru. Oprávnění '${permissionKey}' nebylo možné ověřit.` });
    }
  };
}

export function requireExperimentalAccess() {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userId = req.session?.userId;
    if (!userId || !req.user) {
      return res.status(401).json({ error: 'Neautorizovaný přístup. Přihlaste se prosím.' });
    }

    // 0. AI Studio Preview Mode Actor bypass
    if (req.user.role === ('PREVIEW_ACTOR' as any)) {
      return next();
    }

    try {
      const dbUser = await AuthService.getUserById(userId);
      if (!dbUser) {
        return res.status(401).json({ error: 'Uživatel nebyl nalezen v databázi.' });
      }

      if (!checkUserStatusAndMfa(dbUser, req, res)) {
        return;
      }

      // 1. SUPER_ADMIN i majitel vždy mají přístup
      if (dbUser.role === 'SUPER_ADMIN' || dbUser.role === 'SUPER_ADMIN_OWNER') {
        req.user = dbUser;
        return next();
      }

      // 2. Check if user's email is explicitly approved in SystemSetting
      if (prisma) {
        const approvedSetting = await (prisma as any).systemSetting.findUnique({
          where: { key: 'experimental.approved_users' }
        });

        if (approvedSetting) {
          try {
            const approvedList = JSON.parse(approvedSetting.value);
            const isApproved = Array.isArray(approvedList) && approvedList.some((item: any) => {
              const email = typeof item === 'string' ? item : item?.email;
              return email && email.toLowerCase() === dbUser.email.toLowerCase();
            });

            if (isApproved) {
              req.user = dbUser;
              return next();
            }
          } catch (e) {
            console.error('Error parsing experimental.approved_users setting:', e);
          }
        }
      }

      return res.status(403).json({
        error: 'Přístup odepřen. Nemáte oprávnění ke vstupu do Experimentální laboratoře.',
      });
    } catch (err) {
      console.error('Error in requireExperimentalAccess:', err);
      return res.status(500).json({ error: 'Chyba při ověřování oprávnění k experimentálním funkcím.' });
    }
  };
}


export async function userHasPermission(userId: string, permissionKey: string): Promise<boolean> {
  const dbUser = await AuthService.getUserById(userId);
  if (!dbUser) return false;
  if (dbUser.role === 'SUPER_ADMIN' || dbUser.role === 'SUPER_ADMIN_OWNER') return true;
  if (!prisma) return false;
  const found = await (prisma as any).rolePermission.findFirst({
    where: { role: { key: dbUser.role }, permission: { key: permissionKey } },
  });
  return !!found;
}
