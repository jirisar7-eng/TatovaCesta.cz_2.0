import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth, AuthenticatedRequest } from '../middleware/authMiddleware';
import { authenticateAgentToken, agentCan } from '../services/agentTokenService';
import { isVaultOwner, validateVaultDeposit } from '../services/secretVaultCrypto';
import {
  VaultError, auditVault, deleteSecret, depositSecret, listSecrets, revealSecret,
} from '../services/secretVaultService';

// Zabezpečená složka tajemství majitele (19. 12. 2026). Montuje se na /api.
// Session část jen pro majitele (SUPER_ADMIN_OWNER + jeho e-mail + 2FA přes
// requireAuth), agentní část jen zápis se scope vault:write. Odpovědi se
// nikdy nekešují a hodnota se vrací jen při výslovném odhalení majitelem.
const router = Router();

const vaultLimiter = process.env.NODE_ENV === 'test'
  ? ((_req: any, _res: any, next: any) => next())
  : rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false });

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

router.get('/admin/secret-vault', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  try { res.json({ entries: await listSecrets(req.user, req.ip) }); } catch (err) { fail(res, err); }
});

router.post('/admin/secret-vault', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  const input = validateVaultDeposit(req.body);
  if (!input) return res.status(400).json({ error: 'Chybí popisek (max 120 znaků) nebo hodnota (max 8192 znaků).' });
  try {
    const entry = await depositSecret(input, { id: (req.user as any).id, email: (req.user as any).email, via: 'owner' }, req.ip);
    res.status(201).json({ entry });
  } catch (err) { fail(res, err); }
});

router.post('/admin/secret-vault/:id/reveal', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  try { res.json(await revealSecret(req.user, String(req.params.id), req.ip)); } catch (err) { fail(res, err); }
});

router.delete('/admin/secret-vault/:id', vaultLimiter, noStore, requireAuth as any, requireVaultOwner, async (req: AuthenticatedRequest, res) => {
  try { res.json(await deleteSecret(req.user, String(req.params.id), req.ip)); } catch (err) { fail(res, err); }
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
