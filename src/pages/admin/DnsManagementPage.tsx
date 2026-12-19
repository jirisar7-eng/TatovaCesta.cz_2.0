import { apiFetch } from '../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { Trash2, Plus, RefreshCw, Search } from 'lucide-react';

interface DnsRecord {
  id: string;
  name: string;
  type: string;
  value: string;
  ttl: number;
}

export const DnsManagementPage: React.FC = () => {
  const [records, setRecords] = useState<DnsRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newRecord, setNewRecord] = useState({ name: '', type: 'A', value: '', ttl: 60 });
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [diagnostic, setDiagnostic] = useState<any>(null);
  const [publicRecords, setPublicRecords] = useState<any[]>([]);

  const loadRecords = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/admin/dns');
      const data = await res.json().catch(() => null);
      setDiagnostic(data?.diagnostic ?? null);
      setPublicRecords(Array.isArray(data?.publicRecords) ? data.publicRecords : []);
      if (!res.ok || data?.error) {
        setConfigured(data?.configured ?? null);
        throw new Error(data?.error || 'DNS záznamy se nepodařilo načíst. Zkuste to prosím znovu.');
      }
      const recordsList = Array.isArray(data) ? data : (data.records || data.data || []);
      setConfigured(data?.configured ?? true);
      setRecords(recordsList);
    } catch (err: any) {
      setRecords([]);
      setError(err.message || 'DNS záznamy se nepodařilo načíst. Zkuste to prosím znovu.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadRecords(); }, []);

  const handleAddRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/api/admin/dns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRecord),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'DNS záznam se nepodařilo přidat. Zkuste to prosím znovu.');
      await loadRecords();
      setNewRecord({ name: '', type: 'A', value: '', ttl: 60 });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Opravdu chcete smazat tento DNS záznam?')) return;
    try {
      const res = await apiFetch(`/api/admin/dns/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || 'DNS záznam se nepodařilo smazat. Zkuste to prosím znovu.');
      await loadRecords();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const filteredRecords = records.filter(r =>
    (filterType === 'ALL' || r.type === filterType) &&
    (r.name.toLowerCase().includes(searchTerm.toLowerCase()) || r.value.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const applyPreset = (type: string, name: string, value: string) => {
    setNewRecord({ name, type, value, ttl: 60 });
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Správa DNS záznamů</h1>
      {error && (
        <div className="bg-red-100 text-red-800 p-4 rounded flex items-center justify-between gap-3">
          <span>
            {error}
            {diagnostic?.hint && <span className="block mt-1 text-sm">{diagnostic.hint}</span>}
            {diagnostic && (
              <span className="block mt-1 text-xs">
                Poskytovatel: {diagnostic.provider} · Doména: {diagnostic.domain}
                {diagnostic.httpStatus ? ` · HTTP ${diagnostic.httpStatus}` : ''}
                {diagnostic.nameservers?.length ? ` · Jmenné servery: ${diagnostic.nameservers.join(', ')}` : ''}
              </span>
            )}
          </span>
          <button type="button" onClick={loadRecords} disabled={isLoading} className="shrink-0 px-3 py-1.5 bg-white border border-red-200 rounded text-sm font-bold flex items-center gap-1.5 disabled:opacity-50">
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} /> Zkusit znovu
          </button>
        </div>
      )}
      
      {publicRecords.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow space-y-2">
          <h2 className="font-semibold text-lg">Veřejný DNS náhled (jen ke čtení)</h2>
          <p className="text-sm text-slate-500">Záznamy z veřejného DNS. Upravovat je lze jen u poskytovatele, který doménu skutečně obsluhuje.</p>
          <ul className="text-sm space-y-1">
            {publicRecords.map((r, i) => (
              <li key={i} className="flex gap-3"><span className="font-bold w-16">{r.type}</span><span className="break-all">{r.value}</span></li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-white p-6 rounded-lg shadow space-y-4">
        <h2 className="font-semibold text-lg">Přidat záznam</h2>
        <form onSubmit={handleAddRecord} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <input required disabled={isLoading || !!error || configured === false} type="text" placeholder="Název (subdoména)" className="border p-2 rounded disabled:opacity-50" value={newRecord.name} onChange={e => setNewRecord({...newRecord, name: e.target.value})} />
          <select disabled={isLoading || !!error || configured === false} className="border p-2 rounded disabled:opacity-50" value={newRecord.type} onChange={e => setNewRecord({...newRecord, type: e.target.value})}>
            {['A', 'CNAME', 'TXT', 'MX'].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <input required disabled={isLoading || !!error || configured === false} type="text" placeholder="Hodnota / IP" className="border p-2 rounded disabled:opacity-50" value={newRecord.value} onChange={e => setNewRecord({...newRecord, value: e.target.value})} />
          <button type="submit" disabled={isLoading || !!error || configured === false} className="bg-blue-600 text-white p-2 rounded flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"><Plus size={16}/> Přidat</button>
        </form>

        <div className="pt-4 border-t flex flex-wrap gap-2">
            <span className="text-sm text-slate-500 font-medium self-center mr-2">Rychlé předvolby:</span>
            <button type="button" disabled={isLoading || !!error || configured === false} onClick={() => applyPreset('TXT', '@', 'v=spf1 include:_spf.google.com ~all')} className="text-xs bg-slate-100 p-2 rounded hover:bg-slate-200 disabled:opacity-50 disabled:cursor-not-allowed">SPF</button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="p-4 border-b flex gap-4">
            <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 text-slate-400" size={16}/>
                <input type="text" placeholder="Hledat..." className="border p-2 pl-8 rounded w-full" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <select className="border p-2 rounded" value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="ALL">Všechny typy</option>
                {['A', 'CNAME', 'TXT', 'MX'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
        </div>
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="p-3">Název</th>
              <th className="p-3">Typ</th>
              <th className="p-3">Hodnota</th>
              <th className="p-3 text-right">Akce</th>
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">Načítám DNS záznamy…</td></tr>
            )}
            {!isLoading && !error && records.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">Zatím tu nejsou žádné DNS záznamy.</td></tr>
            )}
            {!isLoading && !error && records.length > 0 && filteredRecords.length === 0 && (
              <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">Žádný záznam neodpovídá hledání nebo filtru.</td></tr>
            )}
            {!isLoading && filteredRecords.map(rec => (
              <tr key={rec.id} className="border-b">
                <td className="p-3">{rec.name}</td>
                <td className="p-3">{rec.type}</td>
                <td className="p-3">{rec.value}</td>
                <td className="p-3 text-right">
                  <button onClick={() => handleDelete(rec.id)} disabled={!!error || configured === false} className="text-red-600 disabled:opacity-50 disabled:cursor-not-allowed" title="Smazat záznam"><Trash2 size={16}/></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
