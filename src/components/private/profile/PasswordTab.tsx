import React from 'react';
import { UseUserProfileReturn } from './useUserProfile';
import {
  CheckCircle2,
  AlertCircle,
  Save,
  Lock,
  KeyRound,
} from 'lucide-react';

export const PasswordTab: React.FC<UseUserProfileReturn> = ({ oldPassword, setOldPassword, newPassword, setNewPassword, confirmPassword, setConfirmPassword, changingPassword, passStatus, handlePasswordSubmit }) => {
  return (
    <>
        <div className="space-y-6 max-w-lg">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-600" />
              Změna přihlašovacího hesla
            </h3>
            <p className="text-xs text-slate-500">
              Pro maximální bezpečnost doporučujeme používat silné heslo o délce alespoň 8 znaků obsahující kombinaci písmen, čísel a symbolů.
            </p>
          </div>

          {passStatus && (
            <div
              className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-medium ${
                passStatus.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {passStatus.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{passStatus.text}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-400" />
                Původní heslo
              </label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                Nové heslo
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Minimálně 6 znaků"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                Potvrzení nového hesla
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Opakujte nové heslo"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-xs hover:bg-blue-800 transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50 mt-2"
            >
              <Save className="w-4 h-4" />
              {changingPassword ? 'Aktualizuji...' : 'Aktualizovat heslo'}
            </button>
          </form>
        </div>
    </>
  );
};
