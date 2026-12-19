import React from 'react';
import { User } from '../../../types';
import { Briefcase, KeyRound, LogOut } from 'lucide-react';
import { canSeeVaultLink, roleLabel, VAULT_PROFILE_LINK, parentProfileLabel, userGender, userHasChildren } from './profileModel';

interface ProfileHeaderProps {
  user: User;
  onOpenCase?: () => void;
  onLogout?: () => void;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({ user, onOpenCase, onLogout }) => {
  const showVaultLink = canSeeVaultLink(user);
  return (
  <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-100 gap-4">
    <div className="flex items-center gap-3.5 min-w-0">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
        {user.avatar ? (
          <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
        ) : (
          <span className="font-black text-slate-600" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span>
        )}
      </div>
      <div className="min-w-0">
        <h1 className="text-xl font-black text-slate-900">Můj profil a správa účtu</h1>
        <p className="text-xs text-slate-500 mt-0.5 break-words">
          <strong className="text-slate-800">{user.name}</strong> ({user.email}) · {roleLabel(user.role)} · {parentProfileLabel(userGender(user), userHasChildren(user))}
        </p>
      </div>
    </div>
    {(showVaultLink || onOpenCase || onLogout) && (
      <div className="flex flex-wrap items-center gap-2">
        {showVaultLink && (
          <a href={VAULT_PROFILE_LINK} className="min-h-11 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-900 text-xs font-bold transition-colors flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-rose-600" />
            Trezor tajemství
          </a>
        )}
        {onOpenCase && (
          <button type="button" onClick={onOpenCase} className="min-h-11 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer">
            <Briefcase className="w-4 h-4 text-blue-600" />
            {userHasChildren(user) ? 'Osobní spis' : 'Můj případ'}
          </button>
        )}
        {onLogout && (
          <button type="button" onClick={onLogout} className="min-h-11 px-4 py-2 rounded-xl border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer">
            <LogOut className="w-4 h-4" />
            Odhlásit se
          </button>
        )}
      </div>
    )}
  </div>
  );
};
