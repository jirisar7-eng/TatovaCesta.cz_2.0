import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { authenticateAgentToken, agentCan } from '../services/agentTokenService';
import { isVaultOwner, validateVaultDeposit } from '../services/secretVaultCrypto';
import {
  VaultError, auditVault, deleteSecret, depositSecret, listSecrets,
  migrateEnvSecretToVault, revealSecret,
} from '../services/secretVaultService';
import { loadVaultSecretsIntoEnv, secretCatalogStatus } from '../services/vaultConfigService';
import { HASHED_SECRETS_NOTE } from '../services/secretCatalog';
import { PasskeyService } from '../services/passkeyService';
import { AuthService } from '../services/authService';
import { TotpService } from '../services/totpService';
import { getPrismaClient, isPrismaAvailable } from '../db/prisma';
import {
  VAULT_STEP_UP_COOKIE, stepUpCookieOptions, vaultStepUpStore,
} from '../services/vaultStepUpService';

// Zabezpečená složka tajemství majitele (19. 12. 2026). Montuje se na /api.
// Session část jen pro majitele (SUPER_ADMIN_OWNER + jeho e-mail + 2FA přes
// requireAuth) a navíc čerstvé step-up ověření otiskem/obličejem/PINem
// zařízení (passkey, 5 minut, jen pro trezor; nouzově heslo + TOTP).
// Agentní část jen zápis se scope vault:write, bez čtení. Odpovědi se
// nikdy nekešují a hodnota se vrací jen při výslovném odhalení majitelem.
const router = Router();

const vaultLimiter = process.env.NODE_ENV === 'test'
  ? ((_req: any, _res: any, next: any) => next())
  : rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

const stepUpLimiter = process.env.NODE_ENV === 'test'
  ? ((_req: any, _res: any, next: any) => next())
  : rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

function noStore(_req: any, res: any, next: any) {
  res.setHeader('Cache-Control', 'no-store');
  next();
}

function fail(res: any, err: any) {
  if (err instanceof VaultError) return res.status(err.status).json({ error: err.message });
  return res.status(500).json({ error: 'Trezor: vnitřní chyba serveru.' });
}

// Brána majitele: role sama nestačí, musí sedět i e-mail majitele.
const requireVaultOwner = async (req: AuthenticatedRequest, res: any, next: any) => {
  if (!isVaultOwner(req.user as any) || req.tokenMfaVerified !== true) {
    await auditVault(req.user as any, 'DENIED', `${req.method} ${String(req.originalUrl || '').split('?')[0]}`, req.ip);
    return res.status(403).json({ error: 'Trezor je přístupný pouze účtu majitele.' });
  }
  next();
};

// Brána čerstvého ověření: bez step-up otisku (nebo nouzového hesla+TOTP)
// se trezor neotevře, ani seznam, ani hodnoty, ani přidání/úprava.
const requireVaultStepUp = async (req: AuthenticatedRequest, res: any, next: any) => {
  const token = (req as any).signedCookies?.[VAULT_STEP_UP_COOKIE];
  const session = vaultStepUpStore.verify(token, (req.user as any).id);
  if (!session) {
    await auditVault(req.user as any, 'STEP_UP_REQUIRED', `${req.method} ${String(req.originalUrl || '').split('?')[0]}`, req.ip);
    return res.status(403).json({
      code: 'VAULT_STEP_UP_REQUIRED',
      error: 'Trezor je zamčený. Odemkněte ho otiskem prstu, obličejem nebo PINem zařízení.',
    });
  }
  (req as any).vaultStepUp = session;
  next();
};

async function ownerPasskeys(userId: string): Promise<any[]> {
  if (!isPrismaAvailable()) return [];
  return (getPrismaClient() as any).passkey.findMany({ where: { userId } });
}

function unlockVault(req: AuthenticatedRequest, res: any, input: { method: 'passkey' | 'totp-emergency'; deviceName: string; credentialId?: string }) {
  const { token, session } = vaultStepUpStore.create({ userId: (req.user as any).id, ...input });
  res.cookie(VAULT_STEP_UP_COOKIE, token, stepUpCookieOptions());
  return session;
}

router.get('/admin/secret-vault', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (req: AuthenticatedRequest, res) => {
  try { res.json({ entries: await listSecrets(req.user, req.ip) }); } catch (err) { fail(res, err); }
});

router.post('/admin/secret-vault', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (req: AuthenticatedRequest, res) => {
  const input = validateVaultDeposit(req.body);
  if (!input) return res.status(400).json({ error: 'Chybí popisek (max 120 znaků) nebo hodnota (max 8192 znaků).' });
  try {
    const entry = await depositSecret(input, { id: (req.user as any).id, email: (req.user as any).email, via: 'owner' }, req.ip);
    res.status(201).json({ entry });
  } catch (err) { fail(res, err); }
});

router.post('/admin/secret-vault/:id/reveal', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (req: AuthenticatedRequest, res) => {
  try { res.json(await revealSecret(req.user, String(req.params.id), req.ip)); } catch (err) { fail(res, err); }
});

router.delete('/admin/secret-vault/:id', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (req: AuthenticatedRequest, res) => {
  try { res.json(await deleteSecret(req.user, String(req.params.id), req.ip)); } catch (err) { fail(res, err); }
});

// Přehled očekávaných tajemství podle aliasů: nastaveno/chybí, zdroj,
// poslední použití/ověření. Nikdy hodnoty.
router.get('/admin/secret-vault/catalog', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (_req: AuthenticatedRequest, res) => {
  try {
    res.json({ secrets: await secretCatalogStatus(), hashedNote: HASHED_SECRETS_NOTE });
  } catch (err) { fail(res, err); }
});

// Přesun hodnoty z .env do trezoru uvnitř serveru (bez vypsání hodnoty).
router.post('/admin/secret-vault/migrate-env', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await migrateEnvSecretToVault(String(req.body?.alias || ''), req.user as any, req.ip);
    if (result.migrated) await loadVaultSecretsIntoEnv().catch(() => {});
    res.json(result);
  } catch (err) { fail(res, err); }
});

// Okamžitá obnova konfigurace backendu z trezoru (rotace klíčů).
router.post('/admin/secret-vault/refresh-config', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, requireVaultStepUp, async (req: AuthenticatedRequest, res) => {
  const loaded = await loadVaultSecretsIntoEnv().catch(() => [] as string[]);
  await auditVault(req.user as any, 'REFRESH_CONFIG', `Obnova konfigurace z trezoru: ${loaded.join(', ') || 'žádný alias'}.`, req.ip);
  res.json({ loaded });
});

// --- Step-up odemčení trezoru otiskem (i na tabletu) ---
router.get('/admin/secret-vault/step-up/status', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  const token = (req as any).signedCookies?.[VAULT_STEP_UP_COOKIE];
  const session = vaultStepUpStore.verify(token, (req.user as any).id);
  const passkeys = await ownerPasskeys((req.user as any).id).catch(() => []);
  res.json({
    unlocked: Boolean(session),
    expiresAt: session ? new Date(session.expiresAt).toISOString() : null,
    method: session?.method || null,
    deviceName: session?.deviceName || null,
    passkeyCount: passkeys.length,
    passkeys: passkeys.map((pk: any) => ({
      name: pk.name || 'Passkey', deviceType: pk.deviceType || null,
      backedUp: pk.backedUp ?? null,
      lastUsedAt: pk.lastUsedAt ? new Date(pk.lastUsedAt).toISOString() : null,
    })),
    emergencyAvailable: Boolean((req.user as any).totpEnabled),
  });
});

router.post('/admin/secret-vault/step-up/options', stepUpLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  const passkeys = await ownerPasskeys((req.user as any).id).catch(() => []);
  if (!passkeys.length) {
    return res.status(409).json({
      code: 'NO_PASSKEY',
      error: 'Na účtu není zaregistrovaný žádný passkey. Zaregistrujte si ho v zabezpečení profilu na tomto zařízení (po 2FA), nebo použijte nouzové ověření heslem a kódem 2FA.',
    });
  }
  const options = await PasskeyService.generateAuthOptions(
    req.headers.host || 'localhost:3000', passkeys.map((pk: any) => pk.credentialId));
  res.cookie('vault_stepup_challenge', options.challenge, {
    httpOnly: true, secure: true,
    sameSite: (process.env.NODE_ENV === 'production' ? 'lax' : 'none') as any,
    signed: true, maxAge: 5 * 60 * 1000, path: '/api/admin/secret-vault',
  });
  res.json(options);
});

router.post('/admin/secret-vault/step-up/verify', stepUpLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  const failStepUp = async (message: string) => {
    await auditVault(req.user as any, 'STEP_UP_FAILED', `Odemčení trezoru otiskem selhalo: ${message}`, req.ip);
    return res.status(403).json({ error: message });
  };
  try {
    const expectedChallenge = (req as any).signedCookies?.vault_stepup_challenge;
    res.clearCookie('vault_stepup_challenge', { path: '/api/admin/secret-vault' });
    if (!expectedChallenge) return failStepUp('Platnost výzvy vypršela. Zkuste odemčení znovu.');
    const credentialId = String(req.body?.id || '');
    const passkeys = await ownerPasskeys((req.user as any).id);
    const passkey = passkeys.find((pk: any) => pk.credentialId === credentialId);
    if (!passkey) return failStepUp('Tento bezpečnostní klíč nepatří účtu majitele.');
    const verification = await PasskeyService.verifyAuthResponse(
      req.body, expectedChallenge, passkey.publicKey, passkey.counter,
      req.headers.host || 'localhost:3000', req.protocol);
    if (!verification.verified || !verification.authenticationInfo?.userVerified) {
      return failStepUp('Ověření otiskem/obličejem/PINem zařízení neproběhlo.');
    }
    await (getPrismaClient() as any).passkey.update({
      where: { credentialId },
      data: { counter: BigInt(verification.authenticationInfo.newCounter), lastUsedAt: new Date() },
    }).catch(() => {});
    const session = unlockVault(req, res, {
      method: 'passkey', deviceName: passkey.name || 'Passkey', credentialId,
    });
    await auditVault(req.user as any, 'STEP_UP_OK', `Trezor odemčen otiskem (zařízení „${passkey.name || 'Passkey'}“).`, req.ip);
    res.json({ unlocked: true, expiresAt: new Date(session.expiresAt).toISOString(), method: 'passkey' });
  } catch {
    return failStepUp('Ověření otiskem selhalo.');
  }
});

// Nouzová cesta při ztrátě zařízení: heslo + TOTP (nebo záložní kód).
// Nikdy obejití bez ověření; každé použití se audituje.
router.post('/admin/secret-vault/step-up/totp', stepUpLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  const failEmergency = async () => {
    await auditVault(req.user as any, 'STEP_UP_FAILED', 'Nouzové odemčení trezoru heslem a 2FA selhalo.', req.ip);
    return res.status(403).json({ error: 'Heslo nebo kód 2FA nesedí.' });
  };
  try {
    if (!isPrismaAvailable()) return failEmergency();
    const user = await (getPrismaClient() as any).user.findUnique({ where: { id: (req.user as any).id } });
    if (!user?.totpEnabled || !user.passwordHash) return failEmergency();
    if (!(await AuthService.verifyPassword(user, req.body?.password))) return failEmergency();
    const step = TotpService.verifyTokenStep(user.totpSecret, req.body?.code);
    const backupIndex = step === null
      ? TotpService.findBackupCodeIndex(user.totpBackupCodes || [], req.body?.code) : -1;
    if (step === null && backupIndex < 0) return failEmergency();
    if (backupIndex >= 0) {
      const remaining = [...(user.totpBackupCodes || [])];
      remaining.splice(backupIndex, 1);
      await (getPrismaClient() as any).user.update({
        where: { id: user.id }, data: { totpBackupCodes: remaining },
      }).catch(() => {});
    }
    const session = unlockVault(req, res, { method: 'totp-emergency', deviceName: 'nouzové ověření' });
    await auditVault(req.user as any, 'STEP_UP_OK', 'Trezor odemčen nouzově heslem a kódem 2FA.', req.ip);
    res.json({ unlocked: true, expiresAt: new Date(session.expiresAt).toISOString(), method: 'totp-emergency' });
  } catch {
    return failEmergency();
  }
});

router.post('/admin/secret-vault/step-up/lock', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  vaultStepUpStore.revoke((req as any).signedCookies?.[VAULT_STEP_UP_COOKIE]);
  res.clearCookie(VAULT_STEP_UP_COOKIE, { path: '/api/admin/secret-vault' });
  await auditVault(req.user as any, 'STEP_UP_LOCK', 'Trezor ručně zamčen.', req.ip);
  res.json({ unlocked: false });
});

// Jednosměrný vklad pro Sofii: agentní token se scope vault:write zapíše
// tajemství do trezoru majitele. Číst, listovat ani mazat přes token nejde.
router.post('/agent/vault/deposit', vaultLimiter, noStore, async (req: any, res) => {
  const header = String(req.headers.authorization || '');
  const auth = await authenticateAgentToken(header.replace(/^Bearer\s+/i, ''));
  if (!auth) return res.status(401).json({ error: 'Neplatný agentní token.' });
  if (!agentCan(auth, 'vault:write')) {
    await auditVault(auth.user, 'DENIED', `Agentní vklad bez scope vault:write (token ${auth.token.id}).`, req.ip);
    return res.status(403).json({ error: 'Token nebo role uživatele toto oprávnění nemá.' });
  }
  const input = validateVaultDeposit(req.body);
  if (!input) return res.status(400).json({ error: 'Chybí popisek (max 120 znaků) nebo hodnota (max 8192 znaků).' });
  try {
    const entry = await depositSecret(input, { id: auth.user.id, email: auth.user.email, via: `agent:${auth.token.name}` }, req.ip);
    res.status(201).json({ entry: { id: entry.id, label: entry.label, category: entry.category, createdAt: entry.createdAt } });
  } catch (err) { fail(res, err); }
});

export default router;
