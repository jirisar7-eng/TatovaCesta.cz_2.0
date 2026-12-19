import React from 'react';
import { UserCheck, Play } from 'lucide-react';
import { apiFetch } from '../../../../utils/apiClient';
import { AiFormsState } from './useAiForms';

type ProfileFormProps = Pick<AiFormsState, 'profile' | 'setProfile' | 'childrenList' | 'selectedChildId' | 'handleSelectChild' | 'childFirstName' | 'setChildFirstName' | 'childLastName' | 'setChildLastName' | 'childBirthDate' | 'setChildBirthDate' | 'childAddressMode' | 'setChildAddressMode' | 'childAddress' | 'setChildAddress' | 'courtAddress' | 'setCourtAddress' | 'handleGenerateDocument' | 'generationError'>;

export const ProfileForm: React.FC<ProfileFormProps> = ({ profile, setProfile, childrenList, selectedChildId, handleSelectChild, childFirstName, setChildFirstName, childLastName, setChildLastName, childBirthDate, setChildBirthDate, childAddressMode, setChildAddressMode, childAddress, setChildAddress, courtAddress, setCourtAddress, handleGenerateDocument, generationError }) => (
  <>
    {/* 2. Profile & Children Variables Form */}
    <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4 text-xs">
      <div className="border-b border-slate-100 pb-2">
        <h3 className="font-extrabold text-slate-900 flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-indigo-600" />
          2. Údaje pro vyplnění dokumentu
        </h3>
      </div>

      {/* Child Selection Dropdown if children exist */}
      {childrenList.length > 0 && (
        <div className="p-3 bg-indigo-50/50 rounded-2xl border border-indigo-100 space-y-1">
          <label className="block text-indigo-900 font-bold text-[11px]">
            Vybrat dítě z profilu:
          </label>
          <select
            value={selectedChildId}
            onChange={(e) => handleSelectChild(e.target.value)}
            className="w-full p-2 text-xs bg-white border border-indigo-200 rounded-xl font-bold text-indigo-950 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {childrenList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.firstName || c.name} {c.lastName} ({c.birthDate ? `nar. ${c.birthDate}` : 'bez data'})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="space-y-3">
        <strong className="text-[11px] uppercase tracking-wider text-slate-400 font-black block">
          Údaje navrhovatele (Otec)
        </strong>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-slate-600 font-bold mb-1">Jméno:</label>
            <input
              type="text"
              placeholder="např. Jan"
              value={profile.firstName}
              onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">Příjmení:</label>
            <input
              type="text"
              placeholder="např. Novák"
              value={profile.lastName}
              onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">Datum narození:</label>
            <input
              type="text"
              placeholder="15. 04. 1988"
              value={profile.birthDate}
              onChange={(e) => setProfile({ ...profile, birthDate: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">E-mail:</label>
            <input
              type="email"
              autoComplete="email"
              placeholder="např. jan.novak@email.cz"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">Telefon:</label>
            <input
              type="text"
              placeholder="+420 777 123 456"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="sm:col-span-2">
              <label className="block text-slate-600 font-bold mb-1">Ulice a č.p.:</label>
              <input
                type="text"
                autoComplete="street-address"
                placeholder="Nádražní 12"
                value={profile.street}
                onChange={(e) => setProfile({ ...profile, street: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-bold mb-1">PSČ:</label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="602 00"
                value={profile.zip}
                onChange={(e) => setProfile({ ...profile, zip: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-slate-600 font-bold mb-1">Město:</label>
              <input
                type="text"
                autoComplete="address-level2"
                placeholder="Brno"
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>
        </div>

        <strong className="text-[11px] uppercase tracking-wider text-slate-400 font-black block pt-2">
          Nezletilé dítě
        </strong>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label className="block text-slate-600 font-bold mb-1">Jméno dítěte:</label>
            <input
              type="text"
              placeholder="Tomáš"
              value={childFirstName}
              onChange={(e) => setChildFirstName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-slate-600 font-bold mb-1">Příjmení:</label>
            <input
              type="text"
              placeholder="Novák"
              value={childLastName}
              onChange={(e) => setChildLastName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white font-semibold"
            />
          </div>
          <div>
            <label className="block text-slate-600 font-bold mb-1">Datum nar.:</label>
            <input
              type="text"
              placeholder="10. 05. 2018"
              value={childBirthDate}
              onChange={(e) => setChildBirthDate(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white font-semibold"
            />
          </div>
          <div className="sm:col-span-3 mt-1 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={childAddressMode === 'SAME_AS_MOTHER'}
                onChange={(e) => setChildAddressMode(e.target.checked ? 'SAME_AS_MOTHER' : 'CUSTOM')}
                className="rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs font-bold text-slate-600">Dítě bydlí na adrese matky</span>
            </label>
            {childAddressMode === 'CUSTOM' && (
              <div>
                <label className="block text-slate-600 font-bold mb-1">Vlastní adresa dítěte:</label>
                <input
                  type="text"
                  placeholder="Ulice, Město, PSČ"
                  value={childAddress}
                  onChange={(e) => setChildAddress(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
                />
              </div>
            )}
          </div>
        </div>

        <strong className="text-[11px] uppercase tracking-wider text-slate-400 font-black block pt-2">
          Odpůrkyně (Matka) & Soud
        </strong>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-slate-600 font-bold mb-1">Jméno matky:</label>
            <input
              type="text"
              placeholder="Jméno matky"
              value={profile.exFirstName}
              onChange={(e) => setProfile({ ...profile, exFirstName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-slate-600 font-bold mb-1">Příjmení matky:</label>
            <input
              type="text"
              placeholder="Příjmení matky"
              value={profile.exLastName}
              onChange={(e) => setProfile({ ...profile, exLastName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-600 font-bold mb-1">Adresa matky (Odpůrkyně):</label>
            <input
              type="text"
              placeholder="Ulice, Město, PSČ"
              value={profile.exStreet}
              onChange={(e) => setProfile({ ...profile, exStreet: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">Okresní soud v:</label>
            <input
              type="text"
              placeholder="např. Okresní soud v Brně"
              value={profile.courtName}
              onChange={(e) => {
                const val = e.target.value;
                setProfile({ ...profile, courtName: val });
                // Nepřetěžujeme API každou klávesou. V reálu by tu byl debounce.
                // Pokud chceme lookup, zavoláme ho např na onBlur, nebo debounced
              }}
              onBlur={(e) => {
                const val = e.target.value;
                if (val && val.length > 3) {
                   apiFetch(`/api/subjekty/lookup?name=${encodeURIComponent(val)}`)
                    .then(res => {
                      if (!res.ok) throw new Error('Not found');
                      return res.json();
                    })
                    .then(cData => {
                      if (cData && cData.address) {
                        setCourtAddress(cData.address);
                        setProfile(prev => ({ ...prev, courtName: cData.name }));
                      }
                    })
                    .catch(() => {});
                }
              }}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white font-bold"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-slate-600 font-bold mb-1">Adresa soudu:</label>
            <input
              type="text"
              placeholder="Adresa soudu"
              value={courtAddress}
              onChange={(e) => setCourtAddress(e.target.value)}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-slate-600 font-bold mb-1">Spisová značka (např. 12 P 45/2024):</label>
            <input
              type="text"
              placeholder="např. 12 P 45/2024"
              value={profile.caseNumber}
              onChange={(e) => setProfile({ ...profile, caseNumber: e.target.value })}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white font-mono"
            />
          </div>
        </div>
      </div>

      {generationError && (
        <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
          {generationError}
        </div>
      )}

      {/* GENERATE DOCUMENT MAIN BUTTON */}
      <button
        onClick={handleGenerateDocument}
        className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer mt-4"
      >
        <Play className="w-4 h-4 fill-current" />
        <span>Generovat dokument</span>
      </button>
    </div>
  </>
);
