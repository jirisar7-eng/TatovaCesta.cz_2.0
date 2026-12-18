import React from 'react';
import { UserCheck, Clock } from 'lucide-react';
import type { VolunteerAgreementState } from './useVolunteerAgreement';

export const VolunteerInfoCard: React.FC<{ agreement: VolunteerAgreementState }> = ({ agreement }) => {
  const { contractId, volunteerName, setVolunteerName, birthDate, setBirthDate, address, setAddress, email, setEmail, userId, setUserId } = agreement;

  return (
    <>
        {/* Interactive Configuration Card for Volunteer Personal Info (Hidden during print) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xs space-y-4 print:hidden">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-blue-900 text-white flex items-center justify-center font-bold">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Údaje Dobrovolníka pro e-Smlouvu</h2>
                <p className="text-xs text-slate-500">
                  Vyplňte nebo upravte své identifikátory. Informace se v reálném čase vloží do všech 5 částí dohody.
                </p>
              </div>
            </div>
            <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-mono bg-slate-100 px-3 py-1 rounded-xl text-slate-600">
              <Clock className="w-3.5 h-3.5 text-blue-600" />
              ID: {contractId}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Jméno a příjmení dobrovolníka</label>
              <input
                type="text"
                value={volunteerName}
                onChange={(e) => setVolunteerName(e.target.value)}
                placeholder="Jan Novák"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Datum narození</label>
              <input
                type="text"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                placeholder="15. 05. 1988"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Bydliště / Adresa</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Vodičkova 12, Praha 1"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jan.novak@email.cz"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Uživatelské ID v systému</label>
              <input
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-100 text-slate-600 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Generovaný kód dohody</label>
              <input
                type="text"
                readOnly
                value={contractId}
                className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-900 font-mono font-bold"
              />
            </div>
          </div>
        </div>
    </>
  );
};
