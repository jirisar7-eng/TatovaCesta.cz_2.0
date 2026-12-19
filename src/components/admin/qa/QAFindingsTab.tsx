import React from 'react';
import { AlertCircle, Search } from 'lucide-react';
import { getSeverityBadge } from './qaBadges';
import type { QADashboardState } from './useQADashboard';

// Nálezy = jen deterministické nálezy posledního běhu s filtry.
// AI posouzení je na stránce Sofie, důkazy AI Rady se tu neopakují.
export const QAFindingsTab: React.FC<{ qa: QADashboardState }> = ({ qa }) => {
  const {
    severityFilter, setSeverityFilter, categoryFilter, setCategoryFilter,
    searchTerm, setSearchTerm, allFindings, filteredFindings,
  } = qa;
  const countBy = (sev: string) => allFindings.filter((f: any) => f.severity === sev).length;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-purple-600" />
              Nálezy posledního běhu ({allFindings.length})
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              P0: {countBy('P0')} · P1: {countBy('P1')} · P2: {countBy('P2')} · P3: {countBy('P3')}
            </p>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Hledat v nálezech..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 min-h-[44px] text-xs font-medium text-slate-900"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-500">Závažnost:</span>
          {['ALL', 'P0', 'P1', 'P2', 'P3'].map((sev) => (
            <button key={sev} onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold cursor-pointer ${severityFilter === sev ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {sev === 'ALL' ? 'Všechny' : sev}
            </button>
          ))}
          <span className="text-xs font-bold text-slate-500 ml-2">Kategorie:</span>
          {['ALL', 'SECURITY', 'API', 'PERSISTENCE', 'E2E', 'FUNCTIONAL', 'INTEGRATION', 'INVARIANTS', 'STATIC'].map((cat) => (
            <button key={cat} onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-2 min-h-[44px] rounded-xl text-xs font-bold cursor-pointer ${categoryFilter === cat ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
              {cat === 'ALL' ? 'Všechny' : cat}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        {filteredFindings.length === 0 ? (
          <p className="text-center text-xs text-slate-500 py-12">Žádné nálezy neodpovídají zadaným filtrům.</p>
        ) : (
          <div className="space-y-3">
            {filteredFindings.map((finding: any, idx: number) => (
              <div key={finding.id || `f-${idx}`} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-start gap-3">
                <div className="shrink-0 mt-0.5">{getSeverityBadge(finding.severity)}</div>
                <div>
                  <div className="text-xs font-bold text-slate-900 leading-snug">{finding.message}</div>
                  <div className="text-[10px] text-slate-500 mt-1">
                    Kategorie: <strong className="text-slate-700 uppercase">{finding.category || 'FUNCTIONAL'}</strong>
                    {finding.endpointId && <> | Endpoint: <strong className="text-slate-700">{finding.endpointId}</strong></>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
