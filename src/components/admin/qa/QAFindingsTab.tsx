import React from 'react';
import {
  AlertCircle,
  Search,
  Filter,
} from 'lucide-react';
import { getSeverityBadge } from './qaBadges';
import type { QADashboardState } from './useQADashboard';

export const QAFindingsTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    latestRun, severityFilter, setSeverityFilter, categoryFilter,
    setCategoryFilter, searchTerm, setSearchTerm, expandedFindings,
    setExpandedFindings, filteredFindings,
  } = qa;
  return (
    <>
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-purple-600" />
              Správa Nálezů a Zranitelností (P0-P3)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Filtrovatelný přehled všech bezpečnostních, funkčních a databázových nálezů.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Hledat v nálezech..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-900"
            />
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-500 mr-2">Závažnost:</span>
          {['ALL', 'P0', 'P1', 'P2', 'P3'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                severityFilter === sev
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {sev === 'ALL' ? 'Všechny' : sev}
            </button>
          ))}

          <span className="text-xs font-bold text-slate-500 ml-4 mr-2">Kategorie:</span>
          {['ALL', 'SECURITY', 'API', 'PERSISTENCE', 'E2E', 'FUNCTIONAL', 'INTEGRATION', 'INVARIANTS', 'STATIC'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat === 'ALL' ? 'Všechny' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Findings Table */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-3">
        {filteredFindings.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-12">
            Žádné nálezy neodpovídají zadaným filtrům.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredFindings.map((finding: any, idx: number) => {
              const matched = latestRun?.aiReport?.aiCouncil?.agreedFindings?.find((af: any) =>
                finding.message.toLowerCase().includes(af.finding.toLowerCase()) ||
                af.finding.toLowerCase().includes(finding.message.toLowerCase())
              );
              const fId = finding.id || `f-${idx}`;
              const isExpanded = !!expandedFindings[fId];
              const toggleExpanded = () => {
                setExpandedFindings(prev => ({ ...prev, [fId]: !prev[fId] }));
              };

              const score = matched?.evidenceScore ?? 0;
              const getScoreBadgeColor = (s: number) => {
                if (s >= 80) return 'text-emerald-700 bg-emerald-50 border-emerald-200';
                if (s >= 40) return 'text-amber-700 bg-amber-50 border-amber-200';
                return 'text-rose-700 bg-rose-50 border-rose-200';
              };

              return (
                <div key={fId} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 mt-0.5">
                        {getSeverityBadge(finding.severity)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 leading-snug">{finding.message}</div>
                        <div className="text-[10px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span>Kategorie: <strong className="text-slate-700 uppercase">{finding.category || 'FUNCTIONAL'}</strong></span>
                          {finding.endpointId && <span className="text-slate-300">|</span>}
                          {finding.endpointId && <span>Endpoint: <strong className="text-slate-700">{finding.endpointId}</strong></span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start md:self-auto shrink-0">
                      {matched ? (
                        <>
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${getScoreBadgeColor(score)}`}>
                            Evidence: {score}/100
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            matched.consensusState === 'CONFIRMED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                            matched.consensusState === 'LIKELY' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            matched.consensusState === 'INSUFFICIENT_EVIDENCE' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                            matched.consensusState === 'DISAGREEMENT' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                            'bg-slate-100 text-slate-800 border border-slate-200'
                          }`}>
                            {matched.consensusState ?? 'UNKNOWN'}
                          </span>
                          <button
                            onClick={toggleExpanded}
                            className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-[10px] font-bold border border-slate-200 transition-all flex items-center gap-1 cursor-pointer"
                          >
                            {isExpanded ? 'Skrýt důkazy' : 'Zobrazit důkazy'}
                          </button>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-mono">
                          Deterministický QA nález
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Expandable Evidence Details Panel */}
                  {matched && isExpanded && (
                    <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4 text-xs">
                      {/* Top row showing validation status overview */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-[11px] leading-tight">
                        <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                          <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Verdikt Gemini</span>
                          <div className="text-slate-900 mt-1 font-mono font-bold">
                            {matched.geminiVerdict ?? 'N/A'} ({(matched.geminiConfidence ?? 0 * 100).toFixed(0)}%)
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                          <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Verdikt Grok</span>
                          <div className="text-slate-900 mt-1 font-mono font-bold">
                            {matched.grokVerdict ?? 'N/A'} ({(matched.grokConfidence ?? 0 * 100).toFixed(0)}%)
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                          <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Konsenzus rady</span>
                          <div className="text-indigo-600 mt-1 font-mono font-bold">
                            {matched.consensusState ?? 'N/A'}
                          </div>
                        </div>
                        <div className="p-3 rounded-xl border border-slate-100 bg-slate-50">
                          <span className="text-slate-400 font-bold uppercase text-[9px] tracking-wider block">Deterministický QA</span>
                          <div className="text-slate-900 mt-1 font-mono font-bold">
                            {matched.deterministicVerdict ?? 'N/A'}
                          </div>
                        </div>
                      </div>

                      {/* Used Evidence Section */}
                      <div className="space-y-2">
                        <span className="text-slate-900 font-black text-xs block">Použité důkazy (Evidence Bundle):</span>

                        {/* Source Files list */}
                        {matched.evidenceBundle?.sourceFiles && matched.evidenceBundle.sourceFiles.length > 0 && (
                          <div className="space-y-2.5">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Relevantní zdrojové soubory</span>
                            {matched.evidenceBundle.sourceFiles.map((sf: any, sfIdx: number) => (
                              <div key={sfIdx} className="border border-slate-150 rounded-xl overflow-hidden bg-slate-50">
                                <div className="bg-slate-100 px-3 py-1.5 border-b border-slate-150 flex items-center justify-between font-mono text-[10px] text-slate-700">
                                  <span className="truncate">{sf.filePath}</span>
                                  <span className="shrink-0 text-slate-400">hash: {sf.hash?.slice(0, 8)}</span>
                                </div>
                                <pre className="p-3 text-[10px] font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap max-h-48 scrollbar-thin">
                                  {sf.content}
                                </pre>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Stack Trace */}
                        {matched.evidenceBundle?.stackTrace && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Stack Trace / Chybový výstup</span>
                            <pre className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-[10px] font-mono text-rose-800 overflow-x-auto">
                              {matched.evidenceBundle.stackTrace}
                            </pre>
                          </div>
                        )}

                        {/* API Request/Response */}
                        {matched.evidenceBundle?.apiRequestResponse && (
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">API Request / Response payload</span>
                            <pre className="p-3 bg-slate-900 rounded-xl text-[10px] font-mono text-slate-200 overflow-x-auto">
                              {matched.evidenceBundle.apiRequestResponse}
                            </pre>
                          </div>
                        )}

                        {/* Verification Cache Status */}
                        {matched.evidenceBundle?.validationStatus && (
                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-4 text-[10px] text-slate-500 font-medium">
                            <div>Dostatek důkazů: <strong className="text-slate-800">{matched.evidenceBundle.validationStatus.hasSufficientEvidence ? 'ANO' : 'NE'}</strong></div>
                            <div>Dříve ověřeno: <strong className="text-slate-800">{matched.evidenceBundle.validationStatus.wasPreviouslyVerified ? 'ANO' : 'NE'}</strong></div>
                            {matched.evidenceBundle.validationStatus.wasPreviouslyVerified && (
                              <div>Změněno od ověření: <strong className="text-slate-800">{matched.evidenceBundle.validationStatus.hasChangedSinceVerification ? 'ANO' : 'NE'}</strong></div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
    </>
  );
};
