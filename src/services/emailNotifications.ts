import { prisma, isPrismaAvailable } from '../db/prisma';
import { normalizeNotificationPrefs, NOTIFICATION_CATEGORIES } from './notificationCategories';
import { buildNotificationEmail, emailConfig, sendPortalEmail, type MailSender } from './emailService';
import type { PushPayload } from './pushNotificationService';

// E-mailový kanál notifikací: stejné události jako systémové (Web Push)
// upozornění, ale e-mailem na adresu účtu, pokud si ji uživatel pro danou
// kategorii zapnul v profilu. Do e-mailu nikdy nejde obsah zpráv, částky
// ani text dotazu/odpovědi — jen že událost nastala a odkaz na portál.
// Bez nastaveného SMTP se nic neposílá a výsledek to pravdivě říká.

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN'];

export type EmailNotifySender = (userId: string, payload: PushPayload) => Promise<{ sent: number; skipped?: string }>;

export async function sendEmailToUser(
  userId: string,
  payload: PushPayload,
  deps: { client?: any; send?: MailSender; config?: ReturnType<typeof emailConfig> } = {},
): Promise<{ sent: number; skipped?: string }> {
  const cfg = deps.config ?? emailConfig();
  if (!cfg.configured) return { sent: 0, skipped: 'smtp-not-configured' };
  const client = deps.client ?? (isPrismaAvailable() ? (prisma as any) : null);
  if (!client) return { sent: 0, skipped: 'db-unavailable' };
  const user: any = await client.user.findUnique({
    where: { id: userId },
    select: { email: true, status: true, role: true, preferences: true },
  }).catch(() => null);
  if (!user?.email) return { sent: 0, skipped: 'no-user' };
  if (user.status && user.status !== 'ACTIVE') return { sent: 0, skipped: 'account-not-active' };
  const category = NOTIFICATION_CATEGORIES.find(c => c.key === payload.category);
  if (category?.adminOnly && !ADMIN_ROLES.includes(user.role)) return { sent: 0, skipped: 'admin-only' };
  const prefs = normalizeNotificationPrefs(user.preferences?.notificationCategories, user.preferences || undefined);
  if (!prefs[payload.category]?.email) return { sent: 0, skipped: 'category-off' };
  const mail = buildNotificationEmail(payload);
  const result = await sendPortalEmail(user.email, mail.subject, mail.html, mail.text, { config: cfg, send: deps.send });
  return result.sent ? { sent: 1 } : { sent: 0, skipped: result.skipped };
}
