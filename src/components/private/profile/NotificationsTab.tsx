import React from 'react';
import { UseUserProfileReturn } from './useUserProfile';
import {
  Bell,
} from 'lucide-react';

export const NotificationsTab: React.FC<UseUserProfileReturn> = ({ emailNotifs, setEmailNotifs, caseUpdates, setCaseUpdates, savingNotifs, notifMsg, handleSaveNotifications }) => {
  return (
    <>
        <div className="space-y-6">
          <div className="space-y-1 pb-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 shrink-0 text-blue-600" />
              E-mailové notifikace & Systémová upozornění
            </h3>
            <p className="text-xs text-slate-500">
              Přizpůsobte si, jaké e-mailové zprávy a připomínky chcete dostávat.
            </p>
          </div>

          <div className="space-y-4 max-w-lg">
            <label className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
              <div>
                <span className="text-xs font-bold text-slate-900 block">Systémové notifikace na e-mail</span>
                <span className="text-[11px] text-slate-500">Zasílat informace o důležitých novinkách a změnách v portálu.</span>
              </div>
              <input
                type="checkbox"
                checked={emailNotifs}
                onChange={(e) => setEmailNotifs(e.target.checked)}
                className="w-5 h-5 shrink-0 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
              <div>
                <span className="text-xs font-bold text-slate-900 block">Připomínky termínů a kalendáře péče</span>
                <span className="text-[11px] text-slate-500">Upozornění na nadcházející jednání OSPOD, soudní stání a předávání dětí.</span>
              </div>
              <input
                type="checkbox"
                checked={caseUpdates}
                onChange={(e) => setCaseUpdates(e.target.checked)}
                className="w-5 h-5 shrink-0 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
              />
            </label>
            {notifMsg && <p aria-live="polite" className={`p-3 rounded-xl text-xs font-semibold ${notifMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>{notifMsg.text}</p>}
            <button type="button" onClick={handleSaveNotifications} disabled={savingNotifs} className="min-h-11 px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-xs hover:bg-blue-800 disabled:opacity-50 cursor-pointer">{savingNotifs ? 'Ukládám...' : 'Uložit notifikace'}</button>
            <p className="text-[11px] text-slate-500">Bezpečnostní e-maily (obnova hesla, změny účtu) posíláme vždy, ty vypnout nejdou.</p>
          </div>
        </div>
    </>
  );
};
