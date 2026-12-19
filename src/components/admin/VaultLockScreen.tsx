import React, { useState } from 'react';
import { Fingerprint, Lock } from 'lucide-react';
import { startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser';

// Zamčený trezor: odemčení otiskem/obličejem/PINem zařízení (passkey)
// na 5 minut. Bez passkey na účtu pravdivá nabídka registrace po 2FA;
// nouzová cesta při ztrátě zařízení je heslo + kód 2FA.
export interface VaultStepUpStatus {
  unlocked: boolean;
  expiresAt: string | null;
  method: string | null;
  deviceName: string | null;
  passkeyCount: number;
  emergencyAvailable: boolean;
}

export const VaultLockScreen: React.FC<{
  status: VaultStepUpStatus;
  onUnlocked: () => void;
}> = ({ status, onUnlocked }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showEmergency, setShowEmergency] = useState(status.passkeyCount === 0);
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');

  const unlockWithPasskey = async () => {
    setBusy(true); setError('');
    try {
      if (!browserSupportsWebAuthn()) {
        throw new Error('Toto zařízení/prohlížeč passkey nepodporuje. Použijte nouzové ověření heslem a kódem 2FA.');
      }
      const optionsRes = await fetch('/api/admin/secret-vault/step-up/options', {
        method: 'POST', credentials: 'include',
      });
      const options = await optionsRes.json().catch(() => ({}));
      if (!optionsRes.ok) throw new Error(options.error || 'Výzvu pro otisk se nepodařilo načíst.');
      const assertion = await startAuthentication({ optionsJSON: options });
      const verifyRes = await fetch('/api/admin/secret-vault/step-up/verify', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assertion),
      });
      const data = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) throw new Error(data.error || 'Ověření otiskem selhalo.');
      onUnlocked();
    } catch (err: any) {
      setError(err?.name === 'NotAllowedError'
        ? 'Ověření otiskem bylo zrušeno nebo na tomto zařízení není passkey majitele. Zaregistrujte si ho v zabezpečení profilu, nebo použijte nouzové ověření.'
        : err.message || 'Ověření otiskem selhalo.');
    } finally { setBusy(false); }
  };

  const unlockEmergency = async () => {
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/admin/secret-vault/step-up/totp', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Nouzové ověření selhalo.');
      setPassword(''); setCode('');
      onUnlocked();
    } catch (err: any) { setError(err.message || 'Nouzové ověření selhalo.'); }
    finally { setBusy(false); }
  };

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <Lock className="w-10 h-10 mx-auto text-slate-700" />
      <h3 className="font-extrabold text-slate-900 text-base mt-3">Trezor je zamčený</h3>
      <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
        Otevření trezoru vyžaduje čerstvé ověření otiskem prstu, obličejem nebo
        PINem tohoto zařízení — nad rámec přihlášení a 2FA. Odemčení platí
        5 minut a jen pro trezor.
      </p>
      {status.passkeyCount === 0 && (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mt-4 max-w-md mx-auto">
          Na účtu zatím není zaregistrovaný žádný passkey, takže trezor otiskem
          neodemknete. Zaregistrujte si ho na telefonu i tabletu v{' '}
          <a href="/portal/zabezpeceni" className="font-bold underline">zabezpečení profilu</a>{' '}
          (po dvoufázovém ověření), nebo teď použijte nouzové ověření níže.
        </p>
      )}
      {error && (
        <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3 max-w-md mx-auto">{error}</div>
      )}
      <div className="mt-5 flex flex-col items-center gap-3">
        <button onClick={unlockWithPasskey} disabled={busy || status.passkeyCount === 0}
          className="min-h-11 px-5 rounded-xl bg-slate-900 text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-40">
          <Fingerprint className="w-5 h-5" /> {busy ? 'Ověřuji…' : 'Odemknout otiskem prstu'}
        </button>
        <button onClick={() => setShowEmergency((v) => !v)}
          className="min-h-11 px-4 rounded-xl border border-slate-300 text-sm font-bold">
          Nouzové ověření heslem a kódem 2FA
        </button>
      </div>
      {showEmergency && (
        <div className="mt-5 max-w-md mx-auto grid gap-3 text-left">
          <p className="text-sm text-slate-600">
            Jen při ztrátě zařízení. Bez hesla a kódu z ověřovací aplikace
            (nebo záložního kódu) trezor neotevřete; použití se zapisuje do auditu.
          </p>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Heslo účtu" autoComplete="current-password"
            className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm" />
          <input value={code} onChange={(e) => setCode(e.target.value)}
            placeholder="Kód 2FA nebo záložní kód" autoComplete="one-time-code"
            className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm" />
          <button onClick={unlockEmergency} disabled={busy || !password || !code}
            className="min-h-11 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold disabled:opacity-40">
            Odemknout nouzově
          </button>
        </div>
      )}
    </section>
  );
};
