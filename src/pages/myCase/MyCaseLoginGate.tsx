import React from 'react';
import { Lock } from 'lucide-react';

interface MyCaseLoginGateProps {
  onNavigate?: (path: string) => void;
}

export const MyCaseLoginGate: React.FC<MyCaseLoginGateProps> = ({ onNavigate }) => {
  return (
    <div className="py-20 max-w-xl mx-auto text-center px-4">
      <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-slate-200 shadow-xs">
        <Lock className="w-8 h-8 text-blue-900" />
      </div>
      <h2 className="text-2xl font-extrabold text-slate-900 mb-2">Osobní klientská složka otce</h2>
      <p className="text-sm text-slate-600 mb-6">Pro přístup k vašemu spisu a důkazním materiálům se prosím přihlaste.</p>
      <button
        onClick={() => (onNavigate ? onNavigate('/login') : (window.location.href = '/login'))}
        className="px-6 py-3 rounded-xl bg-blue-900 text-white font-bold text-sm hover:bg-blue-800 transition-all shadow-md cursor-pointer"
      >
        Přihlásit se k účtu
      </button>
    </div>
  );
};
