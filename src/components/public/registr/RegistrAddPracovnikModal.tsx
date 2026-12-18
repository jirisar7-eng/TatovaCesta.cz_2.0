import React from 'react';
import {
  X,
} from 'lucide-react';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrAddPracovnikModal: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    selectedSubjekt,
    showAddPracovnikModal,
    setShowAddPracovnikModal,
    pracovnikForm,
    setPracovnikForm,
    handleAddPracovnik,
  } = registr;
  return (
    <>
      {/* ADD WORKER MODAL */}
      {showAddPracovnikModal && selectedSubjekt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8">
            <button
              onClick={() => setShowAddPracovnikModal(false)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Kontaktní osoba / Pracovník</span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                Přidat pracovníka k: {selectedSubjekt.name}
              </h2>
            </div>

            <form onSubmit={handleAddPracovnik} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Jméno a titul (např. Bc. Pavelková): *</label>
                <input
                  type="text"
                  required
                  value={pracovnikForm.jmeno}
                  onChange={(e) => setPracovnikForm({ ...pracovnikForm, jmeno: e.target.value })}
                  placeholder="např. Bc. Jana Nováková"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Pozice / Funkce:</label>
                <input
                  type="text"
                  value={pracovnikForm.pozice}
                  onChange={(e) => setPracovnikForm({ ...pracovnikForm, pozice: e.target.value })}
                  placeholder="např. Sociální pracovnice OSPOD, Soudce"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Přímý telefon:</label>
                  <input
                    type="text"
                    value={pracovnikForm.telefon}
                    onChange={(e) => setPracovnikForm({ ...pracovnikForm, telefon: e.target.value })}
                    placeholder="+420 469 605 ..."
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Kancelář / Číslo dveří:</label>
                  <input
                    type="text"
                    value={pracovnikForm.kancelar}
                    onChange={(e) => setPracovnikForm({ ...pracovnikForm, kancelar: e.target.value })}
                    placeholder="Kancelář č. 214"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Email:</label>
                <input
                  type="email"
                  value={pracovnikForm.email}
                  onChange={(e) => setPracovnikForm({ ...pracovnikForm, email: e.target.value })}
                  placeholder="pracovnik@urad.cz"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddPracovnikModal(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold transition-all cursor-pointer"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md transition-all cursor-pointer"
                >
                  Uložit pracovníka
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
