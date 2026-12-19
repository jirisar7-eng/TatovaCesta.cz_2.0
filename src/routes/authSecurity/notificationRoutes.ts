import express from 'express';
import { prisma, isPrismaAvailable } from '../../db/prisma';
import { requireAuth, AuthenticatedRequest } from '../../middleware/authMiddleware';
import { pushConfig, sendPushToUser } from '../../services/pushNotificationService';
import { NOTIFICATION_CATEGORIES } from '../../services/notificationCategories';

const router = express.Router();

// Stav systemovych (Web Push) notifikaci pro prihlaseneho uzivatele.
router.get('/api/notifications/push/status', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  const cfg = pushConfig();
  let devices = 0;
  if (isPrismaAvailable() && req.user?.id) {
    devices = await (prisma as any).pushSubscription.count({ where: { userId: req.user.id } }).catch(() => 0);
  }
  res.json({ configured: cfg.configured, publicKey: cfg.configured ? cfg.publicKey : null, devices, categories: NOTIFICATION_CATEGORIES });
});

// Ulozeni odberu tohoto zarizeni.
router.post('/api/notifications/push/subscribe', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });
  if (!pushConfig().configured) return res.status(503).json({ error: 'Systémové notifikace zatím nejsou na serveru nastavené (chybí VAPID klíče).' });
  const { endpoint, keys } = req.body || {};
  if (typeof endpoint !== 'string' || !endpoint.startsWith('https://') || typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string') {
    return res.status(400).json({ error: 'Neplatný odběr notifikací.' });
  }
  if (!isPrismaAvailable()) return res.status(503).json({ error: 'Databáze není dostupná.' });
  const ua = String(req.headers['user-agent'] || '').slice(0, 300);
  await (prisma as any).pushSubscription.upsert({
    where: { endpoint },
    update: { userId: req.user.id, p256dh: keys.p256dh, auth: keys.auth, userAgent: ua },
    create: { userId: req.user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth, userAgent: ua },
  });
  await (prisma as any).userPreference.upsert({
    where: { userId: req.user.id }, update: { pushNotifications: true }, create: { userId: req.user.id, pushNotifications: true },
  }).catch(() => {});
  res.json({ success: true });
});

// Odhlaseni tohoto zarizeni.
router.post('/api/notifications/push/unsubscribe', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });
  const endpoint = req.body?.endpoint;
  if (isPrismaAvailable() && typeof endpoint === 'string') {
    await (prisma as any).pushSubscription.deleteMany({ where: { endpoint, userId: req.user.id } }).catch(() => {});
  }
  res.json({ success: true });
});

// Zkusebni systemova notifikace na vlastni zarizeni.
router.post('/api/notifications/push/test', requireAuth as any, async (req: AuthenticatedRequest, res) => {
  if (!req.user?.id) return res.status(401).json({ error: 'Unauthorized' });
  const result = await sendPushToUser(req.user.id, {
    title: 'Táta má právo', body: 'Zkušební systémová notifikace funguje.', url: '/portal/profil', category: 'system', tag: 'test',
  });
  if (result.skipped === 'push-not-configured') return res.status(503).json({ error: 'Systémové notifikace zatím nejsou na serveru nastavené (chybí VAPID klíče).' });
  if (result.skipped === 'no-subscription') return res.status(400).json({ error: 'Toto zařízení zatím nemá zapnuté systémové notifikace.' });
  res.json({ success: result.sent > 0, ...result });
});

export default router;
