import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NOTIFICATION_CATEGORIES, defaultNotificationPrefs, normalizeNotificationPrefs } from '../src/services/notificationCategories';

assert.ok(NOTIFICATION_CATEGORIES.length >= 9, 'kategorii ma byt aspon 9');
for (const k of ['system','caseReminders','caseUpdates','coparent','sofie','community','articles','legal','security','admin'])
  assert.ok(NOTIFICATION_CATEGORIES.some(c => c.key === k), `chybi kategorie ${k}`);
const legacy = defaultNotificationPrefs({ emailNotifications: false, caseReminders: false });
assert.equal(legacy.system.email, false);
assert.equal(legacy.caseReminders.email, false);
const norm = normalizeNotificationPrefs(JSON.stringify({ articles: { email: true, push: true }, security: { email: false, push: false }, nesmysl: { email: true } }));
assert.equal(norm.articles.email, true);
assert.equal(norm.security.email, true, 'bezpecnost nejde vypnout');
assert.equal(norm.security.push, true);
assert.equal(normalizeNotificationPrefs('rozbity json').system.email, true);

const sw = readFileSync('public/sw.js', 'utf8');
assert.match(sw, /addEventListener\('push'/);
assert.match(sw, /showNotification/);
assert.match(sw, /notificationclick/);
const routes = readFileSync('src/routes/authSecurity/notificationRoutes.ts', 'utf8');
assert.match(routes, /push\/subscribe/);
assert.match(routes, /requireAuth/);
assert.match(routes, /VAPID/);
const svc = readFileSync('src/services/pushNotificationService.ts', 'utf8');
assert.match(svc, /sendNotification/);
// web-push 4 je ciste ESM bez default exportu: default import shodi cely
// server pri startu, proto jen pojmenovane importy.
assert.doesNotMatch(svc, /import\s+\w+\s+from\s+'web-push'/, 'web-push nema default export');
assert.match(svc, /import\s*\{[^}]*sendNotification[^}]*setVapidDetails[^}]*\}\s*from\s*'web-push'/);
const wp: any = await import('web-push');
assert.equal(typeof wp.sendNotification, 'function');
assert.equal(typeof wp.setVapidDetails, 'function');
assert.equal(wp.default, undefined, 'web-push 4 nesmi mit default export');
const vapid = wp.generateVAPIDKeys();
wp.setVapidDetails('mailto:sam@tatovacesta.cz', vapid.publicKey, vapid.privateKey);
assert.match(svc, /410/, 'mrtve odbery se musi mazat');
assert.match(svc, /category-off/);
const tab = readFileSync('src/components/private/profile/NotificationsTab.tsx', 'utf8');
assert.match(tab, /Zapnout systémové notifikace/);
assert.match(tab, /NOTIFICATION_CATEGORIES/);
assert.match(tab, /min-h-11/);
const schema = readFileSync('prisma/schema.prisma', 'utf8');
assert.match(schema, /model PushSubscription/);
assert.match(schema, /notificationCategories/);
const mig = readFileSync('prisma/migrations/20261219_systemove_notifikace_push/migration.sql', 'utf8');
assert.match(mig, /PushSubscription/);
const env = readFileSync('.env.example', 'utf8');
assert.match(env, /VAPID_PUBLIC_KEY=/);
assert.doesNotMatch(env, /VAPID_PRIVATE_KEY=\S/, 'soukromy klic nesmi byt v .env.example');
console.log('systemove-notifikace-kategorie PASS');
