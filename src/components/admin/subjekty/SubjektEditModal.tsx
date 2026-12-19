import React from 'react';
import { Search, CheckCircle2, ShieldCheck, MapPin, X, Loader2, Check, AlertCircle } from 'lucide-react';
import type { EntityType } from '../../../types';
import { CZECH_REGIONS } from './subjektFormat';
import type { SubjektManagerState } from './useSubjektManager';

export const SubjektEditModal: React.FC<{ c: SubjektManagerState }> = ({ c }) => {
  const {
    showModal, setShowModal, editingSubjekt, form, setForm, saving, aresIco, setAresIco, aresLoading,
    aresResult, aresError, aresApplied, geocodeLoading, geocodeError, handleVerifyAres, handleApplyAresData,
    handleGeocode, handleSave,
  } = c;
  return (
    <>
      {/* CREATE / EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setShowModal(false)}
              className="absolute right-5 top-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-full hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-extrabold text-slate-900">
              {editingSubjekt ? 'Upravit subjekt' : 'Přidat nový subjekt'}
            </h3>

            {/* ARES IČO Verification Section */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  <span>Ověření v ARES (v3 REST API)</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Oficiální registr MF ČR
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={aresIco}
                  onChange={(e) => setAresIco(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="Zadejte IČO (např. 00023841)..."
                  className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-mono"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleVerifyAres();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleVerifyAres}
                  disabled={aresLoading || !aresIco.trim()}
                  className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition-colors cursor-pointer disabled:cursor-not-allowed shadow-xs shrink-0"
                >
                  {aresLoading ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Ověřuji...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-3.5 h-3.5" />
                      <span>Ověřit v ARES</span>
                    </>
                  )}
                </button>
              </div>

              {/* ARES Error Display */}
              {aresError && (
                <div className="flex items-start gap-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-800">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-bold">Ověření selhalo: </span>
                    <span>{aresError}</span>
                  </div>
                </div>
              )}

              {/* ARES Result Card with Explicit Apply Action */}
              {aresResult && (
                <div className="bg-white border border-emerald-200 rounded-xl p-3 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Subjekt ověřen v registru ARES</span>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      aresResult.isEntityActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}>
                      {aresResult.isEntityActive ? 'Aktivní subjekt' : 'Zaniklý subjekt'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700">
                    <div>
                      <span className="text-slate-400 block text-[10px]">Obchodní jméno / Název</span>
                      <span className="font-bold text-slate-900">{aresResult.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px]">IČO & Právní forma</span>
                      <span className="font-mono font-bold text-slate-800">{aresResult.ico}</span>
                      {aresResult.legalForm && <span className="text-slate-500 text-[10px] ml-1">({aresResult.legalForm})</span>}
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400 block text-[10px]">Sídlo / Adresa</span>
                      <span className="text-slate-800">{aresResult.address}</span>
                      <span className="text-slate-500 text-[10px] ml-1">({aresResult.region})</span>
                    </div>
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-slate-100">
                    <span className="text-[10px] text-slate-400">
                      Ověřeno: {new Date(aresResult.verifiedAt).toLocaleTimeString()}
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyAresData}
                      className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Použít údaje z ARES do formuláře</span>
                    </button>
                  </div>

                  {aresApplied && (
                    <div className="text-[11px] text-emerald-800 font-medium bg-emerald-50/80 p-2 rounded-lg border border-emerald-200/80 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Údaje byly přeneseny do formuláře. Můžete je zkontrolovat a uložit.</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-800 block mb-1">Typ subjektu:</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value as EntityType })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="SOUD">Soud</option>
                  <option value="OSPOD">OSPOD</option>
                  <option value="ZNALEC">Znalec / Psycholog</option>
                  <option value="ADVOKAT">Advokát</option>
                  <option value="PORADNA_CHARITA">Poradna / Mediace</option>
                  <option value="POLICIE">Policie ČR</option>
                  <option value="STATNI_ZASTUPITELSTVI">Státní zastupitelství</option>
                  <option value="STATNI_INSTITUCE">Státní instituce pro rodinu</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Titul:</label>
                  <input
                    type="text"
                    value={form.titleBefore}
                    onChange={(e) => setForm({ ...form, titleBefore: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="col-span-2">
                  <label className="font-bold text-slate-800 block mb-1">Název / Jméno:*</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Pozice / Funkce:</label>
                <input
                  type="text"
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />

              </div>

              <div className="bg-slate-100 p-3 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 flex items-center gap-2"><MapPin className="w-4 h-4 text-indigo-600"/> GPS Souřadnice</label>
                  <button type="button" onClick={handleGeocode} disabled={geocodeLoading} className="text-xs bg-indigo-600 text-white px-2 py-1 rounded-md hover:bg-indigo-700 disabled:opacity-50">
                    {geocodeLoading ? 'Hledám...' : 'Získat z adresy'}
                  </button>
                </div>
                {geocodeError && <div className="text-xs text-rose-600 font-semibold">{geocodeError}</div>}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Zeměpisná šířka (Lat):</label>
                    <input
                      type="number" step="any" min="-90" max="90"
                      value={form.lat}
                      onChange={(e) => setForm({ ...form, lat: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                      placeholder="např. 50.088"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">Zeměpisná délka (Lng):</label>
                    <input
                      type="number" step="any" min="-180" max="180"
                      value={form.lng}
                      onChange={(e) => setForm({ ...form, lng: e.target.value })}
                      className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs"
                      placeholder="např. 14.42"
                    />
                  </div>
                </div>
                <div className="text-[10px] text-slate-500">
                  Pokud souřadnice smažete nebo necháte prázdné, subjekt se na mapě nezobrazí.
                </div>

              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Pracoviště / Kancelář:</label>
                <input
                  type="text"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Město:*</label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Kraj:*</label>
                  <select
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    {CZECH_REGIONS.filter((r) => r !== 'Všechny kraje').map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Adresa:</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Telefon:</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">E-mail:</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Web:</label>
                <input
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800 pt-2">
                <input
                  type="checkbox"
                  checked={form.isVerified}
                  onChange={(e) => setForm({ ...form, isVerified: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>Ověřený subjekt</span>
              </label>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl shadow-xs"
                >
                  {saving ? 'Ukládám...' : 'Uložit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
