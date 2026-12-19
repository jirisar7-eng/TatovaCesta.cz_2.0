import React from 'react';
import { UseUserProfileReturn } from './useUserProfile';
import { Bell, Smartphone } from 'lucide-react';
import { NOTIFICATION_CATEGORIES } from '../../../services/notificationCategories';

const ADMIN_ROLES = ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN'];

export const NotificationsTab: React.FC<UseUserProfileReturn> = ({
  savingNotifs, notifMsg, handleSaveNotifications, notifPrefs, setNotifCategory,
  pushState, pushBusy, handleTogglePush, handleTestPush, handleTestEmail, userRole,
}) => {
  const categories = NOTIFICATION_CATEGORIES.filter(c => !c.adminOnly || ADMIN_ROLES.includes(userRole));
  return (
    <div className="space-y-6">
      <div className="space-y-1 pb-4 border-b border-slate-100">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Bell className="w-5 h-5 shrink-0 text-blue-600" aria-hidden />
          Notifikace: e-mail a systémové upozornění
        </h3>
        <p className="text-sm text-slate-500">
          Vyberte si u každé kategorie, zda má chodit e-mailem, jako systémová notifikace do zařízení, obojí, nebo vůbec.
        </p>
      </div>

      <section aria-label="Systémové notifikace tohoto zařízení" className="p-4 rounded-2xl border border-blue-200 bg-blue-50/60 space-y-3 max-w-2xl">
        <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Smartphone className="w-5 h-5 shrink-0 text-blue-700" aria-hidden /> Systémové notifikace tohoto zařízení
        </h4>
        {pushState === 'unsupported' && (
          <p className="text-sm text-slate-600">Tento prohlížeč systémové notifikace nepodporuje. Na iPhonu nejdřív přidejte portál na plochu (Sdílet → Přidat na plochu) a otevřete ho odtud.</p>
        )}
        {pushState === 'denied' && (
          <p className="text-sm text-slate-600">Notifikace jsou pro tatovacesta.cz v prohlížeči zakázané. Povolte je v nastavení webu v prohlížeči a pak je tu zapněte.</p>
        )}
        {(pushState === 'subscribed' || pushState === 'not-subscribed' || pushState === 'default') && (
          <p className="text-sm text-slate-600">
            {pushState === 'subscribed'
              ? 'Systémové notifikace jsou na tomto zařízení zapnuté. Chodí i když portál nemáte otevřený.'
              : 'Zapněte si systémové notifikace a upozornění vám přijdou přímo do zařízení, i když portál nemáte otevřený.'}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={handleTogglePush} disabled={pushBusy || pushState === 'unsupported' || pushState === 'denied'}
            className="min-h-11 px-5 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-sm hover:bg-blue-800 disabled:opacity-50 cursor-pointer">
            {pushBusy ? 'Pracuji…' : pushState === 'subscribed' ? 'Vypnout na tomto zařízení' : 'Zapnout systémové notifikace'}
          </button>
          {pushState === 'subscribed' && (
            <button type="button" onClick={handleTestPush} disabled={pushBusy}
              className="min-h-11 px-5 py-2.5 rounded-xl border border-blue-300 bg-white text-blue-900 font-bold text-sm hover:bg-blue-50 disabled:opacity-50 cursor-pointer">
              Poslat zkušební notifikaci
            </button>
          )}
        </div>
      </section>

      <div className="space-y-3 max-w-2xl">
        <div className="hidden sm:grid grid-cols-[1fr_5rem_6rem] gap-2 px-4 text-sm font-bold text-slate-500" aria-hidden>
          <span>Kategorie</span><span className="text-center">E-mail</span><span className="text-center">Systémová</span>
        </div>
        {categories.map(c => (
          <div key={c.key} className="grid grid-cols-[1fr_5rem_6rem] items-center gap-2 p-4 rounded-2xl border border-slate-200 bg-slate-50/50">
            <div>
              <span className="text-sm font-bold text-slate-900 block">{c.label}</span>
              <span className="text-sm text-slate-500">{c.description}</span>
            </div>
            <label className="flex flex-col items-center gap-1 min-h-11 justify-center cursor-pointer">
              <input type="checkbox" checked={notifPrefs[c.key].email} disabled={c.locked}
                onChange={e => setNotifCategory(c.key, 'email', e.target.checked)}
                aria-label={`${c.label} e-mailem`} className="w-6 h-6 text-blue-600 rounded focus:ring-blue-500 disabled:opacity-50" />
              <span className="text-sm text-slate-500 sm:hidden">E-mail</span>
            </label>
            <label className="flex flex-col items-center gap-1 min-h-11 justify-center cursor-pointer">
              <input type="checkbox" checked={notifPrefs[c.key].push} disabled={c.locked}
                onChange={e => setNotifCategory(c.key, 'push', e.target.checked)}
                aria-label={`${c.label} jako systémová notifikace`} className="w-6 h-6 text-blue-600 rounded focus:ring-blue-500 disabled:opacity-50" />
              <span className="text-sm text-slate-500 sm:hidden">Systémová</span>
            </label>
          </div>
        ))}
        {notifMsg && <p aria-live="polite" className={`p-3 rounded-xl text-sm font-semibold ${notifMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>{notifMsg.text}</p>}
        <button type="button" onClick={handleSaveNotifications} disabled={savingNotifs}
          className="min-h-11 px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-sm hover:bg-blue-800 disabled:opacity-50 cursor-pointer">
          {savingNotifs ? 'Ukládám…' : 'Uložit notifikace'}
        </button>
        <button type="button" onClick={handleTestEmail} disabled={pushBusy}
          className="min-h-11 px-5 py-2.5 rounded-xl border border-blue-300 bg-white text-blue-900 font-bold text-sm hover:bg-blue-50 disabled:opacity-50 cursor-pointer">
          Poslat zkušební e-mail
        </button>
        <p className="text-sm text-slate-500">E-mailová upozornění chodí na adresu vašeho účtu podle zapnutých kategorií výše a nikdy neobsahují obsah zpráv ani částky. Bezpečnostní e-maily (obnova hesla, změny účtu) posíláme vždy, ty vypnout nejdou. Systémová notifikace přijde jen na zařízení, kde ji zapnete výše.</p>
      </div>
    </div>
  );
};
