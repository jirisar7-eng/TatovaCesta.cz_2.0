import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, LogIn, MessageCircle, RotateCcw, Send, X } from 'lucide-react';
import { apiFetch, safeJsonResponse } from '../../utils/apiClient';
import {
  SofieContext, SofieMessage, TRANSIENT_RETRY_DELAYS_MS, isTransientStatus, modeLabel,
  nowTime, quickChoices, sourceLabel, transientFailureText, welcomeMessage,
} from './sofieChatModel';

interface Props {
  currentPath?: string;
  pageContext?: Record<string, any>;
  onNavigate?: (path: string) => void;
}

export const SofieChatWindow: React.FC<Props> = ({ currentPath = '/', pageContext, onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<SofieMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [ctx, setCtx] = useState<SofieContext | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);

  const loadContext = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/orion/context?route=${encodeURIComponent(currentPath)}`);
      if (res.ok) {
        const data = await safeJsonResponse<SofieContext>(res);
        if (data) setCtx(data);
      }
    } catch { /* veřejný režim zůstává, kontext není podmínka chatu */ }
  }, [currentPath]);

  useEffect(() => { loadContext(); }, [loadContext]);
  useEffect(() => {
    if (messages.length === 0) setMessages([welcomeMessage(Boolean(ctx?.isAuthenticated))]);
  }, [ctx?.isAuthenticated, messages.length]);
  useEffect(() => {
    if (isOpen) { endRef.current?.scrollIntoView({ behavior: 'smooth' }); inputRef.current?.focus(); }
  }, [messages, isOpen, loading]);
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setIsOpen(false); launcherRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const send = async (preset?: string) => {
    const query = (preset ?? input).trim();
    if (!query || loading) return;
    setMessages((p) => [...p, { id: `u-${Date.now()}`, sender: 'user', text: query, timestamp: nowTime() }]);
    if (!preset) setInput('');
    setLoading(true);
    try {
      // Při restartu serveru (nasazení) proxy vrací 502/503/504 nebo spojení
      // spadne: dotaz párkrát automaticky zopakujeme, místo abychom ho
      // hned označili za zamítnutý.
      let res: Response | null = null;
      let data: any = null;
      for (let attempt = 0; ; attempt++) {
        try {
          res = await apiFetch('/api/orion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: query, currentRoute: currentPath, pageContext: pageContext || {} }),
          });
          data = await safeJsonResponse<any>(res);
          if (!isTransientStatus(res.status)) break;
        } catch {
          res = null; data = null;
        }
        if (attempt >= TRANSIENT_RETRY_DELAYS_MS.length) break;
        await new Promise((r) => setTimeout(r, TRANSIENT_RETRY_DELAYS_MS[attempt]));
      }
      if (!res || !res.ok || !data) {
        const transient = !res || isTransientStatus(res.status);
        setMessages((p) => [...p, {
          id: `e-${Date.now()}`, sender: 'sofie', timestamp: nowTime(),
          decision: transient ? undefined : 'DENY',
          text: transient
            ? transientFailureText
            : data?.message || data?.error || 'Dotaz se nepodařilo odeslat. Zkuste to prosím znovu.',
          failedQuery: transient || (res && res.status >= 500) || !data ? query : undefined,
          correlationId: data?.correlationId,
        }]);
      } else {
        setMessages((p) => [...p, {
          id: `s-${Date.now()}`, sender: 'sofie', timestamp: nowTime(),
          text: data.message || 'Dotaz byl zpracován.',
          decision: data.decision,
          source: data.source === 'AI' ? 'AI' : 'DETERMINISTIC',
          proposedActions: data.proposedActions,
          correlationId: data.correlationId,
        }]);
      }
    } catch {
      setMessages((p) => [...p, {
        id: `e-${Date.now()}`, sender: 'sofie', timestamp: nowTime(),
        text: transientFailureText, failedQuery: query,
      }]);
    } finally { setLoading(false); }
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
        <button ref={launcherRef} type="button" onClick={() => setIsOpen(true)}
          aria-label="Otevřít chat se Sofií" aria-haspopup="dialog"
          className="flex min-h-12 items-center gap-2 rounded-full bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-lg border border-slate-700 hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
          <MessageCircle className="h-5 w-5 text-cyan-300" aria-hidden="true" />
          Zeptat se Sofie
        </button>
      </div>
    );
  }

  const anonymous = !ctx?.isAuthenticated;
  return (
    <div className="fixed inset-x-2 bottom-2 z-50 sm:inset-x-auto sm:bottom-6 sm:right-6">
      <section role="dialog" aria-modal="false" aria-label="Chat se Sofií"
        className="flex h-[min(640px,calc(100dvh-1rem))] w-full flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl sm:w-[420px]">
        <header className="flex items-start justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-white">Sofie</h2>
            <p className="text-xs text-slate-400">{modeLabel(ctx)} · Pomůžu najít další krok, nejde o právní poradenství.</p>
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
                  : m.decision === 'DENY'
                    ? 'rounded-bl-md border border-rose-800 bg-rose-950/50 text-rose-50'
                    : 'rounded-bl-md border border-slate-700 bg-slate-800 text-slate-50'}`}>
                {m.decision === 'HUMAN_APPROVAL_REQUIRED' && (
                  <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> Čeká na schválení člověkem, nic se samo neprovede.
                  </p>
                )}
                {m.text}
                {m.proposedActions && m.proposedActions.length > 0 && (
                  <ul className="mt-2 space-y-1 border-t border-slate-700 pt-2 text-xs">
                    {m.proposedActions.map((a, i) => (
                      <li key={i}><span className="font-semibold text-amber-200">Návrh:</span> {a.title}</li>
                    ))}
                  </ul>
                )}
                {m.failedQuery && (
                  <button type="button" onClick={() => send(m.failedQuery)}
                    className="mt-2 flex min-h-11 items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Zkusit znovu
                  </button>
                )}
                {m.decision === 'DENY' && anonymous && onNavigate && (
                  <button type="button" onClick={() => { setIsOpen(false); onNavigate('/login'); }}
                    className="mt-2 flex min-h-11 items-center gap-1.5 rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" /> Přihlásit se
                  </button>
                )}
              </div>
              <span className="mt-1 px-1 text-[11px] text-slate-500">
                {m.sender === 'user' ? 'Vy' : 'Sofie'} · {m.timestamp}
                {sourceLabel(m) ? ` · ${sourceLabel(m)}` : ''}
              </span>
            </div>
          ))}
          {loading && (
            <p role="status" className="text-sm text-slate-400">Sofie píše…</p>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-slate-800 bg-slate-950 px-3 py-2">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Rychlé volby</p>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {quickChoices(ctx).map((q) => (
              <button key={q} type="button" disabled={loading} onClick={() => send(q)}
                className="min-h-11 shrink-0 rounded-full border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-slate-100 hover:bg-slate-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                {q}
              </button>
            ))}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 pt-1">
            <label htmlFor="sofie-chat-input" className="sr-only">Vaše otázka pro Sofii</label>
            <textarea id="sofie-chat-input" ref={inputRef} value={input} rows={2}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={anonymous ? 'Zeptejte se na obecné téma…' : 'Napište otázku…'}
              disabled={loading}
              className="min-h-11 flex-1 resize-none rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500 disabled:opacity-50" />
            <button type="submit" disabled={loading || !input.trim()} aria-label="Odeslat otázku"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-xl bg-cyan-700 text-white hover:bg-cyan-600 disabled:bg-slate-800 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300">
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
