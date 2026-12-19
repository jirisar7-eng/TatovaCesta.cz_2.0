import React, { useCallback, useEffect, useState } from 'react';
import { Mail, MailOpen, RefreshCw } from 'lucide-react';
import { apiFetch, getAuthHeaders, safeJsonResponse } from '../../../utils/apiClient';

// Soukromé zprávy portálu: odpovědi Sofie na dotazy přihlášeného
// uživatele. Server vrací jen vlastní zprávy; obsah se po 7 dnech maže
// stejně jako dotaz ve frontě, proto tu pravdivě ukazujeme i platnost.

interface PrivateMessage {
  id: string;
  sender: string;
  kind?: 'answer' | 'direct';
  subject: string;
  question: string;
  body: string;
  answeredAt: string | null;
  expiresAt: string;
  readAt: string | null;
  unread: boolean;
}

const formatDate = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString('cs-CZ', {
        timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : '';

export const PrivateMessagesTab: React.FC = () => {
  const [items, setItems] = useState<PrivateMessage[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [openId, setOpenId] = useState<string | null>(null);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async (offset = 0) => {
    if (offset === 0) setState('loading'); else setLoadingMore(true);
    try {
      const res = await apiFetch(`/api/private-messages?limit=50&offset=${offset}`, { headers: getAuthHeaders() });
      const data = await safeJsonResponse<any>(res);
      if (!res.ok || !Array.isArray(data?.items)) throw new Error('load failed');
      setItems((prev) => {
        if (offset === 0) return data.items;
        const seen = new Set(prev.map((m) => m.id));
        return [...prev, ...data.items.filter((m: PrivateMessage) => !seen.has(m.id))];
      });
      setUnreadTotal(Number.isFinite(data.unreadCount) ? data.unreadCount : data.items.filter((m: PrivateMessage) => m.unread).length);
      setHasMore(Boolean(data.hasMore));
      setState('ready');
    } catch {
      if (offset === 0) setState('error');
    } finally {
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const toggle = async (message: PrivateMessage) => {
    const opening = openId !== message.id;
    setOpenId(opening ? message.id : null);
    if (opening && message.unread) {
      setItems((prev) => prev.map((m) => (m.id === message.id ? { ...m, unread: false, readAt: new Date().toISOString() } : m)));
      setUnreadTotal((prev) => Math.max(0, prev - 1));
      try {
        const res = await apiFetch(`/api/private-messages/${encodeURIComponent(message.id)}/read`, {
          method: 'POST', headers: getAuthHeaders(),
        });
        if (!res.ok) throw new Error('mark read failed');
      } catch {
        // Nepovedlo se uložit: vrať pravdivý nepřečtený stav, čtení ale neblokuj.
        setItems((prev) => prev.map((m) => (m.id === message.id ? { ...m, unread: true, readAt: null } : m)));
        setUnreadTotal((prev) => prev + 1);
      }
    }
  };

  const unreadCount = unreadTotal;

  return (
    <section aria-labelledby="soukrome-zpravy" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 id="soukrome-zpravy" className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-700" aria-hidden="true" />
            Soukromé zprávy
            {unreadCount > 0 && (
              <span className="rounded-full bg-blue-900 px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount} nepřečtených
              </span>
            )}
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Odpovědi Sofie na vaše dotazy i její přímé zprávy vám přijdou sem.
            Zpráva se maže po 7 dnech stejně jako dotaz. Nejde o právní poradenství.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load(0)}
          className="min-h-11 px-3 rounded-xl bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> Obnovit
        </button>
      </div>

      {state === 'loading' && <p className="text-sm text-slate-600" aria-live="polite">Načítám zprávy…</p>}
      {state === 'error' && (
        <p className="text-sm text-red-700" role="alert">
          Zprávy se nepodařilo načíst. Zkuste prosím Obnovit.
        </p>
      )}
      {state === 'ready' && items.length === 0 && (
        <p className="text-sm text-slate-600">
          Zatím tu žádnou zprávu nemáte. Když se Sofie zeptáte v přihlášeném režimu,
          její odpověď vám přijde sem.
        </p>
      )}

      <ul className="space-y-3">
        {items.map((message) => {
          const open = openId === message.id;
          return (
            <li key={message.id} className={`rounded-2xl border ${message.unread ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-white'}`}>
              <button
                type="button"
                onClick={() => void toggle(message)}
                aria-expanded={open}
                className="w-full min-h-11 px-4 py-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 rounded-2xl"
              >
                <span className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  {message.unread
                    ? <Mail className="w-4 h-4 shrink-0 text-blue-700" aria-hidden="true" />
                    : <MailOpen className="w-4 h-4 shrink-0 text-slate-400" aria-hidden="true" />}
                  {message.sender}: {message.subject}
                  {message.unread && <span className="text-xs font-bold text-blue-800">nová</span>}
                </span>
                <span className="block text-sm text-slate-600 mt-1">{formatDate(message.answeredAt)}</span>
              </button>
              {open && (
                <div className="px-4 pb-4 space-y-3 text-sm leading-relaxed">
                  {message.question && (
                    <div>
                      <p className="font-bold text-slate-700">Váš dotaz</p>
                      <p className="whitespace-pre-wrap text-slate-700">{message.question}</p>
                    </div>
                  )}
                  <div>
                    <p className="font-bold text-slate-700">{message.kind === 'direct' ? 'Zpráva od Sofie' : 'Odpověď Sofie'}</p>
                    <p className="whitespace-pre-wrap text-slate-900">{message.body}</p>
                  </div>
                  <p className="text-xs text-slate-500">
                    Zpráva je dostupná do {formatDate(message.expiresAt)}, pak se smaže.
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {state === 'ready' && hasMore && (
        <button
          type="button"
          disabled={loadingMore}
          onClick={() => void load(items.length)}
          className="min-h-11 px-4 rounded-xl bg-slate-50 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
        >
          {loadingMore ? 'Načítám…' : 'Načíst starší zprávy'}
        </button>
      )}
    </section>
  );
};
