import React from 'react';
import {
  X,
} from 'lucide-react';
import { EntityType } from '../../../types';
import { CZECH_REGIONS } from './useRegistrSubjektu';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrAddSubjektModal: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    showAddSubjektModal,
    setShowAddSubjektModal,
    newSubjektForm,
    setNewSubjektForm,
    formSubmitting,
    geocodeWarning,
    setGeocodeWarning,
    duplicateWarning,
    setDuplicateWarning,
    handleCreateSubjekt,
  } = registr;
  return (
    <>
      {/* ADD NEW SUBJEKT MODAL */}
      {showAddSubjektModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowAddSubjektModal(false)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Registr Opatrovnictví</span>
              <h2 className="text-xl font-extrabold text-slate-900 mt-1">
                Přidat subjekt / Doporučit odborníka
              </h2>
            </div>

            <form onSubmit={handleCreateSubjekt} className="space-y-4 text-xs">

              {geocodeWarning && (
                <div className="bg-amber-50 text-amber-800 p-3 rounded-xl border border-amber-200 text-xs flex flex-col gap-2">
                  <span>{geocodeWarning}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setGeocodeWarning(null)} className="px-3 py-1 bg-white rounded border border-amber-300 font-bold hover:bg-amber-100">Pokračovat a odeslat</button>
                  </div>
                </div>
              )}
              {duplicateWarning && (
                <div className="bg-red-50 text-red-800 p-3 rounded-xl border border-red-200 text-xs flex flex-col gap-2">
                  <span>⚠️ Podobný subjekt (<strong>{duplicateWarning.name}</strong>) již v registru existuje.</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { setDuplicateWarning(null); setShowAddSubjektModal(false); window.open('/mapa-subjektu?id=' + duplicateWarning.id, '_blank'); }} className="px-3 py-1 bg-white rounded border border-red-300 font-bold hover:bg-red-100">Zkontrolovat existující</button>
                    <button type="button" onClick={() => setDuplicateWarning(null)} className="px-3 py-1 bg-white rounded border border-red-300 font-bold hover:bg-red-100">Přesto odeslat návrh</button>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Typ subjektu:</label>
                <select
                  value={newSubjektForm.type}
                  onChange={(e) => setNewSubjektForm({ ...newSubjektForm, type: e.target.value as EntityType })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-medium"
                >
                  <option value="SOUD">Opatrovnický soud</option>
                  <option value="OSPOD">Orgán OSPOD</option>
                  <option value="ZNALEC">Soudní znalec / Psycholog</option>
                  <option value="ADVOKAT">Advokát pro rodinné právo</option>
                  <option value="PORADNA_CHARITA">Poradna / Mediátor</option>
                  <option value="POLICIE">Policie ČR</option>
                  <option value="STATNI_ZASTUPITELSTVI">Státní zastupitelství</option>
                  <option value="STATNI_INSTITUCE">Státní instituce pro rodinu</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Titul (před):</label>
                  <input
                    type="text"
                    placeholder="PhDr., JUDr."
                    value={newSubjektForm.titleBefore}
                    onChange={(e) => setNewSubjektForm({ ...newSubjektForm, titleBefore: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                  />
                </div>
                <div className="col-span-2 space-y-1">
                  <label className="font-bold text-slate-800 block">Jméno a příjmení / Název:</label>
                  <input
                    type="text"
                    required
                    placeholder="Např. Okresní soud v Přelouči nebo MUDr. Jan Novák"
                    value={newSubjektForm.name}
                    onChange={(e) => setNewSubjektForm({ ...newSubjektForm, name: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Funkce / Pozice:</label>
                <input
                  type="text"
                  placeholder="Soudce opatrovnického oddělení, Dětský psycholog..."
                  value={newSubjektForm.position}
                  onChange={(e) => setNewSubjektForm({ ...newSubjektForm, position: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Pracoviště / Kancelář:</label>
                <input
                  type="text"
                  placeholder="Název úřadu / advokátní kanceláře"
                  value={newSubjektForm.institution}
                  onChange={(e) => setNewSubjektForm({ ...newSubjektForm, institution: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Město:</label>
                  <input
                    type="text"
                    required
                    placeholder="Pardubice"
                    value={newSubjektForm.city}
                    onChange={(e) => setNewSubjektForm({ ...newSubjektForm, city: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Kraj:</label>
                  <select
                    value={newSubjektForm.region}
                    onChange={(e) => setNewSubjektForm({ ...newSubjektForm, region: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl font-medium"
                  >
                    {CZECH_REGIONS.filter((r) => r !== 'Všechny kraje').map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Adresa:</label>
                <input
                  type="text"
                  placeholder="Ulica, Číslo popisné, PSČ"
                  value={newSubjektForm.address}
                  onChange={(e) => setNewSubjektForm({ ...newSubjektForm, address: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">Telefon:</label>
                  <input
                    type="text"
                    placeholder="+420 123 456 789"
                    value={newSubjektForm.phone}
                    onChange={(e) => setNewSubjektForm({ ...newSubjektForm, phone: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 block">E-mail:</label>
                  <input
                    type="email"
                    placeholder="kontakt@subjekt.cz"
                    value={newSubjektForm.email}
                    onChange={(e) => setNewSubjektForm({ ...newSubjektForm, email: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-800 block">Webové stránky:</label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={newSubjektForm.website}
                  onChange={(e) => setNewSubjektForm({ ...newSubjektForm, website: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-2xl"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSubjektModal(false)}
                  className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {formSubmitting ? 'Ukládám...' : 'Zaevidovat subjekt'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
