import React from 'react';
import { Edit2, ShieldCheck, X, Loader2, AlertCircle, ExternalLink, CheckCircle } from 'lucide-react';
import { SubjektSourcesSection } from './SubjektSourcesSection';
import type { SubjektManagerState } from './useSubjektManager';

export const SubjektDetailModal: React.FC<{ c: SubjektManagerState }> = ({ c }) => {
  const {
    isAdmin, detailSubjekt, setDetailSubjekt, detailProfile, detailLoading, detailError,
    actionSuccessMessage, actionErrorMessage, handleOpenDirectEdit,
  } = c;
  return (
    <>
      {/* ========================================================================= */}
      {/* P1 DETAIL A MODERACE OVĚŘENÝCH INFORMACÍ SUBJEKTU                        */}
      {/* ========================================================================= */}
      {detailSubjekt && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 space-y-6 shadow-2xl relative my-8 max-h-[90vh] overflow-y-auto border border-slate-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {detailSubjekt.type}
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    {detailSubjekt.city}, {detailSubjekt.region}
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 mt-1 flex items-center gap-2">
                  <span>{detailSubjekt.name}</span>
                </h3>
                {detailSubjekt.position && (
                  <p className="text-xs text-slate-600">{detailSubjekt.position}</p>
                )}
              </div>
              <button
                onClick={() => setDetailSubjekt(null)}
                className="text-slate-400 hover:text-slate-700 p-2 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
                title="Zavřít"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            {actionSuccessMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-800 font-medium">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{actionSuccessMessage}</span>
              </div>
            )}
            {actionErrorMessage && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2 text-xs text-rose-800 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{actionErrorMessage}</span>
              </div>
            )}
            {detailError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-2 text-xs text-rose-800 font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{detailError}</span>
              </div>
            )}

            {detailLoading ? (
              <div className="py-16 text-center text-xs text-slate-500 flex flex-col items-center justify-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                <span>Načítám ověřený profil a návrhy zdrojů...</span>
              </div>
            ) : (
              <div className="space-y-6">
                {/* SECTION 1: OVĚŘENÉ INFORMACE SUBJEKTU */}
                <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/60 pb-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-indigo-600" />
                      <h4 className="text-sm font-extrabold text-slate-900 tracking-tight">
                        OVĚŘENÉ INFORMACE SUBJEKTU
                      </h4>
                      {detailProfile?.status === 'STALE' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          Vyžaduje přezkoumání
                        </span>
                      ) : detailProfile?.status === 'PENDING_REVIEW' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                          Čeká na kontrolu návrhů
                        </span>
                      ) : detailProfile?.status === 'VERIFIED' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          Ověřený stav
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-200 text-slate-700">
                          Zatím neověřeno
                        </span>
                      )}
                    </div>

                    {isAdmin && (
                      <button
                        onClick={handleOpenDirectEdit}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs self-start sm:self-auto"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Přímá úprava (Admin)</span>
                      </button>
                    )}
                  </div>

                  {/* Key metadata grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Úřední web</div>
                      {detailProfile?.officialWebsite ? (
                        <a
                          href={detailProfile.officialWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1 break-all"
                        >
                          <span>{detailProfile.officialWebsite}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">Neuvedeno</span>
                      )}
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Oficiální telefon</div>
                      {detailProfile?.officialPhone ? (
                        <a href={`tel:${detailProfile.officialPhone}`} className="font-bold text-slate-800 hover:text-indigo-600">
                          {detailProfile.officialPhone}
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">Neuvedeno</span>
                      )}
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Oficiální e-mail</div>
                      {detailProfile?.officialEmail ? (
                        <a href={`mailto:${detailProfile.officialEmail}`} className="font-bold text-slate-800 hover:text-indigo-600 break-all">
                          {detailProfile.officialEmail}
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">Neuvedeno</span>
                      )}
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">ID Datové schránky</div>
                      {detailProfile?.dataBoxId ? (
                        <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                          {detailProfile.dataBoxId}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Neuvedeno</span>
                      )}
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Nutnost objednání</div>
                      <span className="font-bold text-slate-800">
                        {detailProfile?.appointmentRequired ? 'Ano, vyžadováno předem' : 'Ne, není vyžadováno'}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Rezervační odkaz</div>
                      {detailProfile?.bookingUrl ? (
                        <a
                          href={detailProfile.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-indigo-600 hover:underline inline-flex items-center gap-1 break-all"
                        >
                          <span>{detailProfile.bookingUrl}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-slate-400 italic">Neuvedeno</span>
                      )}
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1 md:col-span-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Bezbariérovost</div>
                      <span className="text-slate-700">
                        {detailProfile?.accessibility || <span className="text-slate-400 italic">Neuvedeno</span>}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Platnost revize</div>
                      <div className="text-slate-700">
                        {detailProfile?.nextCheckAt ? (
                          <span>Další kontrola: <strong className="text-slate-900">{new Date(detailProfile.nextCheckAt).toLocaleDateString('cs-CZ')}</strong></span>
                        ) : (
                          <span className="text-slate-400 italic">Nastaveno na {detailProfile?.staleAfterDays || 180} dní</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Submission methods */}
                  {Array.isArray(detailProfile?.submissionMethods) && detailProfile.submissionMethods.length > 0 && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Podporované způsoby podání</div>
                      <div className="flex flex-wrap gap-1.5">
                        {detailProfile.submissionMethods.map((m: string) => (
                          <span key={m} className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {m === 'DATA_BOX' ? 'Datová schránka' : m === 'POST' ? 'Pošta' : m === 'IN_PERSON' ? 'Osobně na podatelně' : m === 'EMAIL_SIGNED' ? 'E-mail s uznávaným el. podpisem' : m}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Opening hours snippet if available */}
                  {detailProfile?.openingHours && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Úřední hodiny</div>
                      <pre className="text-[11px] text-slate-700 whitespace-pre-wrap font-sans bg-slate-50 p-2 rounded-lg border border-slate-100">
                        {typeof detailProfile.openingHours === 'string'
                          ? detailProfile.openingHours
                          : JSON.stringify(detailProfile.openingHours, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>

                <SubjektSourcesSection c={c} />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
