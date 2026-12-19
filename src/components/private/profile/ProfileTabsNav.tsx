import React from 'react';
import { ProfileTab } from './useUserProfile';
import {
  User as UserIcon,
  Monitor,
  KeyRound,
  Lock,
  Fingerprint,
  Unlink,
  Bell,
  LayoutDashboard,
} from 'lucide-react';

export const ProfileTabsNav: React.FC<{ activeTab: ProfileTab; setActiveTab: (tab: ProfileTab) => void }> = ({ activeTab, setActiveTab }) => {
  return (
    <>
      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3 overflow-x-auto scrollbar-thin">
        <button
          onClick={() => setActiveTab('overview')}
          aria-current={activeTab === 'overview' ? 'page' : undefined}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${activeTab === 'overview' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <LayoutDashboard className="w-4 h-4" /> Přehled účtu
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'profile' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          Osobní & Kontaktní údaje
        </button>
        <button
          onClick={() => setActiveTab('appearance')}
          className={`min-h-11 flex items-center gap-2 px-4 py-2.5 rounded-lg font-semibold transition-all ${
            activeTab === 'appearance' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Monitor className="w-4 h-4" />
          Vzhled
        </button>
  


        <button
          onClick={() => setActiveTab('password')}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'password' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          Změna hesla
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'security' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Lock className="w-4 h-4 text-amber-400" />
          Dvoufázové ověření (2FA)
        </button>

        <button
          onClick={() => setActiveTab('passkeys')}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'passkeys' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Fingerprint className="w-4 h-4 text-emerald-400" />
          Bezpečnostní klíče (Passkeys)
        </button>

        <button
          onClick={() => setActiveTab('social')}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'social' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Unlink className="w-4 h-4" />
          Propojené sociální účty
        </button>

        <button
          onClick={() => setActiveTab('notifications')}
          className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shrink-0 ${
            activeTab === 'notifications' ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Bell className="w-4 h-4" />
          Notifikace
        </button>
      </div>
    </>
  );
};
