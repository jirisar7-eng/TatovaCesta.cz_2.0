import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { emailConfig, buildNotificationEmail, escapeHtml, sendPortalEmail } from '../src/services/emailService';
import { sendEmailToUser } from '../src/services/emailNotifications';
import { notifyUser, coparentMessagePush, privateMessagePush, runReminderSweep } from '../src/services/pushEvents';

// Konfigurace SMTP: bez env nenastaveno, 465 implicitní TLS, 587 STARTTLS.
assert.equal(emailConfig({} as any).configured, false);
assert.equal(emailConfig({ SMTP_HOST: 'mail.example', SMTP_PORT: '465', SMTP_USER: 'u', SMTP_PASS: 'p' } as any).secure, true);
assert.equal(emailConfig({ SMTP_HOST: 'mail.example', SMTP_PORT: '587', SMTP_USER: 'u', SMTP_PASS: 'p' } as any).secure, false);
assert.equal(emailConfig({ SMTP_HOST: 'mail.example', SMTP_PORT: '587', SMTP_USER: 'u', SMTP_PASS: 'p', SMTP_FROM: 'info@tatovacesta.cz' } as any).from, 'info@tatovacesta.cz');

// E-mail z události: odkaz jen na portál, HTML escapované, žádný obsah zpráv.
const mail = buildNotificationEmail({ ...privateMessagePush(), title: '<script>x</script>' });
assert.match(mail.html, /https:\/\/tatovacesta\.cz\/portal\/zpravy/);
assert.doesNotMatch(mail.html, /<script>/);
assert.equal(escapeHtml('<a href="x">'), '&lt;a href=&quot;x&quot;&gt;');
assert.match(buildNotificationEmail({ ...coparentMessagePush(), url: '//zlo.example' }).text, /https:\/\/tatovacesta\.cz\//);

// Bez SMTP se nic neposílá a výsledek to říká.
assert.deepEqual(await sendPortalEmail('a@b.cz', 's', 'h', 't', { config: emailConfig({} as any) }),
  { sent: false, skipped: 'smtp-not-configured' });

const cfg = emailConfig({ SMTP_HOST: 'mail.example', SMTP_PORT: '587', SMTP_USER: 'u', SMTP_PASS: 'p', SMTP_FROM: 'info@tatovacesta.cz' } as any);
function fakeClient(user: any) {
  return { user: { findUnique: async () => user } };
}
const sentMails: any[] = [];
const send = async (m: any) => { sentMails.push(m); };

// Kategorie zapnutá (coparent výchozí e-mail ano) -> pošle na adresu účtu.
let r = await sendEmailToUser('u1', coparentMessagePush(), {
  config: cfg, send, client: fakeClient({ email: 'otec@example.cz', status: 'ACTIVE', role: 'USER', preferences: null }),
});
assert.equal(r.sent, 1);
assert.equal(sentMails[0].to, 'otec@example.cz');
assert.match(sentMails[0].subject, /CoParent/);

// Soukromé zprávy mají e-mail výchozí vypnutý -> neposílá, dokud si ho uživatel nezapne.
r = await sendEmailToUser('u1', privateMessagePush(), {
  config: cfg, send, client: fakeClient({ email: 'otec@example.cz', status: 'ACTIVE', role: 'USER', preferences: null }),
});
assert.deepEqual(r, { sent: 0, skipped: 'category-off' });
r = await sendEmailToUser('u1', privateMessagePush(), {
  config: cfg, send,
  client: fakeClient({ email: 'otec@example.cz', status: 'ACTIVE', role: 'USER', preferences: { notificationCategories: JSON.stringify({ privateMessages: { email: true, push: true } }) } }),
});
assert.equal(r.sent, 1);

// Pozastavený účet a admin kategorie pro běžného uživatele se neposílají.
r = await sendEmailToUser('u1', coparentMessagePush(), {
  config: cfg, send, client: fakeClient({ email: 'otec@example.cz', status: 'SUSPENDED', role: 'USER', preferences: null }),
});
assert.equal(r.skipped, 'account-not-active');
r = await sendEmailToUser('u1', { title: 'Provoz', body: 'x', url: '/', category: 'admin' }, {
  config: cfg, send, client: fakeClient({ email: 'otec@example.cz', status: 'ACTIVE', role: 'USER', preferences: null }),
});
assert.equal(r.skipped, 'admin-only');

// notifyUser: push i e-mail nezávisle, selhání jednoho neshodí druhý.
const both = await notifyUser('u1', coparentMessagePush(),
  async () => { throw new Error('push down'); },
  async () => ({ sent: 1 }));
assert.equal(both.emailSent, 1);
assert.equal(both.skipped, undefined);

// Připomínka termínu: e-mail sám stačí k označení, neposílá se opakovaně.
let marked = 0;
const sweepClient = {
  caseDeadline: {
    findMany: async () => [{ id: 'd1', title: 'Odvolání', dueDate: new Date(Date.now() + 3600_000), case: { ownerId: 'u1' } }],
    update: async () => { marked++; },
  },
  caseEvent: { findMany: async () => [], update: async () => {} },
};
const sweep = await runReminderSweep(new Date(), {
  client: sweepClient,
  send: async () => ({ sent: 0, removed: 0, skipped: 'no-subscription' }),
  sendEmail: async () => ({ sent: 1 }),
});
assert.equal(sweep.emailSent, 1);
assert.equal(marked, 1, 'po odeslání e-mailem se připomínka označí a neopakuje');

// Zapojení v kódu: všechny události jdou přes notifyPush/notifyUser,
// zkušební e-mail a stav SMTP v API, tlačítko v profilu.
const pushEvents = readFileSync('src/services/pushEvents.ts', 'utf8');
assert.match(pushEvents, /sendEmailToUser/);
const routes = readFileSync('src/routes/authSecurity/notificationRoutes.ts', 'utf8');
assert.match(routes, /\/api\/notifications\/email\/test/);
assert.match(routes, /emailConfigured/);
const tab = readFileSync('src/components/private/profile/NotificationsTab.tsx', 'utf8');
assert.match(tab, /Poslat zkušební e-mail/);
const emailService = readFileSync('src/services/emailService.ts', 'utf8');
assert.doesNotMatch(emailService, /console\.log\(`Email sent to/, 'adresa příjemce nepatří do logu');

console.log('email-notifikace: PASS');
