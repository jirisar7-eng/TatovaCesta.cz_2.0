import React, { useState } from 'react';
import { passwordStrength } from './profileModel';
import { UseUserProfileReturn } from './useUserProfile';
import {
  CheckCircle2,
  AlertCircle,
  Save,
  Lock,
  KeyRound,
} from 'lucide-react';

export const PasswordTab: React.FC<UseUserProfileReturn> = ({ oldPassword, setOldPassword, newPassword, setNewPassword, confirmPassword, setConfirmPassword, changingPassword, passStatus, handlePasswordSubmit }) => {
  const [show, setShow] = useState(false);
  const strength = passwordStrength(newPassword);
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
                type={show ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
                placeholder="••••••••" autoComplete="current-password"
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                Nové heslo
              </label>
              <input
                type={show ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Minimálně 8 znaků" autoComplete="new-password"
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                Potvrzení nového hesla
              </label>
              <input
                type={show ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Opakujte nové heslo" autoComplete="new-password"
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer min-h-11">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="w-4 h-4" /> Zobrazit hesla
            </label>
            {newPassword && (
              <div aria-live="polite">
                <div className="flex gap-1">{[1,2,3,4,5].map(i => <div key={i} className={`h-2 flex-1 rounded-full ${i <= strength.score ? (strength.score <= 2 ? 'bg-red-500' : strength.score === 3 ? 'bg-amber-500' : 'bg-emerald-600') : 'bg-slate-200'}`} />)}</div>
                <p className="text-[11px] text-slate-500 mt-1">Síla hesla: <strong>{strength.label}</strong> · {strength.checks.filter(c => !c.done).map(c => c.label.toLowerCase()).join(', ') || 'splňuje vše'}</p>
              </div>
            )}
            {confirmPassword && newPassword !== confirmPassword && <p className="text-[11px] text-red-700 font-semibold">Hesla se zatím neshodují.</p>}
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
