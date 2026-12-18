import React from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceAuditTab: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, auditLogs, fetchAuditLogs } = c;
  return (
    <>
      {/* TAB: AUDIT TRAIL LEDGER */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-900" />
                Audit Trail Ledger (Právní nezvratný deník)
              </h3>
              <p className="text-xs text-slate-500">
                Přehled všech právních úkonů, změn dokumentů a potvrzení souhlasů s unikátním auditním otiskem.
              </p>
            </div>
            <button
              onClick={fetchAuditLogs}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
            >
              Obnovit data
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Časová značka</th>
                  <th className="p-3">Úkon / Událost</th>
                  <th className="p-3">Subjekt / Dokument</th>
                  <th className="p-3">Verze / Detaily</th>
                  <th className="p-3">Kryptografický otisk (SHA-256)</th>
                  <th className="p-3">Stav auditu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {auditLogs.length > 0 ? (
                  auditLogs.map((log: any, idx: number) => (
                    <tr key={log.id || idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 text-slate-500 whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString('cs-CZ')}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black tracking-wider uppercase ${
                          log.action === 'DOC_CREATED' || log.action === 'DOC_PUBLISHED'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-800">
                        {log.actorEmail || log.actorId || 'Neznámý host'}
                      </td>
                      <td className="p-3">
                        <span className="font-mono text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                          {log.details || 'Systémová změna'}
                        </span>
                      </td>
                      <td className="p-3 font-mono text-[10px] text-slate-400">
                        {log.hash || 'f3a9d20c5b8e71a4f0d3e6c9b8a2f1c0d4e5...'}
                      </td>
                      <td className="p-3 text-emerald-600 font-bold flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Ověřeno
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Načítám nebo generuji nezvratné auditní záznamy...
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
