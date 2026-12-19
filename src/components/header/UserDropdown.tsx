import React from 'react';
import { Briefcase, LogOut, Shield, User as UserIcon, Users } from 'lucide-react';
import type { CurrentUser, Logout } from './types';

interface UserDropdownProps {
  /** Prefix id prvků, aby standardní a kompaktní hlavička neměly duplicitní id. */
  idPrefix: string;
  currentUser: NonNullable<CurrentUser>;
  logout: Logout;
  isAuthorizedAdmin: boolean;
  isAuthorizedTeam: boolean;
  /**
   * Odkazy na Team/Administraci zobrazit jen tam, kde není přepínač vrstev
   * (mobil). Na tabletu a desktopu je přepínač Veřejnost/Portál/Team/CMS
   * v hlavičce, takže by v profilu byly duplicitní.
   */
  showLayerLinks: boolean;
  onNavigate?: (path: string) => void;
  onClose: () => void;
}

const itemClassName =
  'w-full min-h-11 text-left px-4 py-2.5 hover:bg-slate-50 flex items-center gap-2.5 font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-inset';

/** Sdílené profilové menu hlavičky pro mobil, tablet i desktop. */
export const UserDropdown: React.FC<UserDropdownProps> = ({
  idPrefix,
  currentUser,
  logout,
  isAuthorizedAdmin,
  isAuthorizedTeam,
  showLayerLinks,
  onNavigate,
  onClose,
}) => {
  const go = (path: string) => {
    onClose();
    if (onNavigate) onNavigate(path);
  };

  return (
    <div
      id={`${idPrefix}-menu`}
      role="menu"
      aria-label="Profil a účet"
      className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-sm"
    >
      <div className="px-4 py-2 border-b border-slate-100">
        <span className="font-bold text-slate-900 block truncate">{currentUser.name}</span>
        <span className="text-slate-500 text-xs block truncate">{currentUser.email}</span>
        <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 rounded-md text-[11px] font-bold">
          Role: {currentUser.role}
        </span>
      </div>

      <button
        id={`${idPrefix}-case`}
        type="button"
        role="menuitem"
        onClick={() => go('/muj-pripad')}
        className={`${itemClassName} text-slate-800`}
      >
        <Briefcase className="w-4 h-4 shrink-0 text-blue-600" aria-hidden="true" />
        <span>Osobní spis / Můj případ</span>
      </button>

      <button
        id={`${idPrefix}-profile`}
        type="button"
        role="menuitem"
        onClick={() => go('/portal/profil')}
        className={`${itemClassName} text-slate-800`}
      >
        <UserIcon className="w-4 h-4 shrink-0 text-slate-600" aria-hidden="true" />
        <span>Můj profil (správa účtu)</span>
      </button>

      {showLayerLinks && isAuthorizedTeam && (
        <button
          id={`${idPrefix}-team`}
          type="button"
          role="menuitem"
          onClick={() => go('/team')}
          className={`${itemClassName} text-blue-700`}
        >
          <Users className="w-4 h-4 shrink-0 text-blue-600" aria-hidden="true" />
          <span>Team Center (projekt)</span>
        </button>
      )}

      {showLayerLinks && isAuthorizedAdmin && (
        <button
          id={`${idPrefix}-admin`}
          type="button"
          role="menuitem"
          onClick={() => go('/administrace')}
          className={`${itemClassName} text-amber-700`}
        >
          <Shield className="w-4 h-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>Administrace</span>
        </button>
      )}

      <div className="border-t border-slate-100 my-1" />

      <button
        id={`${idPrefix}-logout`}
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          logout();
          if (onNavigate) onNavigate('/login');
        }}
        className={`${itemClassName} font-bold text-rose-600 hover:bg-rose-50`}
      >
        <LogOut className="w-4 h-4 shrink-0 text-rose-500" aria-hidden="true" />
        <span>Odhlásit se</span>
      </button>
    </div>
  );
};
