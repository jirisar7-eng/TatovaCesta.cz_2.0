import React from 'react';
import { User } from '../../../types';
import {
  User as UserIcon,
} from 'lucide-react';

export const ProfileHeader: React.FC<{ user: User }> = ({ user }) => {
  return (
    <>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-100 gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <UserIcon className="w-5 h-5 text-blue-600" />
            Můj Profil & Správa Účtu
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Centrální správa vašeho uživatelského účtu, bezpečnostních klíčů, hesla a autentizačních metod.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-mono text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
            ID uživatele: {user.id}
          </span>
        </div>
      </div>
    </>
  );
};
