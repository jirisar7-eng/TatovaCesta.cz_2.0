import React from 'react';
import {
  Mail,
  Activity,
  RefreshCw,
  AlertCircle,
  X,
  CheckCircle2,
} from 'lucide-react';
import type { MailcowState } from './useMailcowManager';

export const MailcowHeader: React.FC<{ mailcow: MailcowState }> = ({ mailcow }) => {
  const {
    loading,
    error,
    setError,
    errorCode,
    success,
    setSuccess,
    healthLoading,
    fetchMailboxes,
    runHealthCheck,
  } = mailcow;

  return (
    <>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100 shadow-xs">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              Správa e-mailů (Mailcow)
            </h2>
            <p className="text-xs text-slate-500">
              Oficiální e-mailové schránky organizace pod doménou @tatovacesta.cz
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={runHealthCheck}
            disabled={healthLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors cursor-pointer"
            title="Spustit diagnostiku spojení s Mailcow serverem"
          >
            <Activity className={`w-3.5 h-3.5 ${healthLoading ? 'animate-pulse text-blue-600' : 'text-slate-500'}`} />
            <span>Diagnostika</span>
          </button>
          <button
            onClick={fetchMailboxes}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-xs transition-colors disabled:opacity-50 cursor-pointer"
            title="Aktualizovat schránky"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-blue-600' : ''}`} />
            <span>Obnovit</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-2xl bg-amber-50 text-amber-900 border border-amber-200 flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">
                {errorCode === 'MAILCOW_UNAUTHORIZED'
                  ? 'Mailcow API odmítlo požadavek. Zkontrolujte API konfiguraci.'
                  : errorCode === 'MAILCOW_TIMEOUT'
                  ? 'Mailcow API neodpovědělo včas.'
                  : 'Mailcow služba je momentálně nedostupná.'}
              </p>
              <p className="mt-0.5 text-amber-800">{error}</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={fetchMailboxes}
                  className="px-2.5 py-1 bg-amber-200 hover:bg-amber-300 text-amber-900 rounded-lg font-bold text-[11px] transition-colors cursor-pointer"
                >
                  Zkusit znovu
                </button>
                <button
                  onClick={runHealthCheck}
                  className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-700 border border-amber-300 rounded-lg font-semibold text-[11px] transition-colors cursor-pointer"
                >
                  Zobrazit diagnostiku
                </button>
              </div>
            </div>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-amber-500 hover:text-amber-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-900 border border-emerald-200 flex items-center justify-between gap-3 text-xs font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
          <button
            onClick={() => setSuccess(null)}
            className="text-emerald-600 hover:text-emerald-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
};
