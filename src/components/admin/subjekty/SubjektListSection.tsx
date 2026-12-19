import React from 'react';
import { Building2, Search, Plus, Edit2, Trash2, CheckCircle2, Star, ShieldCheck, Filter, RefreshCw, AlertCircle, Clock } from 'lucide-react';
import { CZECH_REGIONS } from './subjektFormat';
import type { SubjektManagerState } from './useSubjektManager';

export const SubjektListSection: React.FC<{ c: SubjektManagerState }> = ({ c }) => {
  const {
    subjekty, loading, search, setSearch, selectedType, setSelectedType, selectedRegion, setSelectedRegion,
    statusFilter, setStatusFilter, verifiedFilter, setVerifiedFilter, fetchSubjekty, handleOpenCreate,
    handleOpenEdit, handleDelete, filteredSubjekty, handleOpenDetail,
  } = c;

  // Probable duplicates / broken encoding are only flagged for manual
  // review here; nothing is merged or deleted automatically.
  const normalizeKey = (v?: string | null) =>
    (v || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/�/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const duplicateKeys = new Map<string, number>();
  for (const s of subjekty) {
    const key = `${normalizeKey(s.name)}|${normalizeKey(s.city)}`;
    duplicateKeys.set(key, (duplicateKeys.get(key) || 0) + 1);
    if (s.email) {
      const emailKey = `email:${s.email.trim().toLowerCase()}`;
      duplicateKeys.set(emailKey, (duplicateKeys.get(emailKey) || 0) + 1);
    }
  }
  const isProbableDuplicate = (s: (typeof subjekty)[number]) =>
    (duplicateKeys.get(`${normalizeKey(s.name)}|${normalizeKey(s.city)}`) || 0) > 1 ||
    (!!s.email && (duplicateKeys.get(`email:${s.email.trim().toLowerCase()}`) || 0) > 1);
  const hasBrokenEncoding = (s: (typeof subjekty)[number]) =>
    [s.name, s.city, s.address, s.institution].some((v) => v?.includes('�'));
  const duplicateCount = subjekty.filter(isProbableDuplicate).length;
  const brokenEncodingCount = subjekty.filter(hasBrokenEncoding).length;

  return (
    <>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider">
            <Building2 className="w-4 h-4" />
            <span>Správa Registru Subjektů</span>
          </div>
          <h2 className="text-xl font-extrabold text-slate-900 mt-1">
            Opatrovnické Soudy, OSPOD, Znalci, Advokáti a Poradny
          </h2>
          <p className="text-slate-500 text-xs mt-1">
            Kompletní databáze subjektů opatrovnického systému, správa ověření a monitoring hodnocení.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 bg-slate-900 hover:bg-indigo-600 text-white font-bold px-4 py-2.5 rounded-2xl text-xs transition-all cursor-pointer shadow-xs shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Přidat nový subjekt</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4 gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Vyhledat v registru..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800"
          >
            <option value="ALL">Všechny stavy registrace</option>
            <option value="PENDING_VERIFICATION">Ke schválení (čekající)</option>
            <option value="VERIFIED">Schválené</option>
            <option value="REJECTED">Zamítnuté</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800"
          >
            <option value="ALL">Všechny typy</option>
            <option value="SOUD">Soudy</option>
            <option value="OSPOD">OSPOD</option>
            <option value="ZNALEC">Znalci / Psychologové</option>
            <option value="ADVOKAT">Advokáti</option>
            <option value="PORADNA_CHARITA">Poradny / Mediátoři</option>
            <option value="POLICIE">Policie ČR</option>
            <option value="STATNI_ZASTUPITELSTVI">Státní zastupitelství</option>
            <option value="STATNI_INSTITUCE">Státní instituce pro rodinu</option>
          </select>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold text-slate-800"
          >
            {CZECH_REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          <button
            onClick={fetchSubjekty}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-colors cursor-pointer shrink-0"
            title="Obnovit"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* P1 Ověřené informace filter bar */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <span className="font-bold text-slate-700">Ověřené údaje subjektu:</span>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs">
            <button
              onClick={() => setVerifiedFilter('ALL')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                verifiedFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vše ({subjekty.length})
            </button>
            <button
              onClick={() => setVerifiedFilter('VERIFIED')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                verifiedFilter === 'VERIFIED' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ověřené údaje ({subjekty.filter(s => s.verifiedProfile?.status === 'VERIFIED' && (!s.pendingSourcesCount || s.pendingSourcesCount === 0)).length})
            </button>
            <button
              onClick={() => setVerifiedFilter('PENDING_REVIEW')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                verifiedFilter === 'PENDING_REVIEW' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Čeká na kontrolu ({subjekty.filter(s => (s.pendingSourcesCount && s.pendingSourcesCount > 0) || s.verifiedProfile?.status === 'PENDING_REVIEW').length})
            </button>
            <button
              onClick={() => setVerifiedFilter('STALE')}
              className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                verifiedFilter === 'STALE' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vyžaduje přezkoumání ({subjekty.filter(s => s.verifiedProfile?.status === 'STALE').length})
            </button>
          </div>
        </div>
      </div>

      {(duplicateCount > 0 || brokenEncodingCount > 0) && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            K ruční kontrole: {duplicateCount} záznamů vypadá jako pravděpodobná duplicita
            (stejný název + město nebo e-mail) a {brokenEncodingCount} záznamů obsahuje
            poškozené kódování (�). Nic se nemaže ani neslučuje automaticky. Počítadlo
            „Ověřené údaje“ znamená subjekt s ověřeným profilem údajů, ne pouhé schválení
            registrace – proto může být nižší než počet schválených subjektů.
          </span>
        </div>
      )}

      {/* Subjekty Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-500">Načítám registrační záznamy...</div>
        ) : filteredSubjekty.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">Žádné subjekty neodpovídají zadanému filtru.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Subjekt / Jméno</th>
                  <th className="px-5 py-3.5">Typ</th>
                  <th className="px-5 py-3.5">Město / Kraj</th>
                  <th className="px-5 py-3.5">Hodnocení</th>
                  <th className="px-5 py-3.5">Registrace</th>
                  <th className="px-5 py-3.5">Ověřené údaje & Návrhy</th>
                  <th className="px-5 py-3.5 text-right">Akce</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubjekty.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      <div>
                        {item.titleBefore && <span className="font-normal text-slate-500 mr-1">{item.titleBefore}</span>}
                        {item.name}
                      </div>
                      {item.position && <div className="text-[11px] font-normal text-slate-500">{item.position}</div>}
                      {(isProbableDuplicate(item) || hasBrokenEncoding(item)) && (
                        <div className="flex gap-1 mt-1">
                          {isProbableDuplicate(item) && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              MOŽNÁ DUPLICITA
                            </span>
                          )}
                          {hasBrokenEncoding(item) && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              POŠKOZENÉ KÓDOVÁNÍ
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                        {item.type}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {item.city}, <span className="text-slate-400">{item.region}</span>
                    </td>
                    <td className="px-5 py-3.5 font-bold">
                      <div className="flex items-center gap-1 text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        <span>{item.avgRating > 0 ? item.avgRating.toFixed(1) : '0.0'}</span>
                        <span className="text-[10px] font-normal text-slate-400">({item.reviewCount})</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      {item.isVerified ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Schváleno
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                          Neověřeno
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {item.verifiedProfile?.status === 'STALE' ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-full">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Údaje vyžadují přezkoumání
                          </span>
                          {item.verifiedProfile.nextCheckAt && (
                            <div className="text-[10px] text-amber-700 font-medium">
                              od {new Date(item.verifiedProfile.nextCheckAt).toLocaleDateString('cs-CZ')}
                            </div>
                          )}
                        </div>
                      ) : (item.pendingSourcesCount && item.pendingSourcesCount > 0) || item.verifiedProfile?.status === 'PENDING_REVIEW' ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-300 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3 text-indigo-600" />
                            Návrh ke schválení
                            {item.pendingSourcesCount ? (
                              <span className="ml-1 px-1.5 py-0.2 bg-indigo-200 text-indigo-900 rounded-full font-extrabold text-[9px]">
                                {item.pendingSourcesCount}
                              </span>
                            ) : null}
                          </span>
                        </div>
                      ) : item.verifiedProfile?.status === 'VERIFIED' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Ověřené údaje
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-full">
                          Bez ověřeného profilu
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1">
                      <button
                        onClick={() => handleOpenDetail(item)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer relative ${
                          item.pendingSourcesCount && item.pendingSourcesCount > 0
                            ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100 ring-1 ring-indigo-300'
                            : 'text-slate-600 hover:text-indigo-600 hover:bg-indigo-50'
                        }`}
                        title="Ověřené informace a moderace návrhů"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        {item.pendingSourcesCount && item.pendingSourcesCount > 0 ? (
                          <span className="absolute -top-1 -right-1 flex h-3 w-3">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-600 text-[8px] font-bold text-white items-center justify-center">
                              {item.pendingSourcesCount}
                            </span>
                          </span>
                        ) : null}
                      </button>
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                        title="Upravit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Smazat"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};
