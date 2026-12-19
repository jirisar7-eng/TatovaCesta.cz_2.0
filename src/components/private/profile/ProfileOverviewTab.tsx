import React from 'react';
import { User } from '../../../types';
import { UseUserProfileReturn, ProfileTab } from './useUserProfile';
import { profileCompleteness, securityChecklist, roleLabel, parentProfileLabel, profileLayout } from './profileModel';
import { CheckCircle2, Circle, ShieldCheck, UserRound, ArrowRight, Users } from 'lucide-react';

const Bar: React.FC<{ percent: number; label: string }> = ({ percent, label }) => (
  <div>
    <div className="flex justify-between text-xs font-bold text-slate-700"><span>{label}</span><span>{percent} %</span></div>
    <div className="h-2.5 mt-1.5 rounded-full bg-slate-200 overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`h-full rounded-full ${percent === 100 ? 'bg-emerald-600' : 'bg-blue-700'}`} style={{ width: `${percent}%` }} />
    </div>
  </div>
);

export const ProfileOverviewTab: React.FC<UseUserProfileReturn & { user: User }> = ({ user, setActiveTab, is2faEnabled, passkeys, linkedAccounts, phone, name, city, address, gender, hasChildren }) => {
  const completeness = profileCompleteness(user, { name, phone, city, address });
  const security = securityChecklist({ totpEnabled: is2faEnabled, passkeyCount: passkeys.length, linkedCount: linkedAccounts.length, phone: phone || user.phone });
  const fmt = (d?: string) => d ? new Date(d).toLocaleDateString('cs-CZ') : 'neuvedeno';
  const layout = profileLayout(gender, hasChildren);
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50"><span className="text-slate-500 block">Role</span><strong className="text-slate-900">{roleLabel(user.role)}</strong></div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50"><span className="text-slate-500 block">Pohlaví a děti</span><strong className="text-slate-900">{parentProfileLabel(gender, hasChildren)}</strong></div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50"><span className="text-slate-500 block">Účet od</span><strong className="text-slate-900">{fmt(user.createdAt)}</strong></div>
        <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50"><span className="text-slate-500 block">Poslední přihlášení</span><strong className="text-slate-900">{fmt(user.lastLoginAt)}</strong></div>
      </div>

      <section className="space-y-3" aria-labelledby="rozvrzeni-profilu">
        <h3 id="rozvrzeni-profilu" className="text-sm font-bold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4 text-blue-600" />{layout.title}</h3>
        <p className="text-sm text-slate-500">{layout.description}</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {layout.shortcuts.map(item => (
            <li key={item.href}>
              <a href={item.href} className="min-h-11 flex items-center gap-2 px-3 py-2.5 rounded-xl border border-slate-200 text-left hover:bg-slate-50">
                <span className="flex-1"><span className="block text-sm font-bold text-slate-800">{item.label}</span><span className="block text-xs text-slate-500">{item.description}</span></span>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setActiveTab('profile')} className="min-h-11 px-3 text-sm font-bold text-blue-800 underline cursor-pointer">Změnit pohlaví nebo děti</button>
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><UserRound className="w-4 h-4 text-blue-600" />Úplnost profilu</h3>
        <Bar percent={completeness.percent} label="Vyplněné údaje" />
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {completeness.items.map(i => (
            <li key={i.key}>
              <button type="button" onClick={() => setActiveTab(i.tab as ProfileTab)} className="w-full min-h-11 flex items-center gap-2 px-3 rounded-xl border border-slate-200 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                {i.done ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <Circle className="w-4 h-4 text-slate-300 shrink-0" />}
                <span className="flex-1">{i.label}</span>{!i.done && <ArrowRight className="w-3.5 h-3.5 text-slate-400" />}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-600" />Zabezpečení účtu</h3>
        <Bar percent={security.percent} label="Splněná doporučení" />
        <ul className="space-y-2">
          {security.items.map(i => (
            <li key={i.key}>
              <button type="button" onClick={() => setActiveTab(i.tab as ProfileTab)} className="w-full min-h-11 flex items-center gap-2 px-3 rounded-xl border border-slate-200 text-left text-xs hover:bg-slate-50 cursor-pointer">
                {i.done ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <Circle className="w-4 h-4 text-amber-500 shrink-0" />}
                <span className="flex-1 font-semibold text-slate-700">{i.label}</span>
                <span className={i.done ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>{i.hint}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-slate-500">Přehled vychází z údajů vašeho účtu. Kliknutím na položku přejdete rovnou k jejímu nastavení.</p>
      </section>
    </div>
  );
};
