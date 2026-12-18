import React from 'react';
import { Search, Filter } from 'lucide-react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceConsentsTab: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, docs, consents, consentFilterKey, setConsentFilterKey, consentSearchUser, setConsentSearchUser, filteredConsents } = c;
  return (
    <>
      {/* TAB 3: SOUHLASY */}
      {activeTab === 'consents' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-4 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Registr souhlasů uživatelů</h3>
              <p className="text-xs text-slate-500">Přezkum historie potvrzení právních dokumentů a nařízení GDPR</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              {/* Filter by document */}
              <div className="flex items-center gap-1.5 bg-slate-50 p-1.5 border border-slate-200 rounded-xl">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={consentFilterKey}
                  onChange={(e) => setConsentFilterKey(e.target.value)}
                  className="bg-transparent font-medium text-slate-700 focus:outline-none"
                >
                  <option value="all">Všechny dokumenty</option>
                  {docs.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.title} ({d.key})
                    </option>
                  ))}
                </select>
              </div>

              {/* Search user */}
              <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 border border-slate-200 rounded-xl">
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Hledat e-mail uživatele..."
                  value={consentSearchUser}
                  onChange={(e) => setConsentSearchUser(e.target.value)}
                  className="bg-transparent focus:outline-none text-slate-700 placeholder-slate-400 w-48"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Uživatel</th>
                  <th className="p-3">Dokument</th>
                  <th className="p-3">Verze</th>
                  <th className="p-3">Stav souhlasu</th>
                  <th className="p-3">Datum a čas</th>
                  <th className="p-3">IP Adresa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredConsents.length > 0 ? (
                  filteredConsents.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">
                        {c.userEmail || c.userName || c.userId}
                      </td>
                      <td className="p-3 font-mono text-blue-900 font-medium">{c.docKey}</td>
                      <td className="p-3 font-mono font-bold text-slate-800">v{c.docVersion}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            c.status === 'ACCEPTED'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                          }`}
                        >
                          {c.status === 'ACCEPTED' ? 'POTVRZENO' : 'ODVOLÁNO'}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500">{new Date(c.consentedAt).toLocaleString('cs-CZ')}</td>
                      <td className="p-3 font-mono text-slate-500 text-[11px]">{c.ipAddress || '127.0.0.1'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Žádné záznamy o souhlasech nenalezeny. Souhlas se zapisuje při registraci
                      a při potvrzení dokumentu přihlášeným uživatelem; nula znamená, že zatím
                      žádný takový záznam v databázi není (historické registrace se zpětně
                      nedoplňují).
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
};
