// Katalog očekávaných tajemství portálu (19. 12. 2026, pokyn Jiřího:
// „Ukladej všechny klíče a tajemství do trezoru.“).
// Alias = popisek záznamu v trezoru i název proměnné prostředí.
// Bootstrap tajemství musí zůstat v serverovém .env, protože bez nich
// nejde trezor ani databázi otevřít; všechna ostatní patří do trezoru
// a backend si je z něj čte sám (fallback .env jen jako záloha).

export interface ExpectedSecret {
  alias: string;
  envVars: string[];
  purpose: string;
  category: 'klic' | 'token' | 'heslo' | 'ostatni';
  bootstrap?: boolean;
  optional?: boolean;
  note?: string;
}

export const EXPECTED_SECRETS: ExpectedSecret[] = [
  // --- Bootstrap: minimum, bez kterého trezor/DB nejde otevřít ---
  { alias: 'SECRET_VAULT_KEY', envVars: ['SECRET_VAULT_KEY'], purpose: 'Šifrovací klíč trezoru (AES-256-GCM). Bez něj je trezor uzavřený.', category: 'klic', bootstrap: true, note: 'Zálohovat mimo server; ztráta = ztráta obsahu trezoru.' },
  { alias: 'DATABASE_URL', envVars: ['DATABASE_URL'], purpose: 'Připojení k databázi, ve které trezor žije.', category: 'heslo', bootstrap: true },
  { alias: 'JWT_SECRET', envVars: ['JWT_SECRET'], purpose: 'Podpis přihlašovacích tokenů a cookie; potřeba před otevřením trezoru.', category: 'klic', bootstrap: true },
  { alias: 'TOTP_ENCRYPTION_KEY', envVars: ['TOTP_ENCRYPTION_KEY'], purpose: 'Šifrování TOTP secretů v DB (bez něj se použije SECRET_VAULT_KEY).', category: 'klic', bootstrap: true, optional: true },
  { alias: 'POSTGRES_PASSWORD', envVars: ['POSTGRES_PASSWORD'], purpose: 'Heslo databázového kontejneru (docker-compose).', category: 'heslo', bootstrap: true, optional: true },

  // --- Mapy a geo ---
  { alias: 'MAPY_API_KEY', envVars: ['MAPY_API_KEY'], purpose: 'Mapy.cz API: geokódování adres, reverzní geokódování, našeptávač míst.', category: 'klic' },
  { alias: 'GEOAPIFY_API_KEY', envVars: ['GEOAPIFY_API_KEY'], purpose: 'Geoapify (zatím se v kódu nepoužívá, jen připravený alias).', category: 'klic', optional: true },

  // --- Státní data ---
  { alias: 'ESBIRKA_API_KEY', envVars: ['ESBIRKA_API_KEY'], purpose: 'e-Sbírka API klíč pro synchronizaci předpisů.', category: 'klic' },

  // --- AI poskytovatelé ---
  { alias: 'GEMINI_API_KEY', envVars: ['GEMINI_API_KEY'], purpose: 'Google Gemini API (AI asistent portálu a analýzy).', category: 'klic' },
  { alias: 'GEMINI_API_KEY_2', envVars: ['GEMINI_API_KEY_2'], purpose: 'Záložní Gemini API klíč.', category: 'klic', optional: true },
  { alias: 'GROQ_API_KEY', envVars: ['GROQ_API_KEY'], purpose: 'Groq API (záložní AI poskytovatel).', category: 'klic', optional: true },
  { alias: 'XAI_API_KEY', envVars: ['XAI_API_KEY', 'GROK_API_KEY'], purpose: 'xAI/Grok API (záložní AI poskytovatel).', category: 'klic', optional: true },
  { alias: 'OPENAI_API_KEY', envVars: ['OPENAI_API_KEY'], purpose: 'OpenAI API (pokud se používá).', category: 'klic', optional: true },

  // --- Pošta ---
  { alias: 'SMTP_PASS', envVars: ['SMTP_PASS'], purpose: 'SMTP heslo pro odesílání e-mailů portálu.', category: 'heslo' },
  { alias: 'MAILCOW_API_KEY', envVars: ['MAILCOW_API_KEY'], purpose: 'Mailcow API pro správu schránek.', category: 'klic', optional: true },

  // --- Integrace a publikování ---
  { alias: 'GITHUB_TOKEN', envVars: ['GITHUB_TOKEN'], purpose: 'GitHub token publikování z administrace (jen toto repo).', category: 'token', optional: true },
  { alias: 'GOOGLE_CLIENT_SECRET', envVars: ['GOOGLE_CLIENT_SECRET'], purpose: 'OAuth client secret přihlášení přes Google.', category: 'heslo' },
  { alias: 'MICROSOFT_CLIENT_SECRET', envVars: ['MICROSOFT_CLIENT_SECRET'], purpose: 'OAuth client secret přihlášení přes Microsoft.', category: 'heslo', optional: true },
  { alias: 'WEBHOOK_SECRET', envVars: ['WEBHOOK_SECRET'], purpose: 'Ověření příchozích webhooků (deploy).', category: 'heslo', optional: true },
  { alias: 'SYNTHESIS_API_KEY', envVars: ['SYNTHESIS_API_KEY'], purpose: 'API klíč projektu pro Synthesis Control.', category: 'klic', optional: true },
  { alias: 'SYNTHESIS_LICENCE_KEY', envVars: ['SYNTHESIS_LICENCE_KEY'], purpose: 'Licenční klíč instalace Synthesis (jiný než API klíč).', category: 'klic', optional: true },
  { alias: 'NOTION_API_KEY', envVars: ['NOTION_API_KEY', 'NOTION_TOKEN'], purpose: 'Notion integrace (auditní zrcadlení).', category: 'token', optional: true },
  { alias: 'VERCEL_API_TOKEN', envVars: ['VERCEL_API_TOKEN'], purpose: 'Vercel API pro správu DNS.', category: 'token', optional: true },
  { alias: 'VAPID_PRIVATE_KEY', envVars: ['VAPID_PRIVATE_KEY'], purpose: 'Web Push VAPID soukromý klíč.', category: 'klic', optional: true },
  { alias: 'MINIO_SECRET_KEY', envVars: ['MINIO_SECRET_KEY', 'S3_SECRET_KEY', 'AWS_SECRET_ACCESS_KEY'], purpose: 'Objektové úložiště MinIO/S3 (dokumenty).', category: 'heslo', optional: true },
];

export const BOOTSTRAP_SECRETS = EXPECTED_SECRETS.filter((s) => s.bootstrap);
export const VAULT_SECRETS = EXPECTED_SECRETS.filter((s) => !s.bootstrap);

export function findExpectedSecret(alias: string): ExpectedSecret | null {
  const wanted = String(alias || '').trim().toUpperCase();
  return EXPECTED_SECRETS.find((s) => s.alias === wanted) || null;
}

// Agentní tokeny a hesla uživatelů se do trezoru jako konfigurace
// nepatří: v DB jsou jen hashe, hodnotu nelze zpětně získat ani
// backend ji nepotřebuje číst. Do trezoru patří jen ruční záloha
// vydaného tokenu (popisek volný), Sofie ji pak nikdy nečte.
export const HASHED_SECRETS_NOTE =
  'Agentní tokeny a hesla uživatelů jsou v databázi jen jako hash — hodnotu nelze zpětně získat a backend ji jako konfiguraci nečte. Zálohu vydaného tokenu si majitel může uložit do trezoru ručně.';
