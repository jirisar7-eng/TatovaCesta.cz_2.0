import React from 'react';
import {
  Mail,
  Phone,
  Globe,
  ShieldCheck,
  Clock,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import type { RegistrState } from './useRegistrSubjektu';

export const RegistrDetailVerified: React.FC<{ registr: RegistrState }> = ({ registr }) => {
  const {
    selectedSubjekt,
    copiedDataBox,
    setCopiedDataBox,
    safeBookingUrl,
    formattedSubmissionMethods,
    renderedOpeningHours,
  } = registr;
  return (
    <>
            {/* Verified Profile Section (GAP-01 / MASTER-IMPLEMENT-07B) */}
            {selectedSubjekt.verifiedProfile &&
              (selectedSubjekt.verifiedProfile.status === 'VERIFIED' || selectedSubjekt.verifiedProfile.status === 'STALE') && (
                <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                  {/* Header of verified info */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                      <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">
                        Ověřené úřední informace
                      </h3>
                      {selectedSubjekt.verifiedProfile.status === 'STALE' ? (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          K přezkoumání
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                          Aktivně ověřeno
                        </span>
                      )}
                    </div>

                    {(selectedSubjekt.verifiedProfile.verifiedAt || selectedSubjekt.verifiedProfile.lastCheckedAt) && (
                      <span className="text-[11px] text-slate-500 font-medium">
                        Naposledy ověřeno:{' '}
                        <strong className="text-slate-700 font-bold">
                          {new Date(
                            selectedSubjekt.verifiedProfile.verifiedAt || selectedSubjekt.verifiedProfile.lastCheckedAt
                          ).toLocaleDateString('cs-CZ')}
                        </strong>
                      </span>
                    )}
                  </div>

                  {/* Official contacts if differing or explicitly confirmed */}
                  {(selectedSubjekt.verifiedProfile.officialWebsite ||
                    selectedSubjekt.verifiedProfile.officialPhone ||
                    selectedSubjekt.verifiedProfile.officialEmail) && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                        Oficiální ověřené kontakty
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        {selectedSubjekt.verifiedProfile.officialPhone && (
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <a href={`tel:${selectedSubjekt.verifiedProfile.officialPhone}`} className="hover:text-indigo-600 font-medium truncate">
                              {selectedSubjekt.verifiedProfile.officialPhone}
                            </a>
                          </div>
                        )}
                        {selectedSubjekt.verifiedProfile.officialEmail && (
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <a href={`mailto:${selectedSubjekt.verifiedProfile.officialEmail}`} className="hover:text-indigo-600 font-medium truncate">
                              {selectedSubjekt.verifiedProfile.officialEmail}
                            </a>
                          </div>
                        )}
                        {selectedSubjekt.verifiedProfile.officialWebsite && (
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <a
                              href={selectedSubjekt.verifiedProfile.officialWebsite}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-indigo-600 font-medium truncate underline"
                            >
                              {selectedSubjekt.verifiedProfile.officialWebsite}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Key administrative facts grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Datová schránka */}
                    {selectedSubjekt.verifiedProfile.dataBoxId && (
                      <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                        <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                          ID datové schránky
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <code className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-xs">
                            {selectedSubjekt.verifiedProfile.dataBoxId}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              if (selectedSubjekt.verifiedProfile?.dataBoxId) {
                                navigator.clipboard.writeText(selectedSubjekt.verifiedProfile.dataBoxId);
                                setCopiedDataBox(true);
                                setTimeout(() => setCopiedDataBox(false), 2000);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
                            title="Zkopírovat ID schránky"
                          >
                            {copiedDataBox ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="text-emerald-700 font-bold">Zkopírováno</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Kopírovat</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Nutnost objednání & Rezervace */}
                    <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                        Objednání předem
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`font-bold text-xs ${
                            selectedSubjekt.verifiedProfile.appointmentRequired ? 'text-amber-800' : 'text-slate-800'
                          }`}
                        >
                          {selectedSubjekt.verifiedProfile.appointmentRequired ? 'Vyžadováno předem' : 'Není vyžadováno'}
                        </span>
                        {safeBookingUrl && (
                          <a
                            href={safeBookingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 underline transition-colors"
                          >
                            <span>Online rezervace</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Bezbariérovost */}
                    {selectedSubjekt.verifiedProfile.accessibility && (
                      <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1 sm:col-span-2">
                        <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                          Bezbariérový přístup
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {selectedSubjekt.verifiedProfile.accessibility}
                        </p>
                      </div>
                    )}

                    {/* Způsoby podání */}
                    {formattedSubmissionMethods.length > 0 && (
                      <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5 sm:col-span-2">
                        <div className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                          Akceptované způsoby podání
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {formattedSubmissionMethods.map((method, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                            >
                              {method}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Úřední / otevírací hodiny */}
                  {renderedOpeningHours && (
                    <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200/80 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-700 tracking-wider">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Úřední / otevírací hodiny</span>
                      </div>
                      {renderedOpeningHours}
                    </div>
                  )}
                </div>
              )}
    </>
  );
};
