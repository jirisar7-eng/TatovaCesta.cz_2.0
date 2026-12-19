import React, { useCallback, useEffect, useState } from 'react';
import { Mail, MailOpen, RefreshCw, Send } from 'lucide-react';
import { apiFetch, getAuthHeaders, safeJsonResponse } from '../../utils/apiClient';

// Samostatná stránka soukromých zpráv (/portal/zpravy), oddělená od
// Můj profil a správa účtu: odpovědi Sofie i vzájemné zprávy přihlášených
// uživatelů. Server vrací jen zprávy, kde je uživatel odesílatel nebo
// příjemce. Zprávy od Sofie se mažou po 7 dnech; zprávy mezi uživateli
// zůstávají ve schránce.

interface PrivateMessage {
  id: string;
  sender: string;
  recipient?: string;
  kind?: 'answer' | 'direct' | 'user';
  direction?: 'incoming' | 'outgoing';
  canReply?: boolean;
  subject: string;
  question: string;
  body: string;
  answeredAt: string | null;
  expiresAt: string | null;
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

export const PrivateMessagesView: React.FC = () => {
  const [items, setItems] = useState<PrivateMessage[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [openId, setOpenId] = useState<string | null>(null);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [composeTo, setComposeTo] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sendState, setSendState] = useState<{ ok: boolean; text: string } | null>(null);
  const [replyBody, setReplyBody] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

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

  const sendMessage = async () => {
    setSending(true);
    setSendState(null);
    try {
      const res = await apiFetch('/api/private-messages', {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: composeTo, subject: composeSubject, body: composeBody }),
      });
      const data = await safeJsonResponse<any>(res);
      if (!res.ok) throw new Error(data?.error || 'Zprávu se nepodařilo odeslat.');
      setComposeTo('');
      setComposeSubject('');
      setComposeBody('');
      setSendState({ ok: true, text: 'Zpráva byla odeslána.' });
      await load(0);
    } catch (error) {
      setSendState({ ok: false, text: error instanceof Error ? error.message : 'Zprávu se nepodařilo odeslat.' });
    } finally {
      setSending(false);
    }
  };

  const sendReply = async (message: PrivateMessage) => {
    const body = replyBody[message.id] || '';
    setReplyingId(message.id);
    setSendState(null);
    try {
      const res = await apiFetch(`/api/private-messages/${encodeURIComponent(message.id)}/reply`, {
        method: 'POST',
        headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      const data = await safeJsonResponse<any>(res);
      if (!res.ok) throw new Error(data?.error || 'Odpověď se nepodařilo odeslat.');
      setReplyBody((prev) => ({ ...prev, [message.id]: '' }));
      setSendState({ ok: true, text: 'Odpověď byla odeslána.' });
      await load(0);
    } catch (error) {
      setSendState({ ok: false, text: error instanceof Error ? error.message : 'Odpověď se nepodařilo odeslat.' });
    } finally {
      setReplyingId(null);
    }
  };

  const unreadCount = unreadTotal;

  return (
    <section aria-labelledby="soukrome-zpravy" className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs max-w-5xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="soukrome-zpravy" className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-700" aria-hidden="true" />
            Soukromé zprávy
            {unreadCount > 0 && (
              <span className="rounded-full bg-blue-900 px-2 py-0.5 text-xs font-bold text-white">
                {unreadCount} nepřečtených
              </span>
            )}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Sem chodí odpovědi Sofie i soukromé zprávy od ostatních uživatelů.
            Zprávy od Sofie se mažou po 7 dnech; zprávy mezi uživateli zůstávají
            ve schránce. Nejde o právní poradenství.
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

      <form
        className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
        onSubmit={(event) => { event.preventDefault(); void sendMessage(); }}
      >
        <h2 className="text-sm font-bold text-slate-900">Napsat soukromou zprávu</h2>
        <p className="text-sm text-slate-600">
          Zadejte přesný e-mail, kterým se příjemce přihlašuje na portál.
          Seznam uživatelů ani jejich e-maily veřejně neukazujeme.
        </p>
        <div>
          <label htmlFor="sz-prijemce" className="block text-sm font-bold text-slate-700">E-mail příjemce</label>
          <input
            id="sz-prijemce"
            type="email"
            required
            autoComplete="email"
            value={composeTo}
            onChange={(event) => setComposeTo(event.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            placeholder="prijemce@example.cz"
          />
        </div>
        <div>
          <label htmlFor="sz-predmet" className="block text-sm font-bold text-slate-700">Předmět</label>
          <input
            id="sz-predmet"
            type="text"
            maxLength={200}
            value={composeSubject}
            onChange={(event) => setComposeSubject(event.target.value)}
            className="mt-1 w-full min-h-11 rounded-xl border border-slate-300 px-3 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
            placeholder="Soukromá zpráva"
          />
        </div>
        <div>
          <label htmlFor="sz-text" className="block text-sm font-bold text-slate-700">Zpráva</label>
          <textarea
            id="sz-text"
            required
            maxLength={8000}
            rows={4}
            value={composeBody}
            onChange={(event) => setComposeBody(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="min-h-11 px-4 rounded-xl bg-blue-900 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {sending ? 'Odesílám…' : 'Odeslat zprávu'}
        </button>
        {sendState && (
          <p className={`text-sm ${sendState.ok ? 'text-green-700' : 'text-red-700'}`} role={sendState.ok ? 'status' : 'alert'}>
            {sendState.text}
          </p>
        )}
      </form>

      {state === 'loading' && <p className="text-sm text-slate-600" aria-live="polite">Načítám zprávy…</p>}
      {state === 'error' && (
        <p className="text-sm text-red-700" role="alert">
          Zprávy se nepodařilo načíst. Zkuste prosím Obnovit.
        </p>
      )}
      {state === 'ready' && items.length === 0 && (
        <p className="text-sm text-slate-600">
          Zatím tu žádnou zprávu nemáte. Můžete napsat jinému uživateli podle
          jeho e-mailu, nebo se zeptat Sofie v přihlášeném režimu.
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
                  {message.direction === 'outgoing' ? `Vy → ${message.recipient || 'uživatel'}: ${message.subject}` : `${message.sender}: ${message.subject}`}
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
                    <p className="font-bold text-slate-700">
                      {message.kind === 'user'
                        ? (message.direction === 'outgoing' ? 'Vaše zpráva' : `Zpráva od uživatele ${message.sender}`)
                        : message.kind === 'direct' ? 'Zpráva od Sofie' : 'Odpověď Sofie'}
                    </p>
                    <p className="whitespace-pre-wrap text-slate-900">{message.body}</p>
                  </div>
                  {message.expiresAt && (
                    <p className="text-xs text-slate-500">
                      Zpráva je dostupná do {formatDate(message.expiresAt)}, pak se smaže.
                    </p>
                  )}
                  {message.kind === 'user' && message.canReply && (
                    <form
                      className="space-y-2"
                      onSubmit={(event) => { event.preventDefault(); void sendReply(message); }}
                    >
                      <label htmlFor={`sz-odpoved-${message.id}`} className="block text-sm font-bold text-slate-700">
                        Odpovědět
                      </label>
                      <textarea
                        id={`sz-odpoved-${message.id}`}
                        required
                        maxLength={8000}
                        rows={3}
                        value={replyBody[message.id] || ''}
                        onChange={(event) => setReplyBody((prev) => ({ ...prev, [message.id]: event.target.value }))}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                      />
                      <button
                        type="submit"
                        disabled={replyingId === message.id}
                        className="min-h-11 px-4 rounded-xl bg-blue-900 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        {replyingId === message.id ? 'Odesílám…' : 'Odeslat odpověď'}
                      </button>
                    </form>
                  )}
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
