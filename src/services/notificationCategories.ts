// Jediny zdroj pravdy pro kategorie notifikaci (klient i server).
export type NotificationCategoryKey =
  | 'system' | 'caseReminders' | 'caseUpdates' | 'coparent' | 'sofie' | 'privateMessages'
  | 'community' | 'articles' | 'legal' | 'security' | 'admin';
export interface NotificationCategory { key: NotificationCategoryKey; label: string; description: string; defaultEmail: boolean; defaultPush: boolean; locked?: boolean; adminOnly?: boolean }
export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  { key: 'system', label: 'Novinky a změny portálu', description: 'Důležité novinky, nové funkce a změny v portálu Táta má právo.', defaultEmail: true, defaultPush: true },
  { key: 'caseReminders', label: 'Termíny a kalendář péče', description: 'Nadcházející jednání OSPOD, soudní stání, lhůty a předávání dětí.', defaultEmail: true, defaultPush: true },
  { key: 'caseUpdates', label: 'Změny v mém spisu', description: 'Nové dokumenty, události, úkoly a změny v osobním spisu.', defaultEmail: true, defaultPush: true },
  { key: 'coparent', label: 'Spolurodič (CoParent)', description: 'Zprávy, žádosti o schválení výdajů a změny v CoParent Hubu.', defaultEmail: true, defaultPush: true },
  { key: 'sofie', label: 'Odpověď Sofie', description: 'Když Sofie odpoví na dotaz z fronty nebo dokončí zadanou analýzu.', defaultEmail: true, defaultPush: true },
  { key: 'privateMessages', label: 'Soukromé zprávy', description: 'Nová soukromá zpráva od jiného uživatele portálu.', defaultEmail: false, defaultPush: true },
  { key: 'community', label: 'Komunita a fórum', description: 'Odpovědi na vaše příspěvky a nové reakce v komunitě.', defaultEmail: false, defaultPush: true },
  { key: 'articles', label: 'Nové články a témata', description: 'Nové články o vývoji portálu, tématech, komunitě a partnerech.', defaultEmail: false, defaultPush: false },
  { key: 'legal', label: 'Právo a judikatura', description: 'Změny zákonů a nová judikatura k opatrovnickým věcem.', defaultEmail: false, defaultPush: false },
  { key: 'security', label: 'Bezpečnost účtu', description: 'Přihlášení z nového zařízení, změny hesla a zabezpečení. E-mail posíláme vždy.', defaultEmail: true, defaultPush: true, locked: true },
  { key: 'admin', label: 'Administrace a provoz', description: 'Provozní upozornění pro administrátory a tým portálu.', defaultEmail: true, defaultPush: true, adminOnly: true },
];
export type NotificationPrefs = Record<NotificationCategoryKey, { email: boolean; push: boolean }>;
export function defaultNotificationPrefs(legacy?: { emailNotifications?: boolean; caseReminders?: boolean }): NotificationPrefs {
  const out = {} as NotificationPrefs;
  for (const c of NOTIFICATION_CATEGORIES) out[c.key] = { email: c.defaultEmail, push: c.defaultPush };
  if (legacy?.emailNotifications !== undefined) out.system.email = legacy.emailNotifications === true;
  if (legacy?.caseReminders !== undefined) out.caseReminders.email = legacy.caseReminders === true;
  out.security = { email: true, push: true };
  return out;
}
export function normalizeNotificationPrefs(input: unknown, legacy?: { emailNotifications?: boolean; caseReminders?: boolean }): NotificationPrefs {
  const out = defaultNotificationPrefs(legacy);
  let obj: any = input;
  if (typeof input === 'string') { try { obj = JSON.parse(input); } catch { return out; } }
  if (!obj || typeof obj !== 'object') return out;
  for (const c of NOTIFICATION_CATEGORIES) {
    const v = obj[c.key];
    if (v && typeof v === 'object') {
      if (typeof v.email === 'boolean') out[c.key].email = v.email;
      if (typeof v.push === 'boolean') out[c.key].push = v.push;
    }
  }
  out.security = { email: true, push: true };
  return out;
}
export function isNotificationCategory(k: unknown): k is NotificationCategoryKey {
  return NOTIFICATION_CATEGORIES.some(c => c.key === k);
}
