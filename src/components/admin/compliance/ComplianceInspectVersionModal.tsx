import React from 'react';
import { CheckCircle2, X, AlertCircle, AlertTriangle } from 'lucide-react';
import { LegalDocumentLayout } from '../../legal/LegalDocumentLayout';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceInspectVersionModal: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { inspectVersion, setInspectVersion, preflightLoading, preflightResult, setPreflightResult, showPublishConfirm, setShowPublishConfirm, handlePreflight, executePublish } = c;
  return (
    <>
      {/* MODAL: Náhled Historické Verze / DRAFT */}
      {inspectVersion && (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 space-y-4 shadow-xl border border-slate-200 max-h-[90vh] flex flex-col">
            
            {showPublishConfirm ? (
               <div className="bg-rose-50 border-2 border-rose-300 rounded-xl p-6 space-y-4">
                 <h3 className="text-lg font-bold text-rose-900 flex items-center gap-2">
                   <AlertTriangle className="w-5 h-5" /> Potvrzení Publikace Dokumentu
                 </h3>
                 <p className="text-sm text-rose-800">
                   Opravdu chcete publikovat tuto verzi dokumentu (<strong>{inspectVersion.documentId} v{inspectVersion.version}</strong>)?
                   <br/><br/>
                   <strong>Upozornění:</strong>
                   <ul className="list-disc pl-5 mt-2">
                     <li>Předchozí publikovaná verze (pokud existuje) bude archivována.</li>
                     <li>Tato změna je okamžitě účinná pro všechny návštěvníky a uživatele.</li>
                     <li>Historické záznamy budou neměnné.</li>
                   </ul>
                 </p>
                 <div className="flex justify-end gap-3 pt-2">
                   <button onClick={() => setShowPublishConfirm(false)} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-xl text-sm font-semibold">Zrušit</button>
                   <button onClick={executePublish} disabled={preflightLoading} className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold flex items-center gap-2">
                     {preflightLoading ? <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                     Potvrdit Publikaci
                   </button>
                 </div>
               </div>
            ) : null}
            {inspectVersion.status === 'DRAFT' && (
              <div className="w-full bg-amber-500 text-amber-950 px-4 py-3 font-bold text-sm flex items-center justify-center gap-2 shadow-sm rounded-xl mb-2">
                <AlertCircle className="w-5 h-5" /> NÁHLED — NEPUBLIKOVANÁ VERZE (Verze {inspectVersion.version}, DRAFT). Tento dokument zatím není veřejně účinnou/publikovanou verzí.
              </div>
            )}
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-blue-900">v{inspectVersion.version}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      inspectVersion.status === 'PUBLISHED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : inspectVersion.status === 'DRAFT'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {inspectVersion.status}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">Náhled historie verze</h3>
              </div>
              <button onClick={() => setInspectVersion(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto w-full max-w-full">
              <LegalDocumentLayout
                documentId={inspectVersion.documentId}
                version={inspectVersion.version}
                effectiveDate={inspectVersion.effectiveDate.split('T')[0]}
                title="Náhled Dokumentu"
                content={inspectVersion.content}
                behavior="INFORMATION"
                status={inspectVersion.status}
                hideBackButton={true}
              />
            </div>

            <div className="flex flex-col gap-3 pt-4 border-t border-slate-200">
              
              {inspectVersion.status === 'DRAFT' && !showPublishConfirm && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm">Kontrola před publikací</h4>
                      <p className="text-xs text-slate-500">Ověřuje obsah na přítomnost nevyřešených právních markerů a platnost verze.</p>
                    </div>
                    <button 
                      onClick={() => handlePreflight(inspectVersion.id, inspectVersion.documentId)}
                      disabled={preflightLoading}
                      className="px-4 py-2 bg-blue-100 text-blue-900 rounded-lg text-xs font-semibold hover:bg-blue-200 flex items-center gap-1"
                    >
                      {preflightLoading ? 'Probíhá...' : 'Spustit kontrolu před publikací'}
                    </button>
                  </div>
                  
                  {preflightResult && (
                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-bold">
                        Stav: <span className={preflightResult.status === 'READY' ? 'text-emerald-600' : 'text-rose-600'}>{preflightResult.status}</span>
                      </div>
                      
                      {preflightResult.blockers.length > 0 && (
                        <div className="text-xs text-rose-700 space-y-1">
                          <span className="font-bold">Blokátory ({preflightResult.blockers.length}):</span>
                          <ul className="list-disc pl-5">
                            {preflightResult.blockers.map((b: string, i: number) => <li key={i}>{b}</li>)}
                          </ul>
                        </div>
                      )}

                      {preflightResult.warnings.length > 0 && (
                        <div className="text-xs text-amber-700 space-y-1 mt-2">
                          <span className="font-bold">Upozornění ({preflightResult.warnings.length}):</span>
                          <ul className="list-disc pl-5">
                            {preflightResult.warnings.map((b: string, i: number) => <li key={i}>{b}</li>)}
                          </ul>
                        </div>
                      )}

                      {preflightResult.status === 'READY' && (
                        <div className="pt-3">
                           <button onClick={() => setShowPublishConfirm(true)} className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold shadow-sm">
                             Přejít k publikaci (Vyžaduje potvrzení)
                           </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  onClick={() => { setInspectVersion(null); setShowPublishConfirm(false); setPreflightResult(null); }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs"
                >
                  Zavřít
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
