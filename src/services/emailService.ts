import nodemailer from 'nodemailer';
import { resolveSecret } from './vaultConfigService';
import type { PushPayload } from './pushNotificationService';

// Odesílání e-mailů portálu přes SMTP (Mailcow). Bez nastaveného SMTP
// v serverovém prostředí se nic neposílá a volající to pozná z výsledku —
// nikdy se netvrdí úspěch, který nenastal. Do logu nejde adresa příjemce
// ani obsah zprávy.

export interface EmailConfig { host: string; port: number; user: string; pass: string; from: string; secure: boolean; configured: boolean }

export function emailConfig(env: NodeJS.ProcessEnv = process.env): EmailConfig {
  const host = (env.SMTP_HOST || '').trim();
  const port = Number(env.SMTP_PORT) || 0;
  const user = (env.SMTP_USER || '').trim();
  const pass = env.SMTP_PASS || '';
  const from = (env.SMTP_FROM || user).trim();
  // 465 = implicitní TLS, 587 = STARTTLS (secure false, nodemailer povýší).
  const secure = env.SMTP_SECURE === 'true' || port === 465;
  return { host, port, user, pass, from, secure, configured: Boolean(host && port && user && pass && from) };
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export type MailSender = (mail: { from: string; to: string; subject: string; html: string; text: string }) => Promise<unknown>;

let cachedTransporter: ReturnType<typeof nodemailer.createTransport> | null = null;
let cachedTransporterKey = '';
function defaultSender(cfg: EmailConfig): MailSender {
  const key = `${cfg.host}:${cfg.port}:${cfg.user}:${cfg.pass.length}`;
  if (!cachedTransporter || cachedTransporterKey !== key) {
    cachedTransporterKey = key;
    cachedTransporter = nodemailer.createTransport({
      host: cfg.host, port: cfg.port, secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
    });
  }
  const transporter = cachedTransporter;
  return (mail) => transporter.sendMail(mail);
}

export async function sendPortalEmail(
  to: string, subject: string, html: string, text: string,
  deps: { config?: EmailConfig; send?: MailSender } = {},
): Promise<{ sent: boolean; skipped?: string }> {
  let cfg = deps.config ?? emailConfig();
  // SMTP heslo patří do trezoru (SMTP_PASS); .env je jen fallback.
  if (!deps.config) {
    const fromVault = await resolveSecret('SMTP_PASS').catch(() => ({ value: null }));
    if (fromVault.value) cfg = emailConfig({ ...process.env, SMTP_PASS: fromVault.value });
  }
  if (!cfg.configured) return { sent: false, skipped: 'smtp-not-configured' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to || ''))) return { sent: false, skipped: 'invalid-recipient' };
  try {
    await (deps.send ?? defaultSender(cfg))({
      from: `"Táta má právo" <${cfg.from}>`, to, subject, html, text,
    });
    return { sent: true };
  } catch {
    console.error('Odeslání e-mailu portálu selhalo (SMTP).');
    return { sent: false, skipped: 'send-failed' };
  }
}

const BASE_URL = 'https://tatovacesta.cz';
function safePortalUrl(url?: string): string {
  const path = url && url.startsWith('/') && !url.startsWith('//') ? url : '/';
  return `${BASE_URL}${path}`;
}

/** E-mail z notifikační události: jen nadpis, obecná věta a odkaz na portál. */
export function buildNotificationEmail(payload: PushPayload): { subject: string; html: string; text: string } {
  const link = safePortalUrl(payload.url);
  const subject = `${payload.title} — Táta má právo`;
  const text = `${payload.body}\n\nOtevřít portál: ${link}\n\nNastavení e-mailových notifikací najdete v profilu na portálu Táta má právo. Informace na portálu nejsou právní poradenství.`;
  const html = `<div style="font-family:Arial,sans-serif;color:#0f172a;max-width:560px">`
    + `<h1 style="font-size:20px">${escapeHtml(payload.title)}</h1>`
    + `<p>${escapeHtml(payload.body)}</p>`
    + `<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#1e3a8a;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Otevřít portál Táta má právo</a></p>`
    + `<p style="color:#64748b;font-size:14px">Nastavení e-mailových notifikací najdete v profilu na portálu. Informace na portálu nejsou právní poradenství.</p></div>`;
  return { subject, html, text };
}

/**
 * E-mail s pozvánkou do CoParent prostoru: kód, role česky, platnost 48 h
 * a odkaz na portál. Přijmout ji může jen účet s pozvaným e-mailem (hlavním
 * nebo propojeným Google/Microsoft). Vše interpolované se escapuje.
 */
export function buildCoParentInviteEmail(input: {
  code: string;
  roleLabel: string;
  expiresAt: Date;
  inviterName?: string | null;
}): { subject: string; html: string; text: string } {
  const link = safePortalUrl('/coparent-hub');
  const expiresLabel = new Date(input.expiresAt).toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' });
  const inviter = String(input.inviterName || '').trim();
  const intro = inviter
    ? `${inviter} vás pozval(a) do společného prostoru CoParent na portálu Táta má právo.`
    : 'Byli jste pozváni do společného prostoru CoParent na portálu Táta má právo.';
  const subject = 'Pozvánka do CoParent prostoru — Táta má právo';
  const text = [
    'Dobrý den,',
    '',
    intro,
    `Vaše role v prostoru: ${input.roleLabel}.`,
    '',
    `Kód pozvánky: ${input.code}`,
    `Kód platí 48 hodin, do ${expiresLabel}.`,
    '',
    `Pozvánku přijmete na portálu: ${link}`,
    'Přihlásit se musíte účtem, jehož e-mail odpovídá adrese, na kterou byla pozvánka vytvořena (platí i propojený Google/Microsoft e-mail v profilu). V CoParent Hubu pak v Nastavení zadáte kód pozvánky.',
    '',
    'Pokud jste pozvánku nečekali, e-mail ignorujte — bez vašeho přijetí se nic nesdílí.',
    'Informace na portálu nejsou právní poradenství.',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;color:#0f172a;max-width:560px">`
    + `<h1 style="font-size:20px">Pozvánka do CoParent prostoru</h1>`
    + `<p>Dobrý den,</p>`
    + `<p>${escapeHtml(intro)}</p>`
    + `<p>Vaše role v prostoru: <strong>${escapeHtml(input.roleLabel)}</strong>.</p>`
    + `<p style="font-size:28px;font-weight:bold;letter-spacing:2px;font-family:monospace;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:12px;padding:14px 20px;text-align:center">${escapeHtml(input.code)}</p>`
    + `<p>Kód platí <strong>48 hodin</strong>, do ${escapeHtml(expiresLabel)}.</p>`
    + `<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#1e3a8a;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Otevřít CoParent Hub</a></p>`
    + `<p>Přihlásit se musíte účtem, jehož e-mail odpovídá adrese, na kterou byla pozvánka vytvořena (platí i propojený Google/Microsoft e-mail v profilu). V CoParent Hubu pak v Nastavení zadáte kód pozvánky.</p>`
    + `<p style="color:#64748b;font-size:14px">Pokud jste pozvánku nečekali, e-mail ignorujte — bez vašeho přijetí se nic nesdílí. Informace na portálu nejsou právní poradenství.</p></div>`;
  return { subject, html, text };
}

const sendEmail = async (to: string, subject: string, html: string, text: string) =>
  (await sendPortalEmail(to, subject, html, text)).sent;

export const sendWelcomeEmail = (email: string, name: string) => {
  const html = `<h1>Vítejte v Táta má právo, ${escapeHtml(name)}!</h1><p>Děkujeme za registraci.</p>`;
  return sendEmail(email, 'Vítejte v Táta má právo', html, `Vítejte v Táta má právo, ${name}! Děkujeme za registraci.`);
};

export const sendPasswordResetEmail = (email: string, name: string, newPassword: string) => {
  const html = `<h1>Reset hesla</h1><p>Ahoj ${escapeHtml(name)}, tvoje nové heslo je: <strong>${escapeHtml(newPassword)}</strong></p><p>Po přihlášení si heslo hned změň.</p>`;
  return sendEmail(email, 'Reset hesla - Táta má právo', html, `Ahoj ${name}, tvoje nové heslo je: ${newPassword}. Po přihlášení si heslo hned změň.`);
};

export const sendAccountDeletedEmail = (email: string, name: string) => {
  const html = `<h1>Účet byl smazán</h1><p>Ahoj ${escapeHtml(name)}, tvůj účet byl úspěšně smazán.</p>`;
  return sendEmail(email, 'Smazání účtu - Táta má právo', html, `Ahoj ${name}, tvůj účet byl úspěšně smazán.`);
};

export const sendQuickCreateEmail = (email: string, name: string, tempPassword: string) => {
  const html = `
    <h1>Váš účet na Táta má právo byl vytvořen</h1>
    <p>Ahoj ${escapeHtml(name)},</p>
    <p>Váš účet byl úspěšně vytvořen. Níže naleznete své přihlašovací údaje:</p>
    <ul>
      <li><strong>E-mail:</strong> ${escapeHtml(email)}</li>
      <li><strong>Heslo:</strong> ${escapeHtml(tempPassword)}</li>
    </ul>
    <p>Přihlásit se můžete na adrese: <a href="https://tatovacesta.cz/login">https://tatovacesta.cz/login</a></p>
    <p>Doporučujeme si heslo po prvním přihlášení změnit.</p>
  `;
  const text = `Ahoj ${name}, váš účet na Táta má právo byl vytvořen. E-mail: ${email}, heslo: ${tempPassword}. Přihlášení: https://tatovacesta.cz/login — po prvním přihlášení si heslo změňte.`;
  return sendEmail(email, 'Váš účet na Táta má právo byl vytvořen', html, text);
};
