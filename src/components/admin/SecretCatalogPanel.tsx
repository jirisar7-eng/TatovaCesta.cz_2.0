import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

// Přehled očekávaných tajemství podle aliasů: nastaveno/chybí, zdroj
// (trezor/.env/bootstrap), poslední použití a ověření. Nikdy hodnoty.
// Chybějící se doplní jedním místem — formulářem trezoru s předvyplněným
// aliasem; hodnotu z .env lze přesunout do trezoru uvnitř serveru.
export interface SecretStatus {
  alias: string; purpose: string; bootstrap: boolean; optional: boolean;
  note?: string; source: string; inVault: boolean; inEnv: boolean;
  lastUsedAt: string | null; lastVerifiedAt: string | null;
}

const SOURCE_LABELS: Record<string, string> = {
  vault: 'v trezoru',
  env: 'jen v .env — přesunout do trezoru',
  missing: 'chybí',
  'bootstrap-env': 'bootstrap v .env (správně)',
  'bootstrap-missing': 'bootstrap chybí v .env!',
};

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('cs-CZ') : '—');

export const SecretCatalogPanel: React.FC<{ onPrefill: (alias: string) => void; refreshKey: number }> = ({ onPrefill, refreshKey }) => {
  const [secrets, setSecrets] = useState<SecretStatus[]>([]);
  const [hashedNote, setHashedNote] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/secret-vault/catalog', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Přehled tajemství se nepodařilo načíst.');
      setSecrets(data.secrets || []);
      setHashedNote(data.hashedNote || '');
      setError('');
    } catch (err: any) { setError(err.message || 'Přehled tajemství se nepodařilo načíst.'); }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  const migrate = async (alias: string) => {
    setBusy(alias); setNotice('');
    try {
      const res = await fetch('/api/admin/secret-vault/migrate-env', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alias }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Přesun selhal.');
      setNotice(data.migrated ? `${alias} přesunuto z .env do trezoru.` : `${alias}: ${data.reason || 'nepřesunuto.'}`);
      load();
    } catch (err: any) { setNotice(err.message || 'Přesun selhal.'); }
    finally { setBusy(''); }
  };

  const refreshConfig = async () => {
    setBusy('refresh'); setNotice('');
    try {
      const res = await fetch('/api/admin/secret-vault/refresh-config', { method: 'POST', credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Obnova konfigurace selhala.');
      setNotice(`Konfigurace backendu obnovena z trezoru: ${(data.loaded || []).join(', ') || 'žádný alias'}.`);
      load();
    } catch (err: any) { setNotice(err.message || 'Obnova konfigurace selhala.'); }
    finally { setBusy(''); }
  };

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="font-bold text-slate-900 text-sm">Očekávaná tajemství podle aliasů</h3>
        <button onClick={refreshConfig} disabled={Boolean(busy)}
          className="min-h-11 px-3 rounded-xl border border-slate-300 text-sm font-bold inline-flex items-center gap-2 disabled:opacity-40">
          <RefreshCw className="w-4 h-4" /> Obnovit konfiguraci z trezoru
        </button>
      </div>
      <p className="text-sm text-slate-600 mt-2">
        Backend si tajemství čte z trezoru sám; .env je jen záloha a bootstrap minimum
        (SECRET_VAULT_KEY, DATABASE_URL, JWT_SECRET). Hodnoty se tu nikdy nezobrazují.
      </p>
      {error && <div className="mt-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3">{error}</div>}
      {notice && <p className="mt-3 text-sm text-slate-700">{notice}</p>}
      <ul className="grid gap-2 mt-4">
        {secrets.map((secret) => (
          <li key={secret.alias} className="rounded-xl border border-slate-200 p-3">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 break-all">
                  {secret.alias}
                  {secret.optional && <span className="font-normal text-slate-500"> (nepovinné)</span>}
                </div>
                <div className="text-sm text-slate-600">{secret.purpose}</div>
                <div className="text-sm mt-1">
                  <span className={secret.source === 'vault' || secret.source === 'bootstrap-env'
                    ? 'text-emerald-700 font-bold'
                    : secret.source === 'missing' && !secret.optional ? 'text-rose-700 font-bold' : 'text-amber-700 font-bold'}>
                    {SOURCE_LABELS[secret.source] || secret.source}
                  </span>
                  <span className="text-slate-500">
                    {' '}· naposledy použito {fmt(secret.lastUsedAt)} · ověřeno {fmt(secret.lastVerifiedAt)}
                  </span>
                </div>
                {secret.note && <div className="text-sm text-slate-500 mt-1">{secret.note}</div>}
              </div>
              <div className="flex gap-2 shrink-0">
                {secret.source === 'env' && (
                  <button onClick={() => migrate(secret.alias)} disabled={Boolean(busy)}
                    className="min-h-11 px-3 rounded-xl bg-slate-900 text-white text-sm font-bold disabled:opacity-40">
                    {busy === secret.alias ? 'Přesouvám…' : 'Přesunout do trezoru'}
                  </button>
                )}
                {!secret.bootstrap && secret.source !== 'vault' && (
                  <button onClick={() => onPrefill(secret.alias)}
                    className="min-h-11 px-3 rounded-xl border border-slate-300 text-sm font-bold">
                    Doplnit
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {hashedNote && <p className="text-sm text-slate-500 mt-4">{hashedNote}</p>}
    </section>
  );
};
