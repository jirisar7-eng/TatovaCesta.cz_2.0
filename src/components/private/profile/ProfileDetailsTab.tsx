import React from 'react';
import { User } from '../../../types';
import { UseUserProfileReturn } from './useUserProfile';
import { roleLabel } from './profileModel';
import {
  User as UserIcon,
  Mail,
  Phone,
  Camera,
  CheckCircle2,
  AlertCircle,
  Save,
  Shield,
} from 'lucide-react';

export const ProfileDetailsTab: React.FC<UseUserProfileReturn & { user: User }> = ({ user, name, setName, email, setEmail, phone, setPhone, avatar, setAvatar, firstName, setFirstName, lastName, setLastName, address, setAddress, city, setCity, postalCode, setPostalCode, bio, setBio, autoFillDocs, setAutoFillDocs, profileDirty, savingProfile, profileMsg, handleRandomAvatar, handleSaveProfile }) => {
  return (
    <>
      {/* --- TAB 1: OSOBNÍ ÚDAJE & AVATAR --- */}
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {profileMsg && (
            <div
              className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-medium ${
                profileMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {profileMsg.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{profileMsg.text}</span>
            </div>
          )}

          {/* Avatar & Account Banner */}
          <div className="flex flex-col sm:flex-row items-center gap-6 p-5 rounded-2xl bg-slate-50 border border-slate-200">
            {avatar || user.avatar ? (
              <img src={avatar || user.avatar} alt={name} className="w-20 h-20 rounded-2xl border-2 border-blue-600 object-cover bg-white shadow-xs shrink-0" />
            ) : (
              <div className="w-20 h-20 rounded-2xl border-2 border-blue-600 bg-blue-50 flex items-center justify-center text-2xl font-black text-blue-900 shrink-0" aria-hidden="true">{(name || '?').slice(0, 1).toUpperCase()}</div>
            )}
            <div className="space-y-2 text-center sm:text-left flex-1">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Profilová fotografie / Avatar</h4>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Vygenerujte si nový bezpečný náhodný avatar pro anonymizovanou reprezentaci v komunitních fórech a systému.
              </p>
              <button
                type="button"
                onClick={handleRandomAvatar}
                className="px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                Vygenerovat nový avatar
              </button>
              {(avatar || user.avatar) && (
                <button type="button" onClick={() => setAvatar('')} className="ml-2 px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer">Odebrat avatar</button>
              )}
              <p className="text-[11px] text-slate-400">Avatar se uloží až tlačítkem Uložit osobní údaje.</p>
            </div>
          </div>

          {/* Account Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                Jméno a příjmení
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                E-mailová adresa (Účet)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                Telefonní číslo
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Nepovinné" autoComplete="tel"
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-slate-400" />
                Systémová role účtu
              </label>
              <input
                type="text"
                value={roleLabel(user.role)}
                disabled
                className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-blue-900 bg-slate-100 cursor-not-allowed uppercase"
              />
            </div>
            {([
              ['Jméno', firstName, setFirstName, 'given-name'], ['Příjmení', lastName, setLastName, 'family-name'],
              ['Ulice a číslo popisné', address, setAddress, 'street-address'], ['Město', city, setCity, 'address-level2'],
              ['PSČ', postalCode, setPostalCode, 'postal-code'],
            ] as const).map(([label, value, setter, auto]) => (
              <div key={label}>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">{label} <span className="font-normal text-slate-400">(nepovinné)</span></label>
                <input type="text" value={value} onChange={(e) => setter(e.target.value)} autoComplete={auto} inputMode={label === 'PSČ' ? 'numeric' : undefined}
                  className="w-full min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50" />
              </div>
            ))}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Krátké představení <span className="font-normal text-slate-400">(nepovinné, max. 500 znaků)</span></label>
              <textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, 500))} rows={3}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-slate-50/50" />
              <p className="text-[11px] text-slate-400 mt-1">{bio.length} / 500</p>
            </div>
            <label className="sm:col-span-2 flex items-center justify-between gap-4 p-4 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer min-h-11">
              <span><span className="text-xs font-bold text-slate-900 block">Předvyplňovat dokumenty mými údaji</span>
              <span className="text-[11px] text-slate-500">Jméno a adresa se nabídnou ve vzorech dokumentů. Údaje zůstávají jen ve vašem účtu.</span></span>
              <input type="checkbox" checked={autoFillDocs} onChange={(e) => setAutoFillDocs(e.target.checked)} className="w-5 h-5 shrink-0 cursor-pointer" />
            </label>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <span className="text-[11px] text-slate-500" aria-live="polite">{profileDirty ? 'Máte neuložené změny.' : 'Vše je uložené.'}</span>
            <button
              type="submit"
              disabled={savingProfile || !profileDirty}
              className="px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-xs hover:bg-blue-800 transition-colors flex items-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? 'Ukládám...' : profileDirty ? 'Uložit osobní údaje' : 'Uloženo'}
            </button>
          </div>
        </form>
    </>
  );
};
