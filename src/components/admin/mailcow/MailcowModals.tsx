import React from 'react';
import {
  Activity,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { MailcowState } from './useMailcowManager';

export const MailcowModals: React.FC<{ mailcow: MailcowState }> = ({ mailcow }) => {
  const {
    healthInfo,
    healthLoading,
    showHealthModal,
    setShowHealthModal,
    passwordModal,
    setPasswordModal,
    passwordChangeLoading,
    generateRandomPassword,
    runHealthCheck,
    handleConfirmPasswordChange,
  } = mailcow;

  return (
    <>
      {/* Health Check Modal */}
      {showHealthModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-blue-600" />
                Diagnostika Mailcow serveru
              </h4>
              <button
                onClick={() => setShowHealthModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {healthInfo ? (
              <div className="space-y-3 text-xs">
                <div
                  className={`p-3.5 rounded-xl border flex items-center gap-3 ${
                    healthInfo.healthy
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'
                  }`}
                >
                  {healthInfo.healthy ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                  )}
                  <div>
                    <p className="font-bold">
                      Stav spojení: {healthInfo.healthy ? 'PŘIPOJENO' : healthInfo.status}
                    </p>
                    <p className="text-[11px] mt-0.5">{healthInfo.message}</p>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 space-y-2 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">DNS hostname:</span>
                    <span className="font-bold text-slate-800">{healthInfo.dnsHostname || 'mail.tatovacesta.cz'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cesta spojení:</span>
                    <span className="font-bold text-slate-800">{healthInfo.targetKind === 'internal' ? 'Interní síť Mailcow' : 'Veřejná adresa'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Target port:</span>
                    <span className="text-slate-800">{healthInfo.targetPort || 443}</span>
                  </div>
                  {healthInfo.errorCategory && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Kategorie chyby:</span>
                      <span className="font-bold text-amber-700">{healthInfo.errorCategory}</span>
                    </div>
                  )}
                  {(healthInfo.attempts || []).map((attempt, index) => (
                    <div className="flex justify-between" key={index}>
                      <span className="text-slate-500">Pokus {index + 1} ({attempt.target === 'internal' ? 'interní' : 'veřejný'}):</span>
                      <span className="text-slate-800">{attempt.category}{attempt.httpStatus ? ` HTTP ${attempt.httpStatus}` : ''} · {attempt.durationMs} ms</span>
                    </div>
                  ))}
                  <div className="flex justify-between">
                    <span className="text-slate-500">TLS SNI / Servername:</span>
                    <span className="font-bold text-slate-800">{healthInfo.sniHostname || 'mail.tatovacesta.cz'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">TLS validace:</span>
                    <span className={healthInfo.tlsValidation ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>{healthInfo.tlsValidation ? 'ZAPNUTA (ověření certifikátu)' : 'NEOVĚŘUJE SE (interní/http cíl)'}</span>
                  </div>
                  {healthInfo.tlsValidationNote && (
                    <p className="text-xs text-slate-500">{healthInfo.tlsValidationNote}</p>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-500">API klíč:</span>
                    <span className={healthInfo.apiKeyConfigured ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                      {healthInfo.apiKeyConfigured ? 'Nakonfigurován' : 'NENÍ nakonfigurován'}
                    </span>
                  </div>
                  {healthInfo.latencyMs !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Odezva (latence):</span>
                      <span className="text-slate-800">{healthInfo.latencyMs} ms</span>
                    </div>
                  )}
                  {healthInfo.mailboxesCount !== undefined && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Načtené schránky:</span>
                      <span className="font-bold text-blue-700">{healthInfo.mailboxesCount}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                <p>Spouštím diagnostiku...</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={runHealthCheck}
                disabled={healthLoading}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
                <span>Testovat znovu</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHealthModal(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Zavřít
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Password Change Modal */}
      {passwordModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-600" />
                Změna hesla pro schránku
              </h4>
              <button
                onClick={() => setPasswordModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Nastavení nového hesla pro <strong className="text-slate-900 font-mono">{passwordModal.email}</strong>.
            </p>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-700">Nové heslo</label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={passwordModal.visible ? 'text' : 'password'}
                    value={passwordModal.newPass}
                    onChange={(e) => setPasswordModal({ ...passwordModal, newPass: e.target.value })}
                    className="w-full pl-3 pr-8 py-2 border border-slate-200 rounded-xl text-xs font-mono focus:ring-2 focus:ring-blue-600 focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setPasswordModal({ ...passwordModal, visible: !passwordModal.visible })}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {passwordModal.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPasswordModal({ ...passwordModal, newPass: generateRandomPassword(), visible: true })}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl shrink-0 cursor-pointer"
                >
                  Vygenerovat
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3">
              <button
                type="button"
                onClick={() => setPasswordModal(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
              >
                Zrušit
              </button>
              <button
                type="button"
                onClick={handleConfirmPasswordChange}
                disabled={passwordChangeLoading || !passwordModal.newPass.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
              >
                {passwordChangeLoading ? 'Ukládám...' : 'Uložit nové heslo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
