import React from 'react';
import {
  Database,
  ChevronRight,
  FileText,
  Layers,
  RotateCcw,
} from 'lucide-react';
import type { EsbirkaAdminPanelState } from './useEsbirkaAdminPanel';

export const EsbirkaLawsSection: React.FC<{ esbirka: EsbirkaAdminPanelState }> = ({ esbirka }) => {
  const {
    laws,
    selectedLaw,
    selectedLawCode,
    setSelectedLawCode,
    loadingLaws,
    loadingLawDetails,
    activeSubTab,
  } = esbirka;
  return (
    <>
      {/* 2. LAWS AND TEXT VERSIONS */}
      {((activeSubTab === 'laws') || selectedLawCode) && (
        <div className="space-y-6">

          {selectedLawCode && selectedLaw ? (
            /* Detailed View of selected Law Act */
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-6">

              {/* Back Button and Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <button
                  onClick={() => setSelectedLawCode(null)}
                  className="px-3.5 py-1.5 bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl hover:bg-slate-100 transition-all flex items-center gap-1.5 cursor-pointer w-fit"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Zpět na seznam zákonů
                </button>
                <div className="text-[11px] font-mono text-slate-400">
                  ID: <span className="bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100">{selectedLaw.id}</span>
                </div>
              </div>

              {/* Law Header Info */}
              <div className="space-y-2">
                <div className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-100 text-[10px] font-extrabold uppercase">
                  {selectedLaw.category} / {selectedLaw.status}
                </div>
                <h3 className="text-lg font-extrabold text-slate-900 leading-snug">
                  {selectedLaw.title}
                </h3>
                <p className="text-xs text-slate-500">
                  Zdroj: <strong className="text-slate-700">{selectedLaw.source} ({selectedLaw.collection})</strong> | Kód e-Sbírky: <strong className="text-slate-700 font-mono">{selectedLaw.actCode}</strong>
                </p>
              </div>

              {/* Grid metadata */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-[11px] text-slate-600">
                <div>
                  <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider mb-0.5">Účinnost od</span>
                  <span className="font-bold text-slate-800">{selectedLaw.effectiveFrom ? new Date(selectedLaw.effectiveFrom).toLocaleDateString('cs-CZ') : 'Neznámé'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider mb-0.5">Poslední novelizace</span>
                  <span className="font-bold text-slate-800">{selectedLaw.lastAmendedDate ? new Date(selectedLaw.lastAmendedDate).toLocaleDateString('cs-CZ') : 'Neproběhla'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider mb-0.5">Poslední synchronizace</span>
                  <span className="font-bold text-slate-800">{selectedLaw.lastSyncedAt ? new Date(selectedLaw.lastSyncedAt).toLocaleString('cs-CZ') : 'Nikdy'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-bold block uppercase text-[9px] tracking-wider mb-0.5">SHA-256 Hash obsahu</span>
                  <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/60 block truncate text-[9px] text-slate-700" title={selectedLaw.contentHash}>
                    {selectedLaw.contentHash}
                  </span>
                </div>
              </div>

              {/* Subtabs for details (Versions vs Paragrafy) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                {/* 1. History of synchronized versions */}
                <div className="md:col-span-1 bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60 space-y-4">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                    <Layers className="w-4 h-4 text-blue-500" /> Historie znění a novel
                  </h4>

                  {loadingLawDetails ? (
                    <div className="space-y-2 animate-pulse">
                      <div className="h-10 bg-slate-100 rounded-lg"></div>
                      <div className="h-10 bg-slate-100 rounded-lg"></div>
                    </div>
                  ) : selectedLaw.versions && selectedLaw.versions.length > 0 ? (
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      {selectedLaw.versions.map((ver, idx) => (
                        <div key={ver.id || idx} className="bg-white p-3 rounded-xl border border-slate-200 text-xs shadow-2xs space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-800 rounded font-mono font-bold text-[9px]">
                              {ver.versionNumber}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(ver.effectiveFrom).toLocaleDateString('cs-CZ')}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-700 leading-relaxed font-medium bg-slate-50 p-2 rounded border border-slate-100">
                            {ver.changeSummary || 'Počáteční verze stažená z MV ČR.'}
                          </p>
                          <div className="text-[9px] text-slate-400 font-mono truncate">
                            SHA: {ver.contentHash.slice(0, 16)}...
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-xs text-slate-400 font-medium">Žádné zaznamenané verze znění.</div>
                  )}
                </div>

                {/* 2. List of sections (paragrafy) */}
                <div className="md:col-span-2 space-y-4">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="flex items-center gap-1.5"><FileText className="w-4 h-4 text-emerald-500" /> Synkronizované klíčové paragrafy</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded font-bold font-mono">
                      {selectedLaw.sections ? selectedLaw.sections.length : 0} paragrafů
                    </span>
                  </h4>

                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                    {selectedLaw.sections && selectedLaw.sections.length > 0 ? (
                      selectedLaw.sections.map((sec, idx) => (
                        <div key={sec.id || idx} className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 text-xs shadow-2xs">
                          <div className="flex justify-between items-start gap-4">
                            <h5 className="font-bold text-slate-800 text-sm">
                              § {sec.sectionNumber} {sec.title ? `- ${sec.title}` : ''}
                            </h5>
                            {sec.isKeySection && (
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-100 font-black text-[9px] uppercase shrink-0">
                                Klíčový pro otce
                              </span>
                            )}
                          </div>
                          <p className="text-slate-600 leading-relaxed font-mono text-[11px] bg-slate-50 p-3 rounded-lg border border-slate-100/60 max-h-[120px] overflow-y-auto whitespace-pre-wrap">
                            {sec.content}
                          </p>
                          {sec.practicalNote && (
                            <div className="bg-blue-50/50 p-2.5 rounded-lg border border-blue-100 text-[11px] text-blue-900 leading-relaxed">
                              <strong className="text-blue-950 uppercase text-[9px] block tracking-wider mb-0.5">Praktický komentář k opatrovnictví:</strong>
                              {sec.practicalNote}
                            </div>
                          )}
                          {sec.courtRelevance && (
                            <div className="bg-indigo-50/50 p-2.5 rounded-lg border border-indigo-100 text-[11px] text-indigo-900 leading-relaxed">
                              <strong className="text-indigo-950 uppercase text-[9px] block tracking-wider mb-0.5">Soudní argumentace:</strong>
                              {sec.courtRelevance}
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-12 text-xs text-slate-400 font-semibold bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        Nebyly nalezeny žádné synchronizované paragrafy pro tento předpis.
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>
          ) : (
            /* List of Law Acts */
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Database className="w-4 h-4 text-emerald-500" /> Lokální úložiště legislativy (PostgreSQL)
              </h3>

              {loadingLaws ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-12 bg-slate-100 rounded-lg"></div>
                  <div className="h-12 bg-slate-100 rounded-lg"></div>
                  <div className="h-12 bg-slate-100 rounded-lg"></div>
                </div>
              ) : laws.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-150 text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                        <th className="py-3 px-4">Kód e-Sbírky</th>
                        <th className="py-3 px-4">Název předpisu</th>
                        <th className="py-3 px-4">Platnost / Účinnost</th>
                        <th className="py-3 px-4">Naposledy synchronizováno</th>
                        <th className="py-3 px-4 text-right">Akce</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {laws.map((law) => (
                        <tr key={law.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">{law.actCode}</td>
                          <td className="py-3.5 px-4 font-medium leading-relaxed max-w-[280px]">
                            <div className="font-bold text-slate-900 truncate" title={law.title}>{law.title}</div>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">{law.category}</span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-bold block">{law.status}</span>
                            <span className="text-[10px] text-slate-400">{law.effectiveFrom ? `Od ${new Date(law.effectiveFrom).toLocaleDateString('cs-CZ')}` : 'Bez termínu'}</span>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-semibold block">{law.lastSyncedAt ? new Date(law.lastSyncedAt).toLocaleString('cs-CZ') : 'Nikdy'}</span>
                            <span className="text-[10px] text-slate-400 font-mono text-[9px] block">SHA: {law.contentHash.slice(0, 10)}</span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              onClick={() => setSelectedLawCode(law.actCode)}
                              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] rounded-lg transition-all flex items-center gap-1.5 ml-auto cursor-pointer"
                            >
                              Zobrazit detaily a znění <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-slate-400 font-semibold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  V lokální databázi nejsou uloženy žádné právní předpisy. Proveďte synchronizaci.
                </div>
              )}
            </div>
          )}

        </div>
      )}
    </>
  );
};
