import React from 'react';
import { GitBranch, Plus, Eye, Check, History, Calendar, AlertCircle } from 'lucide-react';
import type { ComplianceState } from './useComplianceManager';

export const ComplianceVersionsTab: React.FC<{ c: ComplianceState }> = ({ c }) => {
  const { activeTab, docs, selectedDocKey, setSelectedDocKey, selectedDocDetail, diffVerA, setDiffVerA, diffVerB, setDiffVerB, showDiffSection, setShowDiffSection, setShowNewVersionModal, setNewVersionData, setInspectVersion, handlePublishVersion, handleDeactivateVersion } = c;
  return (
    <>
      {/* TAB 2: VERZE */}
      {activeTab === 'versions' && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Document selector sidebar */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1 h-fit">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block px-2 mb-2">
              Vyberte dokument
            </span>
            {docs.map((d) => (
              <button
                key={d.key}
                onClick={() => setSelectedDocKey(d.key)}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-between ${
                  selectedDocKey === d.key
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <span>{d.title}</span>
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                  selectedDocKey === d.key ? 'bg-blue-800 text-blue-100' : 'bg-slate-100 text-slate-500'
                }`}>
                  v{d.version}
                </span>
              </button>
            ))}
          </div>

          {/* Versions list & history table */}
          <div className="lg:col-span-3 space-y-6">
            {selectedDocDetail ? (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
                <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono font-bold text-blue-900 uppercase">
                      Klíč: {selectedDocDetail.key}
                    </span>
                    <h2 className="text-lg font-bold text-slate-900">{selectedDocDetail.title}</h2>
                    <p className="text-xs text-slate-500">{selectedDocDetail.description || 'Správa verzí a publikování.'}</p>
                  </div>
                  <button
                    onClick={() => {
                      const currentVer = selectedDocDetail.versions?.[0]?.version || '1.0.0';
                      const parts = currentVer.split('.');
                      const nextVer = parts.length === 3 ? `${parts[0]}.${parseInt(parts[1]) + 1}.0` : `${currentVer}.1`;
                      setNewVersionData({
                        version: nextVer,
                        content: selectedDocDetail.currentVersion?.content || '',
                        status: 'PUBLISHED',
                        effectiveDate: new Date().toISOString().split('T')[0],
                      });
                      setShowNewVersionModal(true);
                    }}
                    className="px-3 py-1.5 bg-blue-900 hover:bg-blue-950 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Přidat novou verzi
                  </button>
                </div>

                <div className="p-6 space-y-6">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <History className="w-4 h-4 text-slate-500" />
                    Historie verzí (Verzování je neměnné)
                  </h3>

                  <div className="space-y-4">
                    {selectedDocDetail.versions && selectedDocDetail.versions.length > 0 ? (
                      selectedDocDetail.versions.map((ver) => (
                        <div
                          key={ver.id}
                          className={`p-4 rounded-xl border transition-all ${
                            ver.status === 'PUBLISHED'
                              ? 'border-emerald-300 bg-emerald-50/30'
                              : ver.status === 'DRAFT'
                              ? 'border-amber-300 bg-amber-50/30'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/60 pb-3 mb-3">
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-sm font-bold text-slate-900 px-2 py-0.5 bg-white border border-slate-200 rounded-md">
                                v{ver.version}
                              </span>
                              <span
                                className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                                  ver.status === 'PUBLISHED'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                    : ver.status === 'DRAFT'
                                    ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                    : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {ver.status}
                              </span>
                              <span className="text-xs text-slate-500 flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                Účinnost od: {new Date(ver.effectiveDate).toLocaleDateString('cs-CZ')}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => setInspectVersion(ver)}
                                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1"
                              >
                                <Eye className="w-3.5 h-3.5 text-slate-500" />
                                Zobrazit obsah
                              </button>

                              {ver.status !== 'PUBLISHED' && (
                                ver.version.includes('DRAFT') ? (
                                  <span 
                                    className="px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[10px] font-bold tracking-tight flex items-center gap-1"
                                    title="Pracovní návrh Legal Pack 2.0 (DRAFT). Publikace je blokována."
                                  >
                                    <AlertCircle className="w-3.5 h-3.5 text-amber-700" />
                                    Publikace blokována (Draft 2.0)
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handlePublishVersion(ver.id)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 shadow-xs"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    Publikovat
                                  </button>
                                )
                              )}

                              {ver.status === 'PUBLISHED' && (
                                <button
                                  onClick={() => handleDeactivateVersion(ver.id)}
                                  className="px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-[11px] font-semibold"
                                >
                                  Deaktivovat / Archivovat
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="text-xs text-slate-600 line-clamp-3 font-sans leading-relaxed bg-white/70 p-3 rounded-lg border border-slate-100">
                            {ver.content}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-slate-500">Žádné verze k dispozici.</p>
                    )}
                  </div>
                </div>

                {/* Srovnávač verzí */}
                <div className="p-6 border-t border-slate-200 bg-slate-50/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <GitBranch className="w-4 h-4 text-blue-900" />
                        Srovnávač verzí & Diferenční analýza
                      </h3>
                      <p className="text-[11px] text-slate-500">Vyberte dvě verze pro srovnání změn v obsahu dokumentu.</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={diffVerA}
                        onChange={(e) => setDiffVerA(e.target.value)}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                      >
                        <option value="">-- Verze A (Původní) --</option>
                        {selectedDocDetail.versions?.map((v) => (
                          <option key={v.id} value={v.content}>
                            v{v.version} ({v.status})
                          </option>
                        ))}
                      </select>

                      <span className="text-xs text-slate-400 font-bold">vs</span>

                      <select
                        value={diffVerB}
                        onChange={(e) => setDiffVerB(e.target.value)}
                        className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700"
                      >
                        <option value="">-- Verze B (Nová) --</option>
                        {selectedDocDetail.versions?.map((v) => (
                          <option key={v.id} value={v.content}>
                            v{v.version} ({v.status})
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => setShowDiffSection(true)}
                        disabled={!diffVerA || !diffVerB}
                        className="px-3 py-1.5 bg-white text-slate-900 disabled:bg-slate-200 disabled:text-slate-400 font-bold text-xs rounded-lg hover:bg-slate-50 transition-all cursor-pointer"
                      >
                        Porovnat
                      </button>
                    </div>
                  </div>

                  {showDiffSection && diffVerA && diffVerB && (
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden p-4 space-y-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 border-b border-slate-100 pb-2">
                        <span className="font-bold">Analýza rozdílů (Line-by-Line Diff)</span>
                        <div className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 bg-rose-100 border border-rose-300 rounded shrink-0"></span>
                            Odebráno
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2.5 h-2.5 bg-emerald-100 border border-emerald-300 rounded shrink-0"></span>
                            Přidáno
                          </span>
                        </div>
                      </div>

                      <div className="max-h-[350px] overflow-y-auto font-mono text-[11px] leading-relaxed divide-y divide-slate-100">
                        {(() => {
                          const linesA = diffVerA.split('\n');
                          const linesB = diffVerB.split('\n');
                          const max = Math.max(linesA.length, linesB.length);
                          const diffLines = [];

                          for (let i = 0; i < max; i++) {
                            const lineA = linesA[i];
                            const lineB = linesB[i];

                            if (lineA === lineB) {
                              if (lineA !== undefined) {
                                diffLines.push({ type: 'unchanged', text: lineA, num: i + 1 });
                              }
                            } else {
                              if (lineA !== undefined) {
                                diffLines.push({ type: 'removed', text: lineA, num: i + 1 });
                              }
                              if (lineB !== undefined) {
                                diffLines.push({ type: 'added', text: lineB, num: i + 1 });
                              }
                            }
                          }

                          return diffLines.map((line, idx) => (
                            <div
                              key={idx}
                              className={`flex items-start gap-2 p-1 ${
                                line.type === 'removed'
                                  ? 'bg-rose-50 text-rose-800 border-l-2 border-rose-500'
                                  : line.type === 'added'
                                  ? 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500'
                                  : 'text-slate-600'
                              }`}
                            >
                              <span className="w-8 select-none text-slate-400 text-right text-[10px] shrink-0">
                                {line.num || ''}
                              </span>
                              <span className="select-none font-bold shrink-0 text-slate-400">
                                {line.type === 'removed' ? '-' : line.type === 'added' ? '+' : ' '}
                              </span>
                              <span className="break-all whitespace-pre-wrap">{line.text}</span>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 text-center text-slate-500 text-xs">Načítám detail dokumentu...</div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
