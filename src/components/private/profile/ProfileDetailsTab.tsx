import React, { useMemo, useState } from 'react';
import { User } from '../../../types';
import { UseUserProfileReturn } from './useUserProfile';
import { roleLabel, parentProfileLabel, type ProfileGender } from './profileModel';
import { avatarGallery } from '../../../utils/avatarGenerator';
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

export const ProfileDetailsTab: React.FC<UseUserProfileReturn & { user: User }> = ({ user, name, setName, email, setEmail, phone, setPhone, avatar, setAvatar, firstName, setFirstName, lastName, setLastName, address, setAddress, city, setCity, postalCode, setPostalCode, bio, setBio, autoFillDocs, setAutoFillDocs, gender, setGender, hasChildren, setHasChildren, profileDirty, savingProfile, profileMsg, handleRandomAvatar, handleGenerateAvatarFromPrompt, handleAvatarUpload, avatarPrompt, setAvatarPrompt, avatarPromptMsg, linkedAccounts, handleLinkGoogle, handleLinkMicrosoft, handleSaveProfile }) => {
  const [showGallery, setShowGallery] = useState(false);
  const [galleryGender, setGalleryGender] = useState<'MALE' | 'FEMALE'>(gender === 'FEMALE' ? 'FEMALE' : 'MALE');
  const gallery = useMemo(() => avatarGallery(galleryGender), [galleryGender]);
  const btn = 'min-h-11 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-bold hover:bg-slate-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-2xs';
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

          {/* Avatar: galerie 25+25, zadání textem, vlastní fotka, Google/Microsoft */}
          <section className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4" aria-labelledby="avatar-nadpis">
            <div className="flex flex-col sm:flex-row items-center gap-5">
              {avatar || user.avatar ? (
                <img src={avatar || user.avatar} alt={name} className="w-24 h-24 rounded-2xl border-2 border-blue-600 object-cover bg-white shadow-xs shrink-0" />
              ) : (
                <div className="w-24 h-24 rounded-2xl border-2 border-blue-600 bg-blue-50 flex items-center justify-center text-3xl font-black text-blue-900 shrink-0" aria-hidden="true">{(name || '?').slice(0, 1).toUpperCase()}</div>
              )}
              <div className="space-y-2 text-center sm:text-left flex-1">
                <h4 id="avatar-nadpis" className="text-sm font-bold text-slate-900">Profilová fotografie / Avatar</h4>
                <p className="text-sm text-slate-500 leading-relaxed">
                  Vyberte si z 25 mužských a 25 ženských avatarů, vygenerujte vlastní podle zadání, nahrajte svoji fotku, nebo použijte foto z Google či Microsoftu. Uloží se až tlačítkem Uložit osobní údaje.
                </p>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <button type="button" onClick={() => { setGalleryGender(gender === 'FEMALE' ? 'FEMALE' : 'MALE'); setShowGallery(v => !v); }} aria-expanded={showGallery} className={btn}>
                    <Camera className="w-4 h-4 text-blue-600" />{showGallery ? 'Skrýt galerii avatarů' : 'Vybrat z galerie (25 + 25)'}
                  </button>
                  <button type="button" onClick={handleRandomAvatar} className={btn}>Náhodný podle pohlaví</button>
                  <label className={btn}>
                    Nahrát vlastní fotku
                    <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { void handleAvatarUpload(e.target.files?.[0]); e.target.value = ''; }} />
                  </label>
                  {(avatar || user.avatar) && (
                    <button type="button" onClick={() => setAvatar('')} className={btn}>Odebrat avatar</button>
                  )}
                </div>
                <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                  <button type="button" onClick={handleLinkGoogle} className={btn}>
                    {linkedAccounts.some((a: any) => a.provider === 'google') ? 'Použít foto z Google' : 'Propojit Google a použít foto'}
                  </button>
                  <button type="button" onClick={handleLinkMicrosoft} className={btn}>
                    {linkedAccounts.some((a: any) => a.provider === 'microsoft') ? 'Použít foto z Microsoftu' : 'Propojit Microsoft a použít foto'}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="avatar-zadani" className="block text-xs font-bold text-slate-700 mb-1.5">Generátor avataru podle zadání</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input id="avatar-zadani" type="text" value={avatarPrompt} onChange={(e) => setAvatarPrompt(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleGenerateAvatarFromPrompt(); } }}
                  placeholder="Např. muž s vousy a brýlemi, krátké černé vlasy, modré tričko"
                  className="flex-1 min-h-11 px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none bg-white" />
                <button type="button" onClick={handleGenerateAvatarFromPrompt} className="min-h-11 px-5 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-sm hover:bg-blue-800 cursor-pointer">Vygenerovat podle zadání</button>
              </div>
              <p className="text-xs text-slate-500 mt-1.5">Rozumí česky: muž/žena, účes a barva vlasů, vousy, brýle, náušnice, barva trička a pozadí, pleť. {avatarPromptMsg}</p>
            </div>

            {showGallery && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Galerie avatarů podle pohlaví">
                  {([['MALE', 'Mužské avatary (25)'], ['FEMALE', 'Ženské avatary (25)']] as const).map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={galleryGender === value} onClick={() => setGalleryGender(value)}
                      className={`min-h-11 px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer ${galleryGender === value ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}`}>{label}</button>
                  ))}
                </div>
                <ul className="grid grid-cols-5 gap-2">
                  {gallery.map(item => (
                    <li key={item.id}>
                      <button type="button" aria-label={item.label} aria-pressed={avatar === item.src} onClick={() => setAvatar(item.src)}
                        className={`w-full min-h-11 aspect-square rounded-2xl overflow-hidden border-2 cursor-pointer ${avatar === item.src ? 'border-blue-700 ring-2 ring-blue-300' : 'border-slate-200 hover:border-blue-400'}`}>
                        <img src={item.src} alt="" className="w-full h-full object-cover" loading="lazy" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Pohlaví, matka/otec a děti — řídí rozvržení přehledu */}
          <section className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4" aria-labelledby="pohlavi-deti-nadpis">
            <div>
              <h4 id="pohlavi-deti-nadpis" className="text-sm font-bold text-slate-900">Pohlaví a děti</h4>
              <p className="text-sm text-slate-500 mt-1">Podle volby přizpůsobíme přehled: rodičům spis a péči, bezdětným poradnu a dokumenty. Aktuálně: <strong className="text-slate-800">{parentProfileLabel(gender, hasChildren)}</strong>.</p>
            </div>
            <fieldset>
              <legend className="text-xs font-bold text-slate-700 mb-2">Jsem</legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {([['MALE', 'Muž', 'otec, pokud máte děti'], ['FEMALE', 'Žena', 'matka, pokud máte děti'], ['', 'Neuvádět', 'bez označení']] as [ProfileGender, string, string][]).map(([value, label, hint]) => (
                  <label key={label} className={`min-h-11 px-4 py-2.5 rounded-xl border cursor-pointer flex items-center gap-2.5 text-sm font-bold ${gender === value ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}`}>
                    <input type="radio" name="gender" value={value} checked={gender === value} onChange={() => setGender(value)} className="w-4 h-4 shrink-0" />
                    <span>{label}<span className={`block text-xs font-normal ${gender === value ? 'text-blue-100' : 'text-slate-500'}`}>{hint}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-xs font-bold text-slate-700 mb-2">Děti</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {([[true, 'Mám děti', 'rozvržení pro rodiče'], [false, 'Nemám děti', 'bezdětný / bezdětná']] as [boolean, string, string][]).map(([value, label, hint]) => (
                  <label key={label} className={`min-h-11 px-4 py-2.5 rounded-xl border cursor-pointer flex items-center gap-2.5 text-sm font-bold ${hasChildren === value ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'}`}>
                    <input type="radio" name="hasChildren" checked={hasChildren === value} onChange={() => setHasChildren(value)} className="w-4 h-4 shrink-0" />
                    <span>{label}<span className={`block text-xs font-normal ${hasChildren === value ? 'text-blue-100' : 'text-slate-500'}`}>{hint}</span></span>
                  </label>
                ))}
              </div>
            </fieldset>
            {hasChildren ? (
              <p className="text-sm text-slate-600">Údaje o dětech spravujete v <a href="/muj-pripad" className="font-bold text-blue-800 underline">Mém případu</a>. Tady nastavujete jen to, jak se vám portál uspořádá.</p>
            ) : (
              <p className="text-sm text-slate-600">Bezdětným nebudeme do popředí dávat opatrovnické nástroje. Když se situace změní, volbu tady kdykoli přepnete.</p>
            )}
          </section>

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
