import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  Layers,
} from 'lucide-react';
import type { EsbirkaAdminPanelState } from './useEsbirkaAdminPanel';

export const EsbirkaAuditsSection: React.FC<{ esbirka: EsbirkaAdminPanelState }> = ({ esbirka }) => {
  const {
    audits,
    selectedLawCode,
    loadingAudits,
    activeSubTab,
  } = esbirka;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center gap-1 w-fit"><CheckCircle2 className="w-3.5 h-3.5" /> Úspěch</span>;
      case 'UNCHANGED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 border border-blue-100 flex items-center gap-1 w-fit"><Info className="w-3.5 h-3.5" /> Beze změny</span>;
      case 'SKIPPED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-amber-50 text-amber-700 border border-amber-100 flex items-center gap-1 w-fit"><Info className="w-3.5 h-3.5" /> Přeskočeno</span>;
      case 'FAILED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-50 text-rose-700 border border-rose-100 flex items-center gap-1 w-fit"><XCircle className="w-3.5 h-3.5" /> Selhání</span>;
      case 'RATE_LIMITED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-50 text-rose-700 border border-rose-100 flex items-center gap-1 w-fit"><AlertTriangle className="w-3.5 h-3.5" /> Rate limit</span>;
      case 'QUOTA_EXCEEDED':
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-red-100 text-red-800 border border-red-200 flex items-center gap-1 w-fit"><AlertTriangle className="w-3.5 h-3.5" /> Kvóta vyčerpána</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-50 text-slate-700 border border-slate-100 w-fit">{status}</span>;
    }
  };
  return (
    <>
      {/* 3. AUDIT LOGS */}
      {activeSubTab === 'audits' && !selectedLawCode && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-500" /> Auditní záznamy synchronizací
            </h3>
            <span className="text-[10px] font-mono bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-600">
              Zobrazeno posledních {audits.length} operací
            </span>
          </div>

          {loadingAudits ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-12 bg-slate-100 rounded-lg"></div>
              <div className="h-12 bg-slate-100 rounded-lg"></div>
            </div>
          ) : audits.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Datum a čas</th>
                    <th className="py-3 px-4">Předpis / ID</th>
                    <th className="py-3 px-4">Typ / Spouštěč</th>
                    <th className="py-3 px-4">Výsledek API</th>
                    <th className="py-3 px-4">Trvání</th>
                    <th className="py-3 px-4">Změny</th>
                    <th className="py-3 px-4">Chybová zpráva</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {audits.map((audit) => (
                    <tr key={audit.syncId} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-bold block">{new Date(audit.startedAt).toLocaleString('cs-CZ')}</span>
                        <span className="text-[10px] text-slate-400 font-mono text-[9px]">{audit.syncId.slice(0, 8)}...</span>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        <span>{audit.actCode}</span>
                        {audit.legalActTitle && <span className="text-[10px] text-slate-400 font-semibold font-sans block max-w-[150px] truncate" title={audit.legalActTitle}>{audit.legalActTitle}</span>}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-bold block text-[10px] uppercase">{audit.syncType}</span>
                        <span className="text-[10px] text-slate-400">Odp: {audit.initiatedBy}</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {getStatusBadge(audit.status)}
                        {audit.httpStatus && <span className="text-[10px] text-slate-400 font-mono block mt-0.5">HTTP {audit.httpStatus}</span>}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono">{audit.durationMs ? `${audit.durationMs} ms` : '-'}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {audit.status === 'SUCCESS' ? (
                          <div className="text-[11px] font-mono leading-relaxed text-slate-600">
                            <p className="text-emerald-600">Nové: {audit.recordsNew}</p>
                            <p className="text-blue-600">Změněné: {audit.recordsChanged}</p>
                            <p>Celkem: {audit.recordsReceived}</p>
                          </div>
                        ) : '-'}
                      </td>
                      <td className="py-3 px-4 max-w-[200px] truncate font-mono text-[10px] text-rose-700 font-medium" title={audit.errorMessage || ''}>
                        {audit.errorMessage || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12 text-xs text-slate-400 font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              Dosud nebyly zaznamenány žádné synchronizační audity.
            </div>
          )}
        </div>
      )}
    </>
  );
};
