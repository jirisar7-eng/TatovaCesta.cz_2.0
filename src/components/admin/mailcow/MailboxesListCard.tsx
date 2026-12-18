import React from 'react';
import {
  Server,
  Search,
  X,
  RefreshCw,
  AlertTriangle,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import type { MailcowState } from './useMailcowManager';

export const MailboxesListCard: React.FC<{ mailcow: MailcowState }> = ({ mailcow }) => {
  const {
    mailboxes,
    loading,
    error,
    errorCode,
    hasLoadedSuccessfully,
    searchTerm,
    setSearchTerm,
    fetchMailboxes,
    runHealthCheck,
    handleDelete,
    handleOpenPasswordModal,
    filteredMailboxes,
  } = mailcow;

  return (
    <>
      {/* Mailboxes List Card */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-blue-600" />
              Existující schránky v Mailcow
              {hasLoadedSuccessfully && !error && (
                <span className="ml-2 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100">
                  {mailboxes.length}
                </span>
              )}
            </h3>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrovat schránky..."
              className="w-full pl-9 pr-8 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="w-full overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead className="bg-white border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
              <tr>
                <th className="p-3.5">E-mailová adresa</th>
                <th className="p-3.5">Držitel</th>
                <th className="p-3.5">Využití kapacity</th>
                <th className="p-3.5">Stav</th>
                <th className="p-3.5 text-right">Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && mailboxes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500">
                    <div className="inline-flex items-center gap-2 text-slate-700 font-medium">
                      <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
                      <span>Načítám e-mailové schránky z Mailcow…</span>
                    </div>
                  </td>
                </tr>
              ) : error && mailboxes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-600">
                    <div className="max-w-md mx-auto space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
                        <AlertTriangle className="w-6 h-6" />
                      </div>
                      <p className="font-bold text-slate-900 text-sm">
                        {errorCode === 'MAILCOW_UNAUTHORIZED'
                          ? 'Mailcow API odmítlo požadavek. Zkontrolujte API konfiguraci.'
                          : errorCode === 'MAILCOW_TIMEOUT'
                          ? 'Mailcow API neodpovědělo včas.'
                          : 'Mailcow služba je momentálně nedostupná.'}
                      </p>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        {error}
                      </p>
                      <div className="pt-2 flex justify-center gap-2">
                        <button
                          onClick={fetchMailboxes}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs transition-colors cursor-pointer"
                        >
                          Zkusit znovu načíst
                        </button>
                        <button
                          onClick={runHealthCheck}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors cursor-pointer"
                        >
                          Spustit diagnostiku
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : filteredMailboxes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-slate-500">
                    {searchTerm ? (
                      <p>
                        Nenalezena žádná schránka odpovídající výrazu <strong>"{searchTerm}"</strong>.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <Mail className="w-8 h-8 text-slate-300 mx-auto" />
                        <p className="font-semibold text-slate-700">Nejsou vytvořeny žádné e-mailové schránky.</p>
                        <p className="text-[11px] text-slate-400">
                          Pomocí formuláře výše můžete vytvořit první e-mailovou schránku @tatovacesta.cz.
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredMailboxes.map((m) => {
                  const quotaMB = m.quota ? Math.round(m.quota / 1024 / 1024) : 0;
                  const usedMB = m.quota_used ? Math.round(m.quota_used / 1024 / 1024) : 0;
                  const usagePct = quotaMB > 0 ? Math.round((usedMB / quotaMB) * 100) : 0;
                  const isActive = m.active === 1 || m.active === '1' || m.active === true;

                  return (
                    <tr key={m.username} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{m.username}</span>
                        </div>
                      </td>
                      <td className="p-3.5 font-medium text-slate-700">
                        {m.name || '–'}
                      </td>
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <div className="w-28 bg-slate-100 rounded-full h-1.5 overflow-hidden border border-slate-200">
                              <div
                                className={`h-full rounded-full ${
                                  usagePct > 85 ? 'bg-red-500' : usagePct > 60 ? 'bg-amber-500' : 'bg-blue-600'
                                }`}
                                style={{ width: `${Math.min(100, Math.max(2, usagePct))}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-slate-500 font-medium">
                              {usagePct}%
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 font-mono">
                            {usedMB} MB / {quotaMB > 0 ? `${quotaMB} MB` : 'neomezeno'}
                          </p>
                        </div>
                      </td>
                      <td className="p-3.5">
                        {isActive ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3 text-emerald-600" /> AKTIVNÍ
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                            NEAKTIVNÍ
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-1.5">
                        <button
                          onClick={() => handleOpenPasswordModal(m.username)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
                          title="Změnit heslo schránky"
                        >
                          Změnit heslo
                        </button>
                        <button
                          onClick={() => handleDelete(m.username)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                          title="Smazat schránku"
                        >
                          Smazat
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};
