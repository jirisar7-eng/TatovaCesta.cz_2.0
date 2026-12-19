// web-push 4 je ciste ESM bez default exportu; default import shodi server
// pri startu (SyntaxError: does not provide an export named 'default').
import { sendNotification, setVapidDetails } from 'web-push';
import { prisma, isPrismaAvailable } from '../db/prisma';
import { normalizeNotificationPrefs, type NotificationCategoryKey } from './notificationCategories';

export function pushConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY || '';
  const privateKey = process.env.VAPID_PRIVATE_KEY || '';
  const subject = process.env.VAPID_SUBJECT || 'mailto:sam@tatovacesta.cz';
  return { publicKey, privateKey, subject, configured: Boolean(publicKey && privateKey) };
}
export interface PushPayload { title: string; body: string; url?: string; category: NotificationCategoryKey; tag?: string }
// Odesle systemovou (Web Push) notifikaci na vsechna zarizeni uzivatele,
// pokud ji ma pro danou kategorii zapnutou. Mrtve odbery (404/410) maze.
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<{ sent: number; removed: number; skipped?: string }> {
  const cfg = pushConfig();
  if (!cfg.configured) return { sent: 0, removed: 0, skipped: 'push-not-configured' };
  if (!isPrismaAvailable()) return { sent: 0, removed: 0, skipped: 'db-unavailable' };
  const pref: any = await (prisma as any).userPreference.findUnique({ where: { userId } }).catch(() => null);
  const prefs = normalizeNotificationPrefs(pref?.notificationCategories, pref || undefined);
  if (!prefs[payload.category]?.push) return { sent: 0, removed: 0, skipped: 'category-off' };
  const subs: any[] = await (prisma as any).pushSubscription.findMany({ where: { userId } });
  if (!subs.length) return { sent: 0, removed: 0, skipped: 'no-subscription' };
  setVapidDetails(cfg.subject, cfg.publicKey, cfg.privateKey);
  const body = JSON.stringify({ title: payload.title, body: payload.body, url: payload.url || '/', category: payload.category, tag: payload.tag || payload.category });
  let sent = 0, removed = 0;
  for (const s of subs) {
    try {
      await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, body, { TTL: 86400 });
      sent++;
    } catch (e: any) {
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await (prisma as any).pushSubscription.delete({ where: { id: s.id } }).catch(() => {});
        removed++;
      }
    }
  }
  return { sent, removed };
}
