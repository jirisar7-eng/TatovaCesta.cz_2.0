import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, RotateCcw, Send, X } from 'lucide-react';
import { apiFetch, getAuthHeaders, safeJsonResponse } from '../../utils/apiClient';
import {
  ChatMode, FIRST_POLL_DELAY_MS, INSTANT_UNAVAILABLE_TEXT, PENDING_STORAGE_KEY, PRIVACY_TEXT, PendingQuestion, QueueStatus,
  SofieContext, SofieMessage, TRANSIENT_RETRY_DELAYS_MS, isTerminalStatus, isTransientStatus,
  isComplexQuestion, modeLabel, nowTime, parsePending, pollDelayMs, queueStatusText, quickChoices, senderLabel,
  sourceLabel, transientFailureText, welcomeMessage,
} from './sofieChatModel';

interface Props {
  currentPath?: string;
  pageContext?: Record<string, any>;
  onNavigate?: (path: string) => void;
}

const statusMessage = (p: PendingQuestion, status: QueueStatus | 'ERROR', text?: string): SofieMessage => ({
  id: `q-${p.id}`,
  sender: 'sofie',
  text: text ?? queueStatusText(status),
  timestamp: nowTime(),
  source: 'PORTAL',
  queueStatus: status,
  questionId: p.id,
});

const restoredMessages = (pending: PendingQuestion[]): SofieMessage[] => [
  welcomeMessage(false),
  ...pending.flatMap((p) => [
    { id: `u-${p.id}`, sender: 'user' as const, text: p.question, timestamp: nowTime() },
    statusMessage(p, 'QUEUED'),
  ]),
];

const loadPending = (): PendingQuestion[] => {
  try { return parsePending(window.sessionStorage.getItem(PENDING_STORAGE_KEY)); }
  catch { return []; }
};

export const SofieChatWindow: React.FC<Props> = ({ currentPath = '/' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingInit] = useState<PendingQuestion[]>(loadPending);
  const [messages, setMessages] = useState<SofieMessage[]>(() => restoredMessages(pendingInit));
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<ChatMode>('instant');
  const [waiting, setWaiting] = useState(pendingInit.length);
  const [ctx, setCtx] = useState<SofieContext | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const pendingRef = useRef(new Map(pendingInit.map((p) => [p.id, p])));
  const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const failuresRef = useRef(new Map<string, number>());
  const ctxRef = useRef<SofieContext | null>(null);

  const persistPending = useCallback(() => {
    setWaiting(pendingRef.current.size);
    try {
      window.sessionStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify([...pendingRef.current.values()]));
    } catch { /* bez úložiště polling běží aspoň do obnovení stránky */ }
  }, []);

  const updateStatus = useCallback((p: PendingQuestion, status: QueueStatus | 'ERROR', text?: string, source?: 'SOFIE' | 'PORTAL') => {
    setMessages((prev) => prev.map((m) => (m.id === `q-${p.id}`
      ? { ...statusMessage(p, status, text), source: source ?? 'PORTAL' }
      : m)));
  }, []);

  const finishPending = useCallback((p: PendingQuestion) => {
    pendingRef.current.delete(p.id);
    failuresRef.current.delete(p.id);
    const timer = timersRef.current.get(p.id);
    if (timer) clearTimeout(timer);
    timersRef.current.delete(p.id);
    persistPending();
  }, [persistPending]);

  const poll = useCallback(async (p: PendingQuestion) => {
    if (!pendingRef.current.has(p.id)) return;
    let nextDelay: number | null = null;
    try {
      const res = await apiFetch(`/api/sofie-chat/questions/${encodeURIComponent(p.id)}`, {
        headers: { 'X-Poll-Token': p.pollToken },
      });
      const data = await safeJsonResponse<any>(res);
      if (res.status === 404) {
        updateStatus(p, 'ERROR');
        finishPending(p);
        return;
      }
      if (!res.ok || !data?.status) throw new Error('poll failed');
      failuresRef.current.set(p.id, 0);
      const status = data.status as QueueStatus;
      if (status === 'ANSWERED' && typeof data.answer === 'string' && data.answer) {
        updateStatus(p, 'ANSWERED', ctxRef.current?.isAuthenticated ? `${data.answer}\n\nOdpověď máte uloženou i v soukromých zprávách v profilu.` : data.answer, 'SOFIE');
        finishPending(p);
        return;
      }
      updateStatus(p, status, typeof data.statusText === 'string' ? data.statusText : undefined);
      if (isTerminalStatus(status)) { finishPending(p); return; }
      nextDelay = pollDelayMs(0);
    } catch {
      const failures = (failuresRef.current.get(p.id) || 0) + 1;
      failuresRef.current.set(p.id, failures);
      if (failures >= 3) {
        updateStatus(p, 'QUEUED', `${queueStatusText('QUEUED')} Spojení se právě nedaří, zkouším to dál automaticky.`);
      }
      nextDelay = pollDelayMs(failures);
    }
    if (nextDelay !== null && pendingRef.current.has(p.id)) {
      timersRef.current.set(p.id, setTimeout(() => { void poll(p); }, nextDelay));
    }
  }, [finishPending, updateStatus]);

  const startPolling = useCallback((p: PendingQuestion, firstDelay = FIRST_POLL_DELAY_MS) => {
    const old = timersRef.current.get(p.id);
    if (old) clearTimeout(old);
    timersRef.current.set(p.id, setTimeout(() => { void poll(p); }, firstDelay));
  }, [poll]);

  // Obnovené čekající dotazy po obnovení stránky dál sledujeme.
  useEffect(() => {
    pendingInit.forEach((p) => startPolling(p, 1000));
    const timers = timersRef.current;
    return () => { timers.forEach(clearTimeout); timers.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiFetch(`/api/orion/context?route=${encodeURIComponent(currentPath)}`);
        if (res.ok) {
          const data = await safeJsonResponse<SofieContext>(res);
          if (data) { ctxRef.current = data; setCtx(data); }
        }
      } catch { /* veřejný režim zůstává, kontext není podmínka chatu */ }
    })();
  }, [currentPath]);

  useEffect(() => {
    if (!ctx) return;
    setMessages((prev) => prev.map((m) => (m.id === 'sofie-welcome' ? welcomeMessage(Boolean(ctx.isAuthenticated)) : m)));
  }, [ctx]);

  useEffect(() => {
    if (isOpen) { endRef.current?.scrollIntoView({ behavior: 'smooth' }); inputRef.current?.focus(); }
  }, [messages, isOpen, sending]);

  // Veřejný profil Sofie (/sofie) umí chat otevřít tlačítkem.
  useEffect(() => {
    const onOpen = () => setIsOpen(true);
    window.addEventListener('sofie:open-chat', onOpen);
    return () => window.removeEventListener('sofie:open-chat', onOpen);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setIsOpen(false); launcherRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const sendInstant = async (query: string) => {
    setMessages((p) => [...p, { id: `u-${Date.now()}`, sender: 'user', text: query, timestamp: nowTime() }]);
    setSending(true);
    try {
      let res: Response | null = null; let data: any = null;
      for (let attempt = 0; ; attempt++) {
        try {
          res = await apiFetch('/api/orion', {
            method: 'POST', headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body: JSON.stringify({ message: query, currentRoute: currentPath }),
          });
          data = await safeJsonResponse<any>(res);
          if (!isTransientStatus(res.status)) break;
        } catch { res = null; data = null; }
        if (attempt >= TRANSIENT_RETRY_DELAYS_MS.length) break;
        await new Promise((r) => setTimeout(r, TRANSIENT_RETRY_DELAYS_MS[attempt]));
      }
      const answer = typeof data?.message === 'string' ? data.message : '';
      if (!res || !answer) {
        setMessages((p) => [...p, { id: `e-${Date.now()}`, sender: 'sofie', timestamp: nowTime(), source: 'PORTAL',
          text: transientFailureText, escalateQuery: query }]);
        return;
      }
      const ai = data.source === 'AI';
      setMessages((p) => [...p, { id: `a-${Date.now()}`, sender: 'sofie', timestamp: nowTime(),
        source: ai ? 'AI_PORTAL' : 'PORTAL',
        text: ai ? answer : `${answer}\n\n${INSTANT_UNAVAILABLE_TEXT}`,
        escalateQuery: query }]);
    } finally { setSending(false); }
  };

  const send = async (preset?: string, forceMode?: ChatMode) => {
    const q0 = (preset ?? input).trim();
    if ((forceMode ?? mode) === 'instant' && q0.length >= 3 && !sending) {
      if (!preset) setInput('');
      await sendInstant(q0);
      return;
    }
    const query = (preset ?? input).trim();
    if (!query || sending) return;
    if (query.length < 3) {
      setMessages((p) => [...p, {
        id: `e-${Date.now()}`, sender: 'sofie', timestamp: nowTime(), source: 'PORTAL',
        text: 'Otázka je moc krátká, napište prosím aspoň pár slov.',
      }]);
      return;
    }
    setMessages((p) => [...p, { id: `u-${Date.now()}`, sender: 'user', text: query, timestamp: nowTime() }]);
    if (!preset) setInput('');
    setSending(true);
    try {
      // Při restartu serveru (nasazení) proxy vrací 502/503/504 nebo spojení
      // spadne: zařazení párkrát automaticky zopakujeme.
      let res: Response | null = null;
      let data: any = null;
      for (let attempt = 0; ; attempt++) {
        try {
          res = await apiFetch('/api/sofie-chat/questions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
            body: JSON.stringify({ message: query, currentRoute: currentPath }),
          });
          data = await safeJsonResponse<any>(res);
          if (!isTransientStatus(res.status)) break;
        } catch {
          res = null; data = null;
        }
        if (attempt >= TRANSIENT_RETRY_DELAYS_MS.length) break;
        await new Promise((r) => setTimeout(r, TRANSIENT_RETRY_DELAYS_MS[attempt]));
      }
      if (!res || !res.ok || !data?.id || !data?.pollToken) {
        const transient = !res || isTransientStatus(res.status);
        setMessages((p) => [...p, {
          id: `e-${Date.now()}`, sender: 'sofie', timestamp: nowTime(), source: 'PORTAL',
          queueStatus: 'ERROR',
          text: transient
            ? transientFailureText
            : data?.error || 'Dotaz se nepodařilo zařadit. Zkuste to prosím znovu.',
          failedQuery: transient || !data ? query : undefined,
        }]);
        return;
      }
      const pending: PendingQuestion = { id: String(data.id), pollToken: String(data.pollToken), question: query };
      pendingRef.current.set(pending.id, pending);
      persistPending();
      setMessages((p) => [...p, statusMessage(pending, 'QUEUED', typeof data.message === 'string' ? data.message : undefined)]);
      startPolling(pending);
    } finally { setSending(false); }
  };

  if (!isOpen) {
    return (
      // Tlačítko sedí výš: nad cookie bannerem i PWA výzvou (jejich skutečná
      // výška je v CSS proměnných), aby nikdy nezakrývalo obsah, který nejde
      // posunout — např. tlačítka „Jen nezbytné“ / „Povolit vše“.
      <div className="fixed right-3 z-50 transition-[bottom] duration-300 sm:right-6"
        style={{ bottom: 'calc(var(--tatovacesta-cookie-banner-height, 0px) + var(--tatovacesta-pwa-prompt-height, 0px) + 1rem + env(safe-area-inset-bottom))' }}>
        <button ref={launcherRef} type="button" onClick={() => setIsOpen(true)}
          aria-label={waiting > 0 ? `Otevřít chat se Sofií, ${waiting} dotaz čeká na odpověď` : 'Otevřít chat se Sofií'}
          aria-haspopup="dialog"
          className="flex min-h-11 items-center gap-2 rounded-full bg-slate-900 px-3.5 py-2.5 text-sm font-semibold text-white shadow-lg border border-slate-700 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:min-h-12 sm:px-4 sm:py-3">
          <MessageCircle className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          {/* Na mobilu jen „Sofie“, aby pilulka nezakrývala tlačítka pod ní. */}
          <span className="min-[480px]:hidden" aria-hidden="true">Sofie</span>
          <span className="hidden min-[480px]:inline">Zeptat se Sofie</span>
          {waiting > 0 && (
            <span aria-hidden="true" className="flex min-h-6 min-w-6 items-center justify-center rounded-full bg-cyan-700 px-1.5 text-xs font-bold">
              {waiting}
            </span>
          )}
        </button>
      </div>
    );
  }

  const anonymous = !ctx?.isAuthenticated;
  return (
    <div className="fixed inset-x-2 z-50 transition-[bottom] duration-300 sm:inset-x-auto sm:right-6"
      style={{ bottom: 'calc(var(--tatovacesta-cookie-banner-height, 0px) + 0.5rem + env(safe-area-inset-bottom))' }}>
      <section role="dialog" aria-modal="false" aria-label="Chat se Sofií"
        style={{ height: 'min(640px, calc(100dvh - var(--tatovacesta-cookie-banner-height, 0px) - 1rem - env(safe-area-inset-bottom)))' }}
        className="flex w-full flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl sm:w-[420px]">
        <header className="flex items-start justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-white">Sofie</h2>
            <p className="text-xs text-slate-400">{modeLabel(ctx)} · AI portálu odpoví hned, Sofie osobně přes frontu. Nejde o právní poradenství.</p>
          </div>
          <button type="button" onClick={() => { setIsOpen(false); launcherRef.current?.focus(); }}
            aria-label="Zavřít chat"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div role="log" aria-live="polite" aria-label="Zprávy chatu"
          className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm leading-relaxed">
          {messages.map((m) => (
            <div key={m.id} className={m.sender === 'user' ? 'flex flex-col items-end' : 'flex flex-col items-start'}>
              <div className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 ${
                m.sender === 'user'
                  ? 'rounded-br-md bg-cyan-700 text-white'
                  : m.queueStatus === 'ERROR' || m.queueStatus === 'EXPIRED' || m.queueStatus === 'REJECTED'
                    ? 'rounded-bl-md border border-rose-800 bg-rose-950/50 text-rose-50'
                    : 'rounded-bl-md border border-slate-700 bg-slate-800 text-slate-50'}`}>
                {(m.queueStatus === 'QUEUED' || m.queueStatus === 'CLAIMED') && (
                  <p role="status" className="mb-1 text-xs font-semibold text-cyan-300">
                    {m.queueStatus === 'QUEUED' ? '⏳ Čeká na Sofii' : '✍️ Sofie zpracovává'}
                  </p>
                )}
                {m.text}
                {m.escalateQuery && (
                  <button type="button" disabled={sending} onClick={() => send(m.escalateQuery, 'sofie')}
                    className="mt-2 flex min-h-11 items-center gap-1.5 rounded-lg bg-cyan-800 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                    Předat Sofii{isComplexQuestion(m.escalateQuery) ? ' (doporučeno u složitějšího dotazu)' : ''}
                  </button>
                )}
                {m.failedQuery && (
                  <button type="button" onClick={() => send(m.failedQuery)}
                    className="mt-2 flex min-h-11 items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Zkusit znovu
                  </button>
                )}
              </div>
              <span className="mt-1 px-1 text-[11px] text-slate-500">
                {senderLabel(m)} · {m.timestamp}
                {sourceLabel(m) && (m.source === 'SOFIE' || m.source === 'AI_PORTAL') ? ` · ${sourceLabel(m)}` : ''}
              </span>
            </div>
          ))}
          {sending && (
            <p role="status" className="text-sm text-slate-400">{mode === 'instant' ? 'AI asistent portálu píše…' : 'Odesílám dotaz do fronty…'}</p>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-slate-800 bg-slate-950 px-3 py-2">
          <div role="group" aria-label="Režim odpovědi" className="mb-2 grid grid-cols-2 gap-1.5">
            <button type="button" aria-pressed={mode === 'instant'} onClick={() => setMode('instant')}
              className={`min-h-11 rounded-lg px-2 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${mode === 'instant' ? 'bg-cyan-700 text-white' : 'bg-slate-800 text-slate-300'}`}>
              Hned — AI portálu
            </button>
            <button type="button" aria-pressed={mode === 'sofie'} onClick={() => setMode('sofie')}
              className={`min-h-11 rounded-lg px-2 py-2 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${mode === 'sofie' ? 'bg-cyan-700 text-white' : 'bg-slate-800 text-slate-300'}`}>
              Sofie osobně — fronta
            </button>
          </div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Rychlé volby</p>
          <div className="flex flex-wrap gap-1.5 pb-1">
            {quickChoices(ctx).map((q) => (
              <button key={q} type="button" disabled={sending} onClick={() => send(q)}
                className="min-h-11 shrink-0 rounded-full border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 hover:bg-slate-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                {q}
              </button>
            ))}
          </div>
          <p className="px-1 pt-1 text-[11px] leading-snug text-slate-400">{PRIVACY_TEXT}</p>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 pt-1">
            <label htmlFor="sofie-chat-input" className="sr-only">Vaše otázka pro Sofii</label>
            <textarea id="sofie-chat-input" ref={inputRef} value={input} rows={2} maxLength={2000}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={anonymous ? 'Zeptejte se na obecné téma…' : 'Napište otázku…'}
              disabled={sending}
              className="min-h-11 flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-50" />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Odeslat otázku"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-cyan-700 text-white hover:bg-cyan-600 disabled:bg-slate-800 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
