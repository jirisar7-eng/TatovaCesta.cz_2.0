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
  Mail,
  LayoutDashboard,
  LucideIcon,
} from 'lucide-react';

interface ProfileTabItem {
  tab: ProfileTab;
  label: string;
  icon: LucideIcon;
  iconClassName?: string;
}

// Všech 9 sekcí profilu musí být vidět najednou i na mobilu a tabletu.
// Dřív byla lišta vodorovně posuvná (overflow-x-auto), takže na tabletu
// byly vidět jen první 4 záložky a zbytek byl schovaný mimo obrazovku
// bez jakéhokoli náznaku, že jde posunout. Proto mřížka místo posunu:
// mobil 2 sloupce, širší mobil 3, tablet a desktop 4.
const PROFILE_TABS: ProfileTabItem[] = [
  { tab: 'overview', label: 'Přehled účtu', icon: LayoutDashboard },
  { tab: 'messages', label: 'Soukromé zprávy', icon: Mail },
  { tab: 'profile', label: 'Osobní & Kontaktní údaje', icon: UserIcon },
  { tab: 'appearance', label: 'Vzhled', icon: Monitor },
  { tab: 'password', label: 'Změna hesla', icon: KeyRound },
  { tab: 'security', label: 'Dvoufázové ověření (2FA)', icon: Lock, iconClassName: 'text-amber-500' },
  { tab: 'passkeys', label: 'Bezpečnostní klíče (Passkeys)', icon: Fingerprint, iconClassName: 'text-emerald-500' },
  { tab: 'social', label: 'Propojené sociální účty', icon: Unlink },
  { tab: 'notifications', label: 'Notifikace', icon: Bell },
];

export const ProfileTabsNav: React.FC<{ activeTab: ProfileTab; setActiveTab: (tab: ProfileTab) => void }> = ({ activeTab, setActiveTab }) => {
  return (
    <nav aria-label="Sekce profilu" className="border-b border-slate-200 pb-4">
      <ul className="grid grid-cols-2 min-[480px]:grid-cols-3 lg:grid-cols-4 gap-2">
        {PROFILE_TABS.map(({ tab, label, icon: Icon, iconClassName }) => {
          const isActive = activeTab === tab;
          return (
            <li key={tab} className="flex">
              <button
                type="button"
                onClick={() => setActiveTab(tab)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full min-h-11 px-3 py-2.5 rounded-xl text-sm font-bold leading-snug text-left transition-colors flex items-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-900 focus-visible:ring-offset-2 ${
                  isActive
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? '' : iconClassName ?? ''}`} aria-hidden="true" />
                <span>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
