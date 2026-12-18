import React from 'react';
import { ShieldCheck, Eye, AlertTriangle, Lock } from 'lucide-react';
import { legalDrafts20Content, legalDrafts20Meta } from '../../../data/legalDrafts20';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceDraftsTab: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, setInspectVersion } = c;
  return (
    <>
      {/* TAB: LEGAL PACK 2.0 (DRAFT PREVIEW) */}
      {activeTab === 'drafts' && (
        <div className="space-y-6">
          {/* Working Draft Notice Banner */}
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-amber-200 text-amber-950 font-mono font-black text-[10px] tracking-wider uppercase">
                    WORKING DRAFT — NOT FOR PUBLICATION
                  </span>
                  <span className="text-xs font-bold text-amber-900">
                    Legal Pack 2.0 (DEV3 Draft Preview)
                  </span>
                </div>
                <h3 className="text-base font-bold text-amber-950">
                  Pracovní návrh právních dokumentů verze 2.0
                </h3>
                <p className="text-xs text-amber-900 leading-relaxed max-w-4xl">
                  Tento balíček slouží výhradně k internímu přezkumu a auditu. Žádný z těchto dokumentů není aktuálně účinný,
                  není publikován ve veřejném rozhraní a systém fail-closed blokuje jakoukoli registraci souhlasu či podpisu pro verzi 2.0.0-DRAFT.
                </p>
                <div className="mt-3 p-3 bg-white/80 rounded-xl border border-amber-200 text-xs text-slate-800 space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-blue-950">
                    <ShieldCheck className="w-4 h-4 text-blue-900" />
                    Autoritativní identita provozovatele:
                  </div>
                  <div className="text-[11px] text-slate-700">
                    Projekt Táta má právo je provozován <strong>fyzickou osobou: Jiří Šár</strong>. Založení zapsaného spolku je výhradně budoucím záměrem.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Drafts List Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.keys(legalDrafts20Meta).map((key) => {
              const meta = legalDrafts20Meta[key];
              const content = legalDrafts20Content[key];
              return (
                <div
                  key={key}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:border-amber-300 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {meta.canonicalId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 rounded text-[9px] font-bold">
                          v2.0.0-DRAFT
                        </span>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-medium">
                          {meta.type}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900 leading-snug">
                      {meta.title}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {meta.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>Autor návrhu:</span>
                      <span className="font-semibold text-slate-700">{meta.author}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-800 border border-rose-200 rounded text-[10px] font-semibold flex items-center gap-1">
                        <Lock className="w-3 h-3 text-rose-600" />
                        Akceptace zakázána
                      </span>

                      <button
                        onClick={() => {
                          setInspectVersion({
                            id: `draft-20-${key}`,
                            documentId: key,
                            version: '2.0.0-DRAFT',
                            content: content || '',
                            status: 'DRAFT',
                            effectiveDate: '2026-09-10',
                            author: meta.author,
                            createdAt: '2026-09-10',
                            updatedAt: '2026-09-10',
                          });
                        }}
                        className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Prohlédnout návrh
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
