import React from 'react';
import { UseUserProfileReturn } from './useUserProfile';
import {
  Unlink,
} from 'lucide-react';

export const SocialAccountsTab: React.FC<UseUserProfileReturn> = ({ linkedAccounts, handleLinkGoogle, handleLinkMicrosoft, handleUnlinkAccount, securityStatus }) => {
  return (
    <>
      {/* --- TAB 5: PROPOJENÉ SOCIÁLNÍ ÚČTY --- */}
        <div className="space-y-6">
          <div className="space-y-1 pb-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Unlink className="w-4 h-4 text-blue-600" />
              Propojení se sociálními identitami (OAuth 2.0)
            </h3>
            <p className="text-xs text-slate-500">
              Propojte svůj profil s Google nebo Microsoft účtem pro jednoduché přihlášení jedním kliknutím. Po propojení se jako avatar použije profilová fotka z daného účtu, pokud ji účet má.
            </p>
          </div>
          {securityStatus && <div role="status" className={`p-3 rounded-xl border text-xs font-semibold ${securityStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-800 border-red-200'}`}>{securityStatus.text}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Google Account */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Google Účet</span>
                  {linkedAccounts.find((a) => a.provider === 'google') ? (
                    <span className="text-[10px] text-emerald-600 font-bold">{linkedAccounts.find((a) => a.provider === 'google')?.email}</span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Nepropojeno</span>
                  )}
                </div>
              </div>
              {linkedAccounts.find((a) => a.provider === 'google') ? (
                <button
                  type="button"
                  onClick={() => handleUnlinkAccount('google')}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                >
                  Odpojit
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLinkGoogle}
                  className="text-xs font-bold text-blue-900 hover:text-blue-800 transition-colors flex items-center gap-1.5 py-1.5 px-3.5 rounded-xl border border-slate-300 bg-white shadow-2xs cursor-pointer"
                >
                  Propojit Google
                </button>
              )}
            </div>

            {/* Microsoft Account */}
            <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <svg className="w-6 h-6 shrink-0" viewBox="0 0 23 23">
                  <path fill="#f35325" d="M0 0h11v11H0z" />
                  <path fill="#80bb0a" d="M12 0h11v11H12z" />
                  <path fill="#00a1f1" d="M0 12h11v11H0z" />
                  <path fill="#ffb900" d="M12 12h11v11H12z" />
                </svg>
                <div>
                  <span className="text-xs font-bold text-slate-900 block">Microsoft Účet</span>
                  {linkedAccounts.find((a) => a.provider === 'microsoft') ? (
                    <span className="text-[10px] text-emerald-600 font-bold">{linkedAccounts.find((a) => a.provider === 'microsoft')?.email}</span>
                  ) : (
                    <span className="text-[10px] text-slate-400">Nepropojeno</span>
                  )}
                </div>
              </div>
              {linkedAccounts.find((a) => a.provider === 'microsoft') ? (
                <button
                  type="button"
                  onClick={() => handleUnlinkAccount('microsoft')}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 transition-colors flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-rose-50 cursor-pointer"
                >
                  Odpojit
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleLinkMicrosoft}
                  className="text-xs font-bold text-blue-900 hover:text-blue-800 transition-colors flex items-center gap-1.5 py-1.5 px-3.5 rounded-xl border border-slate-300 bg-white shadow-2xs cursor-pointer"
                >
                  Propojit Microsoft
                </button>
              )}
            </div>
          </div>
        </div>
    </>
  );
};
