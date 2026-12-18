import React from 'react';
import { Loader2, Check, ExternalLink, ShieldAlert, FileText, Info } from 'lucide-react';
import { formatFieldKey, formatSourceLevel, formatExtractionMethod } from './subjektFormat';
import type { SubjektManagerState } from './useSubjektManager';

export const SubjektSourcesSection: React.FC<{ c: SubjektManagerState }> = ({ c }) => {
  const {
    currentUser, isModerator, detailProfile, detailSources, sourcesTab, setSourcesTab, reviewLoadingId,
    handleApproveProposal, handleOpenRejectModal,
  } = c;
  return (
    <>
                {/* SECTION 2: NAVRŽENÉ ZDROJE A ZMĚNY (MODERACE) */}
                <div className="border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-indigo-600" />
                      <h4 className="text-sm font-extrabold text-slate-900 tracking-tight">
                        NAVRŽENÉ ZDROJE A ZMĚNY
                      </h4>
                    </div>

                    <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs">
                      <button
                        onClick={() => setSourcesTab('PENDING')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                          sourcesTab === 'PENDING' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Čekající návrhy ({detailSources.filter((s) => s.status === 'PENDING_REVIEW').length})
                      </button>
                      <button
                        onClick={() => setSourcesTab('ALL')}
                        className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                          sourcesTab === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Všechny návrhy ({detailSources.length})
                      </button>
                    </div>
                  </div>

                  {/* Sources list */}
                  {(() => {
                    const displayedSources =
                      sourcesTab === 'PENDING'
                        ? detailSources.filter((s) => s.status === 'PENDING_REVIEW')
                        : detailSources;

                    if (displayedSources.length === 0) {
                      return (
                        <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-100">
                          {sourcesTab === 'PENDING'
                            ? 'Žádné návrhy nečekají na moderaci.'
                            : 'Zatím nebyly evidovány žádné návrhy zdrojů pro tento subjekt.'}
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4">
                        {displayedSources.map((source) => {
                          const levelInfo = formatSourceLevel(source.sourceLevel);
                          const fieldLabel = formatFieldKey(source.fieldKey);
                          const isSelfProposed = source.createdById === currentUser?.id;
                          const currentValue = (detailProfile as any)?.[source.fieldKey];

                          return (
                            <div
                              key={source.id}
                              className={`p-4 rounded-2xl border transition-all ${
                                source.status === 'PENDING_REVIEW'
                                  ? 'bg-white border-indigo-200 shadow-xs'
                                  : source.status === 'APPROVED'
                                  ? 'bg-emerald-50/30 border-emerald-200'
                                  : 'bg-rose-50/30 border-rose-200'
                              }`}
                            >
                              {/* Source item header */}
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs font-bold text-slate-900">
                                    Pole: <span className="text-indigo-600">{fieldLabel}</span>
                                  </span>

                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${levelInfo.bg}`}
                                    title={levelInfo.title}
                                  >
                                    Úroveň {levelInfo.code}
                                  </span>

                                  {source.status === 'PENDING_REVIEW' ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                      Čeká na schválení
                                    </span>
                                  ) : source.status === 'APPROVED' ? (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Schváleno
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                      Zamítnuto
                                    </span>
                                  )}
                                </div>

                                <div className="text-[10px] text-slate-500 font-medium">
                                  Návrh vytvořen: {new Date(source.createdAt).toLocaleString('cs-CZ')}
                                </div>
                              </div>

                              {/* Source level explanatory banner */}
                              <div className="mt-2 text-[11px] px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 font-medium flex items-center gap-2">
                                <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                <span>{levelInfo.title}</span>
                              </div>

                              {/* URL link */}
                              <div className="mt-3 text-xs flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-slate-700">Zdrojová URL:</span>
                                <a
                                  href={source.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-indigo-600 hover:underline inline-flex items-center gap-1 break-all font-mono text-[11px]"
                                >
                                  <span>{source.sourceUrl}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              </div>

                              {/* Side-by-side values comparison */}
                              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                                  <div className="text-[10px] font-bold uppercase text-slate-400">
                                    Aktuální ověřená hodnota
                                  </div>
                                  <div className="font-medium text-slate-700 break-all">
                                    {currentValue !== undefined && currentValue !== null && currentValue !== '' ? (
                                      typeof currentValue === 'object' ? (
                                        <pre className="text-[10px] whitespace-pre-wrap">{JSON.stringify(currentValue, null, 2)}</pre>
                                      ) : typeof currentValue === 'boolean' ? (
                                        currentValue ? 'Ano' : 'Ne'
                                      ) : (
                                        String(currentValue)
                                      )
                                    ) : (
                                      <span className="text-slate-400 italic">Zatím nevyplněno</span>
                                    )}
                                  </div>
                                </div>

                                <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-200 space-y-1">
                                  <div className="text-[10px] font-bold uppercase text-indigo-600">
                                    Navrhovaná hodnota
                                  </div>
                                  <div className="font-bold text-slate-900 break-all">
                                    {typeof source.extractedValue === 'object' ? (
                                      <pre className="text-[10px] whitespace-pre-wrap">{JSON.stringify(source.extractedValue, null, 2)}</pre>
                                    ) : typeof source.extractedValue === 'boolean' ? (
                                      source.extractedValue ? 'Ano' : 'Ne'
                                    ) : (
                                      String(source.extractedValue)
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Evidence snippet */}
                              {source.evidenceSnippet && (
                                <div className="mt-3 p-3 bg-amber-50/40 border border-amber-200 rounded-xl space-y-1">
                                  <div className="text-[10px] font-bold uppercase text-amber-800">
                                    Nalezený úryvek v textu zdroje (Evidence snippet)
                                  </div>
                                  <div className="text-[11px] text-slate-700 italic">
                                    "{source.evidenceSnippet}"
                                  </div>
                                </div>
                              )}

                              {/* Extraction and audit metadata */}
                              <div className="mt-3 flex items-center justify-between flex-wrap gap-2 text-[10px] text-slate-500 pt-2 border-t border-slate-100">
                                <div>
                                  Metoda extrakce: <strong>{formatExtractionMethod(source.extractionMethod)}</strong>
                                  {source.confidenceScore && (
                                    <span className="ml-2">
                                      Spolehlivost: <strong>{Math.round(source.confidenceScore * 100)}%</strong>
                                    </span>
                                  )}
                                </div>

                                {source.status !== 'PENDING_REVIEW' && (
                                  <div className="text-slate-600 font-medium">
                                    Posouzeno: {source.reviewedAt ? new Date(source.reviewedAt).toLocaleString('cs-CZ') : 'N/A'}
                                    {source.rejectionReason && (
                                      <span className="ml-1 text-rose-700">({source.rejectionReason})</span>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Action buttons for PENDING_REVIEW */}
                              {source.status === 'PENDING_REVIEW' && isModerator && (
                                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-3">
                                  {isSelfProposed ? (
                                    <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl font-medium flex items-center gap-1.5">
                                      <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                                      <span>Pravidlo čtyř očí: Nemůžete schválit vlastní návrh. Musí jej schválit jiný moderátor/administrátor.</span>
                                    </div>
                                  ) : (
                                    <div className="text-[11px] text-slate-500">
                                      Schválením bude hodnota okamžitě propsána do ověřeného profilu subjektu.
                                    </div>
                                  )}

                                  <div className="flex items-center gap-2 ml-auto">
                                    <button
                                      onClick={() => handleOpenRejectModal(source)}
                                      disabled={reviewLoadingId === source.id}
                                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      Zamítnout návrh...
                                    </button>

                                    <button
                                      onClick={() => handleApproveProposal(source)}
                                      disabled={reviewLoadingId === source.id || isSelfProposed}
                                      className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
                                    >
                                      {reviewLoadingId === source.id ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                      ) : (
                                        <Check className="w-3.5 h-3.5" />
                                      )}
                                      <span>Schválit a promítnout</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
    </>
  );
};
