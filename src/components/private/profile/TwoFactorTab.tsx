import React, { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import { User } from '../../../types';
import { UseUserProfileReturn } from './useUserProfile';
import { Shield, Key, Copy, Check, AlertTriangle, RefreshCw, Download } from 'lucide-react';

interface TwoFactorStatus {
  enabled: boolean;
  requiredByRole: boolean;
  hasPassword: boolean;
  backupCodesRemaining: number;
  enabledAt: string | null;
  setupPending: boolean;
}

const inputClass = 'w-full min-h-11 p-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600';
const primaryClass = 'min-h-11 px-5 py-2.5 bg-blue-900 text-white rounded-xl font-bold text-sm hover:bg-blue-800 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50';
const secondaryClass = 'min-h-11 px-4 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50';

export const TwoFactorTab: React.FC<UseUserProfileReturn & { user: User; onProfileUpdated: (updatedUser: User) => void }> = ({ user, onProfileUpdated, getAuthHeaders }) => {
  const [status, setStatus] = useState<TwoFactorStatus | null>(null);
  const [step, setStep] = useState(0); // 0 přehled, 1 QR, 2 ověření, 3 záložní kódy
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [setupCode, setSetupCode] = useState('');
  const [password, setPassword] = useState('');
  const [currentCode, setCurrentCode] = useState('');
  const [savedCodes, setSavedCodes] = useState(false);
  const [copied, setCopied] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      const res = await apiFetch('/api/auth/2fa/status', { headers: getAuthHeaders() });
      const data = await res.json().catch(() => null);
      if (res.ok && data) setStatus(data);
    } catch { /* stav zůstane z profilu */ }
  }, [getAuthHeaders]);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  const enabled = status?.enabled ?? !!user.totpEnabled;
  const required = status?.requiredByRole ?? ['SUPER_ADMIN_OWNER', 'SUPER_ADMIN', 'SYSTEM_ADMIN', 'CONTENT_MANAGER', 'LEGAL_EDITOR', 'MODERATOR', 'ADMIN'].includes(user.role);
  const hasPassword = status?.hasPassword ?? true;

  const post = async (path: string, body: Record<string, unknown>) => {
    const res = await apiFetch(path, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Požadavek se nepodařilo provést. Zkuste to prosím znovu.');
    return data;
  };

  const clearSetup = () => {
    setStep(0); setQrCode(''); setSecret(''); setBackupCodes([]); setSetupCode(''); setSavedCodes(false);
  };

  const startSetup = async () => {
    setError(''); setSuccess(''); setBusy(true);
    try {
      const data = await post('/api/auth/2fa/generate', { password, code: currentCode });
      setQrCode(data.qrCode); setSecret(data.secret); setBackupCodes(data.backupCodes || []);
      setPassword(''); setCurrentCode(''); setStep(1);
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  const cancelSetup = async () => {
    setBusy(true);
    try { await post('/api/auth/2fa/cancel', {}); } catch { /* dočasné nastavení samo vyprší */ }
    clearSetup(); setBusy(false); loadStatus();
  };

  const enable = async () => {
    setError(''); setBusy(true);
    try {
      const data = await post('/api/auth/2fa/enable', { code: setupCode });
      if (data.token) localStorage.setItem('tatovacesta_auth_token', data.token);
      onProfileUpdated({ ...user, totpEnabled: true });
      setStep(3); loadStatus();
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  const regenerateBackupCodes = async () => {
    if (!confirm('Vygenerovat nové záložní kódy? Dosavadní záložní kódy okamžitě přestanou platit.')) return;
    setError(''); setSuccess(''); setBusy(true);
    try {
      const data = await post('/api/auth/2fa/backup-codes/regenerate', { password, code: currentCode });
      setBackupCodes(data.backupCodes || []); setPassword(''); setCurrentCode(''); setSavedCodes(false); setStep(3); loadStatus();
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  const disable = async () => {
    if (!confirm('Opravdu chcete vypnout dvoufázové ověření?')) return;
    setError(''); setSuccess(''); setBusy(true);
    try {
      const data = await post('/api/auth/2fa/disable', { password, code: currentCode });
      if (data.token) localStorage.setItem('tatovacesta_auth_token', data.token);
      onProfileUpdated({ ...user, totpEnabled: false });
      setPassword(''); setCurrentCode(''); setSuccess('Dvoufázové ověření bylo vypnuto.'); loadStatus();
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  const copyText = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label); setTimeout(() => setCopied(''), 2000);
    } catch { setError('Kopírování se nepodařilo. Označte text prosím ručně.'); }
  };

  const downloadCodes = () => {
    const blob = new Blob([`Záložní kódy 2FA — Táta má právo (${user.email})\nKaždý kód lze použít jen jednou.\n\n${backupCodes.join('\n')}\n`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'zalozni-kody-2fa.txt'; a.click();
    URL.revokeObjectURL(url);
  };

  const reauthFields = (codeLabel: string) => (
    <div className="grid sm:grid-cols-2 gap-3">
      {hasPassword && (
        <div>
          <label htmlFor="mfa-password" className="block text-sm font-bold text-slate-700 mb-1">Heslo k účtu</label>
          <input id="mfa-password" type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </div>
      )}
      {enabled && (
        <div>
          <label htmlFor="mfa-current-code" className="block text-sm font-bold text-slate-700 mb-1">{codeLabel}</label>
          <input id="mfa-current-code" type="text" autoComplete="one-time-code" maxLength={14} value={currentCode}
            onChange={(e) => setCurrentCode(e.target.value.toUpperCase())} placeholder="123456"
            className={`${inputClass} font-mono tracking-widest uppercase`} />
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="p-3 bg-blue-50 text-blue-900 rounded-2xl"><Shield className="w-6 h-6" /></div>
        <div>
          <h3 className="font-bold text-slate-800 text-base">Dvoufázové ověření (2FA / MFA)</h3>
          <p className="text-sm text-slate-500">Jednorázové časové kódy (TOTP) z autentizační aplikace a záložní kódy pro nouzi.</p>
        </div>
      </div>

      {required && (
        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 flex gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
          <div><span className="font-bold">Povinné pro vaši roli:</span> bez aktivního 2FA se nedostanete do správy{user.role === 'SUPER_ADMIN_OWNER' ? ' ani do trezoru tajemství' : ''} a 2FA proto nelze vypnout — lze jen vyměnit autentizátor.</div>
        </div>
      )}
      {error && <div role="alert" className="p-3 bg-red-50 text-red-700 rounded-xl text-sm border border-red-200">{error}</div>}
      {success && <div role="status" className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-sm border border-emerald-200">{success}</div>}

      {step === 0 && (
        <div className="space-y-5">
          <div className={`p-4 rounded-2xl border flex items-center gap-3 ${enabled ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            {enabled ? <Check className="w-5 h-5 text-emerald-700 shrink-0" /> : <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />}
            <div className="text-sm">
              <span className="block font-bold">{enabled ? 'Dvoufázové ověření je aktivní' : '2FA není aktivní'}</span>
              <span className="text-slate-600">
                {enabled
                  ? `Zbývá záložních kódů: ${status?.backupCodesRemaining ?? '—'}. Platí při přihlášení heslem, přes Google i Microsoft a bezpečnostním klíčem.`
                  : 'Po zadání hesla budete vyzváni ke kódu z aplikace (Google Authenticator, Microsoft Authenticator, 1Password apod.).'}
              </span>
            </div>
          </div>

          {reauthFields(enabled ? 'Aktuální kód z aplikace / záložní kód' : '')}
          {!hasPassword && !enabled && (
            <p className="text-sm text-slate-500">Účet nemá heslo (přihlašujete se přes Google/Microsoft), nastavení proto potvrdí přihlášená relace a kód z aplikace.</p>
          )}

          <div className="flex flex-wrap gap-3">
            <button type="button" disabled={busy} onClick={startSetup} className={primaryClass}>
              <Key className="w-4 h-4" /> {busy ? 'Pracuji…' : enabled ? 'Vyměnit autentizátor' : 'Aktivovat dvoufázové ověření'}
            </button>
            {enabled && (
              <button type="button" disabled={busy} onClick={regenerateBackupCodes} className={secondaryClass}>
                <span className="flex items-center gap-2"><RefreshCw className="w-4 h-4" /> Nové záložní kódy</span>
              </button>
            )}
            {enabled && !required && (
              <button type="button" disabled={busy} onClick={disable}
                className="min-h-11 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold text-sm cursor-pointer disabled:opacity-50">
                Vypnout 2FA
              </button>
            )}
          </div>
          {enabled && <p className="text-sm text-slate-500">Výměna autentizátoru i nové záložní kódy vyžadují heslo{hasPassword ? '' : ' (účet ho nemá)'} a aktuální kód. Starý autentizátor platí, dokud nový nepotvrdíte.</p>}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-5">
          <div>
            <h4 className="font-bold text-sm text-slate-700 uppercase tracking-wider">Krok 1: Naskenujte QR kód</h4>
            <p className="text-sm text-slate-500">Otevřete autentizační aplikaci v telefonu a naskenujte kód. Nastavení platí 10 minut.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-6 items-center bg-slate-50 p-4 rounded-2xl border border-slate-200">
            {qrCode && <img src={qrCode} alt="QR kód pro nastavení 2FA" className="w-44 h-44 bg-white p-2 rounded-xl border border-slate-200" />}
            <div className="space-y-3 flex-1 w-full">
              <span className="block text-sm font-bold text-slate-500">Tajný klíč (když nejde skenovat):</span>
              <div className="flex items-center gap-2">
                <code className="bg-white px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono break-all flex-1 select-all">{secret}</code>
                <button type="button" onClick={() => copyText('secret', secret)} className={`${secondaryClass} px-3`} aria-label="Kopírovat tajný klíč">
                  {copied === 'secret' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-sm text-slate-500">Účet v aplikaci: <strong className="text-slate-700">Táta má právo:{user.email}</strong>. Klíč nikomu neposílejte.</p>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
            <button type="button" disabled={busy} onClick={cancelSetup} className={secondaryClass}>Zrušit</button>
            <button type="button" onClick={() => setStep(2)} className={primaryClass}>Pokračovat na ověření</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div>
            <h4 className="font-bold text-sm text-slate-700 uppercase tracking-wider">Krok 2: Ověřte kód z aplikace</h4>
            <p className="text-sm text-slate-500">Zadejte 6místný kód, který právě ukazuje aplikace. Tím se 2FA zapne{enabled ? ' a starý autentizátor přestane platit' : ''}.</p>
          </div>
          <div>
            <label htmlFor="mfa-setup-code" className="block text-sm font-bold text-slate-700 mb-1">6místný kód z aplikace</label>
            <input id="mfa-setup-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
              placeholder="123456" value={setupCode}
              onChange={(e) => setSetupCode(e.target.value.replace(/\D/g, ''))}
              className="w-full sm:w-56 min-h-11 p-3 rounded-xl border border-slate-300 text-base font-mono tracking-[0.3em] text-center focus:outline-none focus:ring-2 focus:ring-blue-600" />
          </div>
          <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
            <button type="button" disabled={busy} onClick={cancelSetup} className={secondaryClass}>Zrušit nastavení</button>
            <button type="button" onClick={() => setStep(1)} className={secondaryClass}>Zpět</button>
            <button type="button" disabled={busy || setupCode.length !== 6} onClick={enable}
              className="min-h-11 px-5 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-500 cursor-pointer disabled:opacity-50">
              {busy ? 'Ověřuji…' : 'Ověřit a zapnout 2FA'}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 flex items-center gap-2 text-sm font-bold">
            <Check className="w-5 h-5 text-emerald-600 shrink-0" /> Dvoufázové ověření je aktivní.
          </div>
          <div>
            <h4 className="font-bold text-sm text-slate-700 uppercase tracking-wider">Záložní kódy pro nouzové obnovení</h4>
            <p className="text-sm text-slate-500">Když ztratíte telefon, přihlásíte se jedním z těchto kódů. Každý platí jen jednou a zobrazují se jen teď — uložte si je mimo telefon, třeba vytištěné.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-4 rounded-2xl border border-slate-200 font-mono text-sm text-center">
            {backupCodes.map((code) => <div key={code} className="bg-white py-2 px-3 rounded-lg border border-slate-200 font-bold select-all">{code}</div>)}
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => copyText('codes', backupCodes.join('\n'))} className={secondaryClass}>
              <span className="flex items-center gap-2">{copied === 'codes' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />} Kopírovat kódy</span>
            </button>
            <button type="button" onClick={downloadCodes} className={secondaryClass}>
              <span className="flex items-center gap-2"><Download className="w-4 h-4" /> Stáhnout jako soubor</span>
            </button>
          </div>
          <label className="flex items-start gap-3 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={savedCodes} onChange={(e) => setSavedCodes(e.target.checked)} className="mt-1 w-5 h-5" />
            Záložní kódy mám uložené na bezpečném místě.
          </label>
          <div className="flex justify-end pt-2 border-t border-slate-100">
            <button type="button" disabled={!savedCodes} onClick={() => { clearSetup(); setSuccess('2FA je aktivní a plně nastavené.'); loadStatus(); }} className={primaryClass}>
              Rozumím, mám uloženo
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
