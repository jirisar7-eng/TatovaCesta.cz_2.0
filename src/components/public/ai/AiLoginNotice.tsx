import React from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';

/**
 * AI endpointy (/api/ai/*) na backendu vyžadují přihlášení (requireAuth).
 * Hostovi proto předem ukážeme výzvu k přihlášení místo chyby až po odeslání.
 */
export const AiLoginNotice: React.FC<{ onNavigate?: (path: string) => void }> = ({ onNavigate }) => {
  const { currentUser } = useAuth();
  if (currentUser) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 text-amber-900 p-5 rounded-3xl text-sm font-semibold flex flex-col sm:flex-row sm:items-center gap-4">
      <span className="flex items-center gap-2">
        <Lock className="w-5 h-5 shrink-0" />
        AI funkce jsou dostupné po přihlášení. Bez přihlášení si můžete stránku prohlédnout, ale AI odpověď se nevygeneruje.
      </span>
      <button
        onClick={() => onNavigate?.('/login')}
        className="px-5 py-2.5 bg-blue-900 text-white font-bold rounded-xl text-xs hover:bg-blue-950 transition-all self-start sm:self-auto shrink-0 cursor-pointer"
      >
        Přihlásit se
      </button>
    </div>
  );
};
