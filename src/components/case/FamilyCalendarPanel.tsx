import React, { useRef, useState } from 'react';
import { CalendarHeart, Download, Upload } from 'lucide-react';
import { apiFetch } from '../../utils/apiClient';
import {
  FAMILY_CALENDAR_SCOPES,
  buildFamilyCalendarFeed,
  type FamilyCalendarScope,
} from '../../services/familyCalendar/familyCalendarModel';
import type { ClientCase } from '../../types';

interface FamilyCalendarPanelProps {
  activeCase: ClientCase;
  onImported?: () => Promise<void> | void;
}

const authHeaders = (): Record<string, string> => {
  const token = localStorage.getItem('tatovacesta_auth_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Propojení osobní složky s projektem Rodinný kalendář a rituály.
 * Uživatel sám volí rozsah sdílení; výchozí je nejužší.
 */
export const FamilyCalendarPanel: React.FC<FamilyCalendarPanelProps> = ({ activeCase, onImported }) => {
  const [scope, setScope] = useState<FamilyCalendarScope>('handovers');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const previewCount = buildFamilyCalendarFeed(activeCase as any, scope).items.length;

  const download = async (format: 'ics' | 'json') => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const path = format === 'ics'
        ? `/api/cases/${activeCase.id}/family-calendar.ics?scope=${scope}`
        : `/api/cases/${activeCase.id}/family-calendar?scope=${scope}`;
      const res = await apiFetch(path, { credentials: 'include', headers: authHeaders() });
      if (!res.ok) throw new Error(`Export se nezdařil (kód ${res.status}).`);
      const blob = format === 'ics'
        ? await res.blob()
        : new Blob([JSON.stringify((await res.json()).data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'ics' ? 'rodinny-kalendar.ics' : 'rodinny-kalendar.json';
      a.click();
      URL.revokeObjectURL(url);
      setMessage('Soubor pro Rodinný kalendář je stažený. Načtěte ho v Rodinném kalendáři jako import termínů.');
    } catch (err: any) {
      setError(err.message || 'Export se nezdařil.');
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file: File) => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const text = await file.text();
      let body: unknown;
      if (file.name.toLowerCase().endsWith('.ics') || text.includes('BEGIN:VEVENT')) {
        body = { content: text };
      } else {
        body = JSON.parse(text);
      }
      const res = await apiFetch(`/api/cases/${activeCase.id}/family-calendar/import`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Import se nezdařil (kód ${res.status}).`);
      setMessage(
        `Import hotový: přidáno ${data.data.created} termínů, ` +
        `přeskočeno ${data.data.skippedDuplicates} duplicit. Rituály najdete v kalendáři spisu.`,
      );
      await onImported?.();
    } catch (err: any) {
      setError(err.message || 'Import se nezdařil.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <section className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4" aria-label="Rodinný kalendář a rituály">
      <div>
        <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <CalendarHeart className="w-5 h-5 text-emerald-600" />
          Rodinný kalendář a rituály
        </h3>
        <p className="text-sm text-slate-600 mt-1">
          Osobní složku můžete propojit s projektem Rodinný kalendář a rituály.
          Sami zvolíte, které termíny se přenesou. Popisy, spisová značka, účastníci
          ani údaje dětí se nikdy nepřenášejí; citlivé termíny mají obecný název.
        </p>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-slate-800">Co se má přenést do Rodinného kalendáře</legend>
        {FAMILY_CALENDAR_SCOPES.map((option) => (
          <label
            key={option.key}
            className="flex items-start gap-3 p-3 rounded-2xl border border-slate-200 cursor-pointer min-h-[44px]"
          >
            <input
              type="radio"
              name="family-calendar-scope"
              value={option.key}
              checked={scope === option.key}
              onChange={() => setScope(option.key)}
              className="mt-1 w-5 h-5"
            />
            <span>
              <span className="block text-sm font-bold text-slate-900">{option.label}</span>
              <span className="block text-sm text-slate-600">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <p className="text-sm text-slate-700">
        Ve zvoleném rozsahu se přenese <strong>{previewCount}</strong> termínů.
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => download('ics')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Stáhnout pro Rodinný kalendář (.ics)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => download('json')}
          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" /> Stáhnout data (.json)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-slate-800 font-bold text-sm flex items-center gap-2 cursor-pointer"
        >
          <Upload className="w-4 h-4" /> Načíst rituály z Rodinného kalendáře
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".ics,.json,text/calendar,application/json"
          className="hidden"
          aria-label="Soubor z Rodinného kalendáře"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
          }}
        />
      </div>

      {message && <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3">{message}</p>}
      {error && <p className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-xl p-3">{error}</p>}
    </section>
  );
};
