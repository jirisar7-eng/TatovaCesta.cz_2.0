import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, Eye, EyeOff, Trash2, Plus, ShieldCheck } from 'lucide-react';
import { SecretCatalogPanel } from './SecretCatalogPanel';
import { VaultLockScreen, VaultStepUpStatus } from './VaultLockScreen';

// Zabezpečená složka tajemství majitele. Server pouští jen účet
// SUPER_ADMIN_OWNER s e-mailem majitele; tato obrazovka hodnoty nikdy
// nenačítá hromadně, odhalení je vždy výslovná akce a audituje se.
interface VaultEntry {
  id: string; label: string; category: string; createdBy: string;
  revealedAt?: string | null; revealCount: number; createdAt: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  token: 'Token', heslo: 'Heslo', klic: 'Klíč', ostatni: 'Ostatní',
};

export const SecretVaultManager: React.FC = () => {
  const [entries, setEntries] = useState<VaultEntry[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revealed, setRevealed] = useState<Record<string, string>>({});
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('token');
  const [value, setValue] = useState('');
  const [catalogRefresh, setCatalogRefresh] = useState(0);
  const [stepUp, setStepUp] = useState<VaultStepUpStatus | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/secret-vault', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Trezor se nepodařilo načíst.');
      setEntries(data.entries || []);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Trezor se nepodařilo načíst.');
    } finally { setLoading(false); }
  }, []);

  const loadStepUp = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/secret-vault/step-up/status', { credentials: 'include' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Stav zámku trezoru se nepodařilo načíst.');
      setStepUp(data);
      if (data.unlocked) load();
    } catch (err: any) {
      setError(err.message || 'Stav zámku trezoru se nepodařilo načíst.');
      setLoading(false);
    }
  }, [load]);

  useEffect(() => { loadStepUp(); }, [loadStepUp]);

  const lockNow = async () => {
    await fetch('/api/admin/secret-vault/step-up/lock', { method: 'POST', credentials: 'include' }).catch(() => {});
    setRevealed({});
    setEntries([]);
    loadStepUp();
  };

  const reveal = async (id: string) => {
    if (revealed[id]) { setRevealed((r) => { const n = { ...r }; delete n[id]; return n; }); return; }
    const res = await fetch(`/api/admin/secret-vault/${id}/reveal`, { method: 'POST', credentials: 'include' });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || 'Odhalení selhalo.'); return; }
    setRevealed((r) => ({ ...r, [id]: data.value }));
  };

  const remove = async (entry: VaultEntry) => {
    if (!window.confirm(`Smazat záznam „${entry.label}“? Hodnota se smaže nenávratně.`)) return;
    const res = await fetch(`/api/admin/secret-vault/${entry.id}`, { method: 'DELETE', credentials: 'include' });
    if (!res.ok) { const d = await res.json().catch(() => ({})); setError(d.error || 'Smazání selhalo.'); return; }
    setRevealed((r) => { const n = { ...r }; delete n[entry.id]; return n; });
    load();
  };

  const add = async () => {
    const res = await fetch('/api/admin/secret-vault', {
      method: 'POST', credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label, category, value }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setError(data.error || 'Uložení selhalo.'); return; }
    setLabel(''); setValue(''); setError('');
    setCatalogRefresh((n) => n + 1);
    load();
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
        <KeyRound className="w-6 h-6" /> Trezor tajemství
      </h2>
      <p className="text-sm text-slate-600 mt-2 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
        Hodnoty jsou šifrované a vidíš je jen ty jako majitel. Sofie sem smí
        tajemství jen ukládat, nikdy je nečte. Backend si klíče z trezoru čte sám
        jako konfiguraci. Každé odhalení se zapisuje do auditu.
      </p>

      {error && <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3">{error}</div>}

      {stepUp && !stepUp.unlocked && (
        <VaultLockScreen status={stepUp} onUnlocked={loadStepUp} />
      )}
      {stepUp?.unlocked && (
        <div className="mt-4 flex items-center justify-between gap-3 flex-wrap rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2">
          <span className="text-sm text-emerald-900">
            Odemčeno {stepUp.method === 'passkey' ? `otiskem (${stepUp.deviceName || 'zařízení'})` : 'nouzově heslem a 2FA'}
            {stepUp.expiresAt && ` do ${new Date(stepUp.expiresAt).toLocaleTimeString('cs-CZ')}`}.
          </span>
          <button onClick={lockNow} className="min-h-11 px-3 rounded-xl border border-emerald-300 text-sm font-bold">
            Zamknout hned
          </button>
        </div>
      )}

      {stepUp?.unlocked && (<>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="font-bold text-slate-900 text-sm">Přidat záznam</h3>
        <div className="grid gap-3 mt-3 sm:grid-cols-[1fr_auto]">
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Popisek nebo alias, např. MAPY_API_KEY"
            className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)}
            className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm">
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <input value={value} onChange={(e) => setValue(e.target.value)} type="password" autoComplete="off"
          placeholder="Hodnota tajemství" className="mt-3 w-full min-h-11 rounded-xl border border-slate-300 px-3 text-sm" />
        <button onClick={add} disabled={!label.trim() || !value}
          className="mt-3 min-h-11 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-40">
          <Plus className="w-4 h-4" /> Uložit do trezoru
        </button>
      </div>

      <SecretCatalogPanel refreshKey={catalogRefresh} onPrefill={(alias) => { setLabel(alias); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />

      <div className="mt-6 grid gap-3">
        {loading && <p className="text-sm text-slate-500">Načítám…</p>}
        {!loading && entries.length === 0 && !error && (
          <p className="text-sm text-slate-500">Trezor je zatím prázdný.</p>
        )}
        {entries.map((entry) => (
          <div key={entry.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="font-bold text-slate-900 text-sm">{entry.label}</div>
                <div className="text-xs text-slate-500">
                  {CATEGORY_LABELS[entry.category] || entry.category} · uloženo {new Date(entry.createdAt).toLocaleString('cs-CZ')}
                  {' '}· zdroj: {entry.createdBy === 'owner' ? 'ty' : entry.createdBy}
                  {entry.revealCount > 0 && ` · odhaleno ${entry.revealCount}×`}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => reveal(entry.id)}
                  className="min-h-11 px-3 rounded-xl border border-slate-300 text-sm font-bold inline-flex items-center gap-2">
                  {revealed[entry.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  {revealed[entry.id] ? 'Skrýt' : 'Zobrazit'}
                </button>
                <button onClick={() => remove(entry)} aria-label={`Smazat ${entry.label}`}
                  className="min-h-11 px-3 rounded-xl border border-rose-200 text-rose-700 inline-flex items-center">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            {revealed[entry.id] && (
              <code className="mt-3 block break-all rounded-xl bg-slate-900 text-emerald-200 text-xs px-3 py-2 select-all">
                {revealed[entry.id]}
              </code>
            )}
          </div>
        ))}
      </div>
      </>)}
    </div>
  );
};
