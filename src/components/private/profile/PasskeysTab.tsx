import React from 'react';
import { UseUserProfileReturn } from './useUserProfile';
import {
  CheckCircle2,
  AlertCircle,
  Fingerprint,
  Plus,
  Trash2,
  RefreshCw,
} from 'lucide-react';

export const PasskeysTab: React.FC<UseUserProfileReturn> = ({ passkeys, newPasskeyName, setNewPasskeyName, loadingPasskeys, securityStatus, fetchPasskeysAndAccounts, handleRegisterPasskey, handleDeletePasskey }) => {
  return (
    <>
      {/* --- TAB 4: BEZPEČNOSTNÍ KLÍČE (PASSKEYS) --- */}
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-emerald-600" />
                Správa bezpečnostních klíčů (Passkeys / WebAuthn)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Přihlašujte se bez hesla otiskem prstu, obličejem (Face ID), PINem zařízení nebo bezpečnostním klíčem. Takové přihlášení samo splňuje dvoufázové ověření, takže po něm portál znovu nevyžaduje kód z ověřovací aplikace (2FA). Po přihlášení heslem nebo přes Google/Microsoft se kód dál vyžaduje.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchPasskeysAndAccounts}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="Obnovit seznam klíčů"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {securityStatus && (
            <div
              className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-medium ${
                securityStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {securityStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{securityStatus.text}</span>
            </div>
          )}

          {/* Passkeys Table */}
          {passkeys.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
              <Fingerprint className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-xs text-slate-500 font-bold">Zatím nemáte zaregistrován žádný Passkey klíč.</p>
              <p className="text-[11px] text-slate-400">Přidejte svůj nový klíč pomocí formuláře níže.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                    <th className="py-3 px-4">Název klíče</th>
                    <th className="py-3 px-4">Typ zařízeni</th>
                    <th className="py-3 px-4">Vytvořeno</th>
                    <th className="py-3 px-4">Naposledy použito</th>
                    <th className="py-3 px-4 text-right">Akce</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {passkeys.map((pk) => (
                    <tr key={pk.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-800">{pk.name}</td>
                      <td className="py-3.5 px-4 text-slate-500 font-medium capitalize">
                        {pk.deviceType === 'single_device' ? 'Pouze toto zařízení' : 'Více zařízení / Cloud sync'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-400">
                        {pk.createdAt ? new Date(pk.createdAt).toLocaleDateString('cs-CZ') : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-medium">
                        {pk.lastUsedAt ? new Date(pk.lastUsedAt).toLocaleString('cs-CZ') : 'Zatím nepoužito'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeletePasskey(pk.id, pk.name)}
                          className="text-rose-600 hover:text-rose-800 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Odstranit klíč"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Form to add Passkey */}
          <form onSubmit={handleRegisterPasskey} className="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <h4 className="text-xs font-bold text-slate-900">Registrovat nový bezpečnostní klíč (Passkey)</h4>
            <div className="flex gap-3">
              <input
                type="text"
                required
                value={newPasskeyName}
                onChange={(e) => setNewPasskeyName(e.target.value)}
                placeholder="např. Můj Mac TouchID, iPhone, YubiKey"
                className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white"
              />
              <button
                type="submit"
                disabled={loadingPasskeys}
                className="px-5 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" />
                {loadingPasskeys ? 'Registrace...' : 'Přidat Passkey'}
              </button>
            </div>
          </form>
        </div>
    </>
  );
};
