import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Globe2, Search } from 'lucide-react';
import { apiFetch } from '../../utils/apiClient';

// Externí právní zdroje (EUR-Lex, HUDOC, datové schránky) v administraci
// Státní data & API Hub: pravdivý stav konektorů a živé hledání.
// Výsledky jsou externí zdroje s odkazem na originál, ne obsah portálu.
interface ConnectorStatus {
  id: string; name: string; provider: string; endpoint: string;
  configured: boolean; note: string;
  lastSuccessAt: string | null; lastError: string | null; cacheEntries: number;
}
interface ResultItem { title?: string; name?: string; url?: string; date?: string; celex?: string; appNo?: string; id?: string; ico?: string; city?: string }

const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleString('cs-CZ') : 'zatím nevoláno');

export const ExternalLegalPanel: React.FC = () => {
  const [connectors, setConnectors] = useState<ConnectorStatus[]>([]);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('rodičovská odpovědnost');
  const [czechOnly, setCzechOnly] = useState(true);
  const [busy, setBusy] = useState('');
  const [heading, setHeading] = useState('');
  const [items, setItems] = useState<ResultItem[]>([]);
  const [notice, setNotice] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/external-legal/status');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Stav externích zdrojů se nepodařilo načíst.');
      setConnectors(data.connectors || []);
      setError('');
    } catch (err: any) { setError(err.message || 'Stav externích zdrojů se nepodařilo načíst.'); }
  }, []);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  const run = async (kind: 'eurlex' | 'hudoc' | 'isds') => {
    setBusy(kind); setNotice(''); setItems([]);
    try {
      const url = kind === 'eurlex'
        ? `/api/external-legal/eurlex?q=${encodeURIComponent(query)}`
        : kind === 'hudoc'
          ? `/api/external-legal/hudoc?q=${encodeURIComponent(query)}&cze=${czechOnly ? '1' : '0'}`
          : `/api/external-legal/isds/verify?name=${encodeURIComponent(query)}`;
      const res = await apiFetch(url);
      const data = await res.json().catch(() => ({}));
      if (!data.success) throw new Error(data.error || 'Externí zdroj neodpověděl.');
      setHeading(data.sourceLabel || '');
      setItems(kind === 'isds' ? (data.matches || []) : (data.data || []));
      setNotice([
        data.isCached ? 'Z cache portálu.' : 'Živě načteno.',
        data.warning || '',
        kind === 'isds' && !data.found ? 'V seznamu orgánů veřejné moci nenalezeno.' : '',
      ].filter(Boolean).join(' '));
      loadStatus();
    } catch (err: any) { setNotice(err.message || 'Externí zdroj neodpověděl.'); }
    finally { setBusy(''); }
  };

  return (
    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
      <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
        <Globe2 className="w-5 h-5" /> Externí právní zdroje (EUR-Lex, HUDOC, datové schránky)
      </h3>
      <p className="text-sm text-slate-600 mt-2">
        Bezplatné veřejné zdroje bez klíče. Výsledky jsou externí obsah s odkazem na
        originál — portál je nekopíruje ani neshrnuje a informace nejsou právní poradenství.
      </p>
      {error && <div className="mt-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm px-4 py-3">{error}</div>}

      <div className="grid gap-3 mt-4 md:grid-cols-3">
        {connectors.map((c) => (
          <article key={c.id} className="rounded-xl border border-slate-200 p-4">
            <div className="font-bold text-sm text-slate-900">{c.name}</div>
            <div className="text-sm text-slate-500">{c.provider}</div>
            <p className="text-sm text-slate-600 mt-2">{c.note}</p>
            <dl className="text-sm text-slate-600 mt-3 space-y-1">
              <div>Stav: {c.configured ? 'nastaveno (bez klíče)' : 'nenastaveno'}</div>
              <div>Poslední úspěch: {fmt(c.lastSuccessAt)}</div>
              <div>Cache: {c.cacheEntries} záznamů</div>
              {c.lastError && <div className="text-rose-700">Poslední chyba: {c.lastError}</div>}
            </dl>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-3">
        <label className="text-sm font-bold text-slate-900" htmlFor="external-legal-query">
          Téma, název instituce, nebo ID datové schránky
        </label>
        <input id="external-legal-query" value={query} onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 rounded-xl border border-slate-300 px-3 text-sm" />
        <label className="flex items-center gap-2 text-sm text-slate-700 min-h-11">
          <input type="checkbox" checked={czechOnly} onChange={(e) => setCzechOnly(e.target.checked)} className="w-5 h-5" />
          HUDOC: jen rozsudky proti České republice (článek 8)
        </label>
        <div className="flex flex-wrap gap-2">
          {([['eurlex', 'Hledat v EUR-Lexu'], ['hudoc', 'Hledat v HUDOCu'], ['isds', 'Ověřit datovou schránku']] as const).map(([kind, label]) => (
            <button key={kind} onClick={() => run(kind)} disabled={Boolean(busy) || !query.trim()}
              className="min-h-11 px-4 rounded-xl bg-slate-900 text-white text-sm font-bold inline-flex items-center gap-2 disabled:opacity-40">
              <Search className="w-4 h-4" /> {busy === kind ? 'Načítám…' : label}
            </button>
          ))}
        </div>
        {notice && <p className="text-sm text-slate-600">{notice}</p>}
        {heading && items.length > 0 && <h4 className="font-bold text-sm text-slate-900">{heading}</h4>}
        <ul className="grid gap-2">
          {items.map((item, i) => (
            <li key={`${item.celex || item.appNo || item.id || i}`} className="rounded-xl border border-slate-200 p-3 text-sm">
              <div className="font-bold text-slate-900">{item.title || item.name}</div>
              <div className="text-slate-500">
                {[item.date, item.celex && `CELEX ${item.celex}`, item.appNo && `stížnost č. ${item.appNo}`,
                  item.id && `ID DS ${item.id}`, item.ico && `IČO ${item.ico}`, item.city].filter(Boolean).join(' · ')}
              </div>
              {item.url && (
                <a href={item.url} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 min-h-11 text-blue-800 font-bold">
                  Originál u externího zdroje <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
