import { apiFetch } from '../../utils/apiClient';
import React, { useEffect, useState } from 'react';
import { AuditLog } from '../../types';
import { ShieldCheck, Search, RefreshCw, Clock } from 'lucide-react';

export const AuditLogViewer: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filterModule, setFilterModule] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<string | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [knownModules, setKnownModules] = useState<string[]>([]);

  const fetchLogs = async () => {
    setLoading(true);
    setError(null);
    try {
      const url = filterModule ? `/api/audit?module=${encodeURIComponent(filterModule)}` : '/api/audit';
      const res = await apiFetch(url);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !Array.isArray(data.logs)) {
        throw new Error(data?.error || `Audit log nelze načíst (HTTP ${res.status}) — stav UNKNOWN.`);
      }
      setLogs(data.logs);
      setSource(data.source || null);
      setTruncated(!!data.truncated);
      if (!filterModule) {
        setKnownModules(Array.from(new Set<string>(data.logs.map((l: AuditLog) => l.module))).sort());
      }
    } catch (err: any) {
      // An error is not an empty audit trail.
      setError(err.message || 'Audit log nelze načíst — stav UNKNOWN.');
      setLogs([]);
      setSource(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [filterModule]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Clock className="w-6 h-6 text-indigo-600" />
            Audit Log (Systémový protokol změn)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Záznam všech administrátorských operací, úprav textů, změn rolí a modifikací modulů.
          </p>
        </div>

        <button
          onClick={fetchLogs}
          className="px-3.5 py-2 border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Obnovit protokol
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center gap-3 text-xs shadow-2xs">
        <label className="font-semibold text-slate-700">Filtrovat modul:</label>
        <select
          value={filterModule}
          onChange={(e) => setFilterModule(e.target.value)}
          className="p-2 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-indigo-600"
        >
          <option value="">Všechny moduly</option>
          {knownModules.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">{error}</div>
      )}
      {!error && source && (
        <p className="text-[11px] text-slate-500">
          Zdroj: {source === 'DATABASE' ? 'databáze (audit log)' : 'jen paměť procesu — databáze není připojená, záznamy nejsou trvalé'}
          {truncated ? ' · zobrazeno nejnovějších 200 záznamů' : ''}
        </p>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
            <tr>
              <th className="p-3.5">Čas razítka</th>
              <th className="p-3.5">Uživatel</th>
              <th className="p-3.5">Modul</th>
              <th className="p-3.5">Akce</th>
              <th className="p-3.5">Detail změny</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr><td colSpan={5} className="p-8 text-center text-slate-400">Načítám audit log…</td></tr>
            )}
            {!loading && !error && logs.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-slate-400">Žádné záznamy pro zvolený filtr.</td></tr>
            )}
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/80">
                <td className="p-3.5 text-slate-500 font-mono text-[11px] whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString('cs-CZ')}
                </td>

                <td className="p-3.5 font-bold text-slate-900">
                  {log.userEmail || 'neuvedeno'}
                </td>

                <td className="p-3.5">
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold">
                    {log.module}
                  </span>
                </td>

                <td className="p-3.5 font-mono text-blue-900 font-semibold">{log.action}</td>

                <td className="p-3.5 text-slate-700 leading-relaxed max-w-md">{log.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
