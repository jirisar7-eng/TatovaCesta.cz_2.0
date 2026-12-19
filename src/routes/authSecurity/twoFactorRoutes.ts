import express from 'express';
import { getClearCookieOptions } from '../../utils/cookieUtils';
import { AuthService } from '../../services/authService.ts';
import { TotpService } from '../../services/totpService.ts';
import { roleRequiresMfa } from '../../services/mfaPolicy.ts';
import { dbStore } from '../../services/dbStore.ts';
import { getPrismaClient, isPrismaAvailable } from '../../db/prisma';
import { requireAuth, AuthenticatedRequest } from '../../middleware/authMiddleware';
import { cookieOptions, mfaRateLimiter } from '../sharedServerHelpers';
import { revokeAllAuthSessions } from '../../services/authTokenService';

// Dvoufázové ověření (TOTP + záložní kódy).
// Zásady: aktivní secret/záložní kódy se mění až po ověření kódu z nového
// autentizátoru; nastavení vyprší za 10 minut; TOTP kód nejde použít dvakrát
// (totpLastUsedStep); MFA token přihlášení je jednorázový; chyba DB nikdy
// nekončí falešným úspěchem.
const router = express.Router();
const SETUP_TTL_MS = 10 * 60 * 1000;

async function loadUser(userId: string): Promise<any | null> {
  if (isPrismaAvailable()) return getPrismaClient().user.findUnique({ where: { id: userId } });
  return dbStore.users.find((u: any) => u.id === userId) || null;
}

async function updateUser(userId: string, data: Record<string, any>): Promise<void> {
  if (isPrismaAvailable()) {
    await getPrismaClient().user.update({ where: { id: userId }, data: data as any });
  }
  const stored: any = dbStore.users.find((u: any) => u.id === userId);
  if (stored) Object.assign(stored, data);
}

async function audit(user: any, action: string, details: string): Promise<void> {
  if (isPrismaAvailable()) {
    try {
      await getPrismaClient().auditLog.create({
        data: { userId: user.id, userEmail: user.email, action, module: 'AUTH', details },
      });
    } catch { /* audit nesmí shodit ověření */ }
  }
  dbStore.logAudit(action, 'AUTH', details, user);
}

function statusPayload(user: any) {
  return {
    success: true,
    enabled: !!user.totpEnabled,
    requiredByRole: roleRequiresMfa(user.role),
    hasPassword: !!user.passwordHash,
    backupCodesRemaining: Array.isArray(user.totpBackupCodes) ? user.totpBackupCodes.length : 0,
    enabledAt: user.totpEnabledAt || null,
    setupPending: !!user.totpTempSecret && !!user.totpTempExpiresAt && new Date(user.totpTempExpiresAt).getTime() > Date.now(),
  };
}

/**
 * Reautentizace pro citlivé změny 2FA: heslo (pokud účet heslo má) a při
 * aktivním 2FA i aktuální kód. Účet jen přes Google/Microsoft heslo nemá,
 * tam stačí kód; při prvním zapnutí bez hesla rozhoduje přihlášená relace.
 */
async function checkReauth(user: any, body: any, opts: { requireCodeWhenEnabled: boolean }): Promise<string | null> {
  if (user.passwordHash) {
    if (!(await AuthService.verifyPassword(user, body?.password))) {
      return 'Pro tuto změnu zadejte správné heslo k účtu.';
    }
  }
  if (opts.requireCodeWhenEnabled && user.totpEnabled) {
    const step = TotpService.verifyTokenStep(user.totpSecret, body?.code);
    const backupIndex = step === null ? TotpService.findBackupCodeIndex(user.totpBackupCodes || [], body?.code) : -1;
    if (step === null && backupIndex < 0) {
      return 'Pro tuto změnu zadejte aktuální kód z autentizační aplikace nebo záložní kód.';
    }
  }
  return null;
}

router.get('/api/auth/2fa/status', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const user = await loadUser(req.user!.id);
  if (!user) return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
  res.setHeader('Cache-Control', 'no-store');
  return res.json(statusPayload(user));
});

// Vygeneruje nový secret + záložní kódy do dočasných polí. Aktivní 2FA
// (včetně záložních kódů) zůstává platné, dokud se nové nastavení nepotvrdí.
router.post('/api/auth/2fa/generate', mfaRateLimiter as any, requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await loadUser(req.user!.id);
    if (!user) return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });

    const reauthError = await checkReauth(user, req.body, { requireCodeWhenEnabled: true });
    if (reauthError) return res.status(401).json({ error: reauthError });

    const secretData = TotpService.generateSecret(user.email);
    const qrCode = await TotpService.generateQrCodeDataUrl(secretData.otpauthUrl || '');
    await updateUser(user.id, {
      totpTempSecret: TotpService.encryptSecret(secretData.base32),
      totpTempBackupCodes: secretData.backupCodes.map((c) => TotpService.hashBackupCode(c)),
      totpTempExpiresAt: new Date(Date.now() + SETUP_TTL_MS),
    });
    await audit(user, '2FA_SETUP_STARTED', `Uživatel ${user.email} zahájil ${user.totpEnabled ? 'výměnu autentizátoru' : 'nastavení'} 2FA.`);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({
      success: true,
      qrCode,
      secret: secretData.base32,
      backupCodes: secretData.backupCodes,
      expiresInSeconds: SETUP_TTL_MS / 1000,
      replacing: !!user.totpEnabled,
    });
  } catch (err) {
    console.error('Chyba při generování 2FA:', err);
    return res.status(500).json({ error: 'Nepodařilo se vygenerovat 2FA klíč. Zkuste to prosím znovu.' });
  }
});

router.post('/api/auth/2fa/cancel', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    await updateUser(req.user!.id, { totpTempSecret: null, totpTempBackupCodes: [], totpTempExpiresAt: null });
    return res.json({ success: true });
  } catch {
    return res.status(500).json({ error: 'Nepodařilo se zrušit nastavení 2FA.' });
  }
});

router.post('/api/auth/2fa/enable', mfaRateLimiter as any, requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await loadUser(req.user!.id);
    if (!user) return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
    if (!user.totpTempSecret || !user.totpTempExpiresAt || new Date(user.totpTempExpiresAt).getTime() <= Date.now()) {
      return res.status(400).json({ code: 'SETUP_EXPIRED', error: 'Platnost nastavení vypršela. Vygenerujte prosím nový QR kód.' });
    }
    const step = TotpService.verifyTokenStep(user.totpTempSecret, req.body?.code);
    if (step === null) return res.status(400).json({ error: 'Neplatný kód. Zkontrolujte čas v telefonu a zkuste kód z aplikace znovu.' });

    const data = {
      totpEnabled: true,
      totpSecret: user.totpTempSecret,
      totpBackupCodes: user.totpTempBackupCodes || [],
      totpTempSecret: null,
      totpTempBackupCodes: [],
      totpTempExpiresAt: null,
      totpEnabledAt: new Date(),
      // Kód použitý k zapnutí už nesmí projít znovu při přihlášení.
      totpLastUsedStep: step,
    };
    if (isPrismaAvailable()) {
      const result = await getPrismaClient().user.updateMany({
        where: { id: user.id, totpTempSecret: user.totpTempSecret, totpTempExpiresAt: { gt: new Date() } } as any,
        data: data as any,
      });
      if (result.count !== 1) {
        return res.status(409).json({ code: 'SETUP_EXPIRED', error: 'Nastavení mezitím vypršelo nebo bylo nahrazeno. Vygenerujte prosím nový QR kód.' });
      }
      const stored: any = dbStore.users.find((u: any) => u.id === user.id);
      if (stored) Object.assign(stored, data);
    } else {
      await updateUser(user.id, data);
    }

    await audit(user, '2FA_ENABLED', `Uživatel ${user.email} si aktivoval dvoufázové ověření.`);
    await revokeAllAuthSessions(user.id);
    const token = await AuthService.issueSessionToken(user, true);
    res.cookie('token', token, cookieOptions(user.role));
    return res.json({ success: true, message: 'Dvoufázové ověření bylo úspěšně aktivováno.', token, backupCodesRemaining: data.totpBackupCodes.length });
  } catch (err) {
    console.error('Chyba při aktivaci 2FA:', err);
    return res.status(500).json({ error: 'Chyba při aktivaci 2FA. Zkuste to prosím znovu.' });
  }
});

// Ověření při přihlášení: MFA token (5 min, jednorázový) + TOTP/záložní kód.
router.post(['/api/auth/2fa/verify', '/api/auth/mfa/verify'], mfaRateLimiter as any, async (req: AuthenticatedRequest, res) => {
  try {
    const { mfaToken, code } = req.body || {};
    if (!mfaToken || typeof mfaToken !== 'string') {
      return res.status(401).json({ error: 'Chybí token pro dvoufázové ověření. Přihlaste se znovu.' });
    }
    const verifiedMfa = AuthService.verifyMfaToken(mfaToken);
    if (!verifiedMfa?.userId) {
      return res.status(401).json({ code: 'MFA_TOKEN_EXPIRED', error: 'Relace ověření vypršela nebo je neplatná. Přihlaste se znovu.' });
    }
    if (!TotpService.normalizeCode(code)) {
      return res.status(400).json({ error: 'Zadejte ověřovací kód z aplikace nebo záložní kód.' });
    }

    const user = await loadUser(verifiedMfa.userId);
    if (!user) return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
    if (user.status === 'BANNED' || user.status === 'SUSPENDED') {
      return res.status(403).json({ error: 'Váš účet je zablokován.' });
    }
    if (!user.totpEnabled || !user.totpSecret) {
      return res.status(400).json({ error: 'Pro tento účet není 2FA aktivní. Přihlaste se znovu.' });
    }

    const step = TotpService.verifyTokenStep(user.totpSecret, code);
    let isBackupUsed = false;
    let backupHash = '';

    if (step !== null) {
      if (user.totpLastUsedStep != null && step <= user.totpLastUsedStep) {
        return res.status(401).json({ error: 'Tento kód už byl použit. Počkejte na nový kód v aplikaci.' });
      }
      if (isPrismaAvailable()) {
        // Atomicky: stejný kód nesmí projít dvakrát ani souběžně.
        const upgrade = TotpService.isEncryptedSecret(user.totpSecret)
          ? {}
          : { totpSecret: TotpService.encryptSecret(TotpService.decryptSecret(user.totpSecret)!) };
        const result = await getPrismaClient().user.updateMany({
          where: {
            id: user.id,
            OR: [{ totpLastUsedStep: null }, { totpLastUsedStep: { lt: step } }],
          } as any,
          data: { totpLastUsedStep: step, ...upgrade } as any,
        });
        if (result.count !== 1) {
          return res.status(401).json({ error: 'Tento kód už byl použit. Počkejte na nový kód v aplikaci.' });
        }
        const stored: any = dbStore.users.find((u: any) => u.id === user.id);
        if (stored) { stored.totpLastUsedStep = step; Object.assign(stored, upgrade); }
      } else {
        user.totpLastUsedStep = step;
      }
    } else {
      const index = TotpService.findBackupCodeIndex(user.totpBackupCodes || [], code);
      if (index < 0) return res.status(401).json({ error: 'Neplatný ověřovací kód.' });
      isBackupUsed = true;
      backupHash = user.totpBackupCodes[index];
      if (isPrismaAvailable()) {
        // Záložní kód se spotřebuje atomicky, souběžné použití neprojde.
        const removed: any[] = await getPrismaClient().$queryRaw`
          UPDATE "User"
          SET "totpBackupCodes" = array_remove("totpBackupCodes", ${backupHash})
          WHERE "id" = ${user.id} AND ${backupHash} = ANY("totpBackupCodes")
          RETURNING "totpBackupCodes"`;
        if (!removed.length) return res.status(401).json({ error: 'Tento záložní kód už byl použit.' });
        user.totpBackupCodes = removed[0].totpBackupCodes;
        const stored: any = dbStore.users.find((u: any) => u.id === user.id);
        if (stored) stored.totpBackupCodes = user.totpBackupCodes;
      } else {
        user.totpBackupCodes = (user.totpBackupCodes || []).filter((c: string) => c !== backupHash);
      }
    }

    if (!(await AuthService.consumeMfaToken(user.id, mfaToken))) {
      return res.status(401).json({ code: 'MFA_TOKEN_EXPIRED', error: 'Relace ověření už byla použita nebo vypršela. Přihlaste se znovu.' });
    }

    if (req.session) delete req.session.pendingMfaUserId;
    res.clearCookie('pending_mfa_user', getClearCookieOptions(true));
    await audit(user, '2FA_VERIFIED', `Uživatel ${user.email} se úspěšně přihlásil s 2FA${isBackupUsed ? ' (použit záložní kód)' : ''}.`);

    const token = await AuthService.issueSessionToken(user, true);
    res.cookie('token', token, cookieOptions(user.role));
    return res.json({
      success: true,
      message: 'Přihlášení úspěšné',
      redirectUrl: ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN'].includes(user.role) ? '/administrace' : '/portal',
      token,
      user: AuthService.sanitizeUser(user),
      backupCodesRemaining: Array.isArray(user.totpBackupCodes) ? user.totpBackupCodes.length : 0,
    });
  } catch (err) {
    console.error('Chyba při ověřování 2FA:', err);
    return res.status(500).json({ error: 'Chyba při ověřování 2FA. Zkuste to prosím znovu.' });
  }
});

router.post('/api/auth/2fa/backup-codes/regenerate', mfaRateLimiter as any, requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await loadUser(req.user!.id);
    if (!user) return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
    if (!user.totpEnabled) return res.status(400).json({ error: '2FA není aktivní.' });
    const reauthError = await checkReauth(user, req.body, { requireCodeWhenEnabled: true });
    if (reauthError) return res.status(401).json({ error: reauthError });

    const backupCodes = TotpService.generateBackupCodes(10);
    await updateUser(user.id, { totpBackupCodes: backupCodes.map((c) => TotpService.hashBackupCode(c)) });
    await audit(user, '2FA_BACKUP_CODES_REGENERATED', `Uživatel ${user.email} si vygeneroval nové záložní kódy 2FA; staré přestaly platit.`);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ success: true, backupCodes });
  } catch (err) {
    console.error('Chyba při regeneraci záložních kódů:', err);
    return res.status(500).json({ error: 'Nepodařilo se vygenerovat nové záložní kódy.' });
  }
});

router.post('/api/auth/2fa/disable', mfaRateLimiter as any, requireAuth as any, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await loadUser(req.user!.id);
    if (!user) return res.status(404).json({ error: 'Uživatel nebyl nalezen.' });
    if (!user.totpEnabled) return res.status(400).json({ error: '2FA není aktivní.' });
    if (roleRequiresMfa(user.role)) {
      return res.status(403).json({
        error: 'Vaše role vyžaduje aktivní 2FA, proto ho nelze vypnout. Můžete vyměnit autentizátor nebo vygenerovat nové záložní kódy.',
      });
    }
    const reauthError = await checkReauth(user, req.body, { requireCodeWhenEnabled: true });
    if (reauthError) return res.status(401).json({ error: reauthError });

    await updateUser(user.id, {
      totpEnabled: false,
      totpSecret: null,
      totpTempSecret: null,
      totpBackupCodes: [],
      totpTempBackupCodes: [],
      totpTempExpiresAt: null,
      totpEnabledAt: null,
      totpLastUsedStep: null,
      mfaPendingTokenHash: null,
      mfaPendingExpiresAt: null,
    });
    await audit(user, '2FA_DISABLED', `Uživatel ${user.email} si po ověření vypnul dvoufázové ověření.`);
    await revokeAllAuthSessions(user.id);
    const token = await AuthService.issueSessionToken(user, false);
    res.cookie('token', token, cookieOptions(user.role));
    return res.json({ success: true, message: 'Dvoufázové ověření bylo vypnuto.', token });
  } catch (err) {
    console.error('Chyba při vypínání 2FA:', err);
    return res.status(500).json({ error: 'Chyba při vypínání 2FA.' });
  }
});

export default router;
