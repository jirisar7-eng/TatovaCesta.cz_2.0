import React, { useCallback, useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import { apiFetch, getAuthHeaders, safeJsonResponse } from '../../utils/apiClient';

interface MessagesButtonProps {
  id: string;
  active: boolean;
  onOpen: () => void;
}

/**
 * Ikona soukromých zpráv v hlavičce po přihlášení. Odznak ukazuje počet
 * nepřečtených zpráv (notifikace) z API; obnovuje se každou minutu a při
 * návratu na kartu, aby nová odpověď Sofie byla vidět bez obnovení stránky.
 * Obsah zpráv se sem nenačítá, jen počet.
 */
export const MessagesButton: React.FC<MessagesButtonProps> = ({ id, active, onOpen }) => {
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const res = await apiFetch('/api/private-messages?limit=1&offset=0', { headers: getAuthHeaders() });
      const data = await safeJsonResponse<any>(res);
      if (res.ok && Number.isFinite(data?.unreadCount)) {
        setUnreadCount(Math.max(0, data.unreadCount));
      }
    } catch {
      // Výpadek sítě odznak nemění; ikona dál vede do zpráv.
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(), 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [refresh]);

  const label = unreadCount > 0
    ? `Soukromé zprávy, ${unreadCount} nepřečtených`
    : 'Soukromé zprávy';

  return (
    <button
      id={id}
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      onClick={onOpen}
      className={`relative flex items-center justify-center w-11 h-11 shrink-0 rounded-xl border shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        active
          ? 'bg-blue-800 text-white border-blue-800'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
      }`}
    >
      <Mail className="w-5 h-5" aria-hidden="true" />
      {unreadCount > 0 && (
        <span
          aria-hidden="true"
          className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-extrabold leading-5 text-center border-2 border-white"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
};
