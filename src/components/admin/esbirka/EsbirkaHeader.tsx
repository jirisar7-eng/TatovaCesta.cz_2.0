import React from 'react';
import {
  Scale,
  RefreshCw,
  AlertTriangle,
  Clock,
  Gauge,
  Layers,
  BookOpen,
} from 'lucide-react';
import type { EsbirkaAdminPanelState } from './useEsbirkaAdminPanel';

export const EsbirkaHeader: React.FC<{ esbirka: EsbirkaAdminPanelState }> = ({ esbirka }) => {
  const {
    audits,
    laws,
    selectedLawCode,
    setSelectedLawCode,
    loadingStatus,
    error,
    activeSubTab,
    setActiveSubTab,
    fetchStatus,
    fetchAudits,
    fetchLaws,
    fetchLawDetails,
  } = esbirka;
  return (
    <>
      {/* Title Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center border border-emerald-100 shadow-xs shrink-0">
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                Administrace e-Sbírka / e-Legislativa
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Řídicí centrum pro bezpečnou a plně kontrolovanou synchronizaci rodinněprávní legislativy MV ČR.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                fetchStatus();
                fetchAudits();
                fetchLaws();
                if (selectedLawCode) {
                  fetchLawDetails(selectedLawCode);
                }
              }}
              className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all cursor-pointer flex items-center gap-2 text-xs font-bold text-slate-700"
              title="Obnovit data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingStatus ? 'animate-spin' : ''}`} />
              Obnovit data
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 text-rose-800 rounded-2xl border border-rose-200 text-xs font-semibold flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Sub-Tabs Nav */}
      <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap gap-1">
        <button
          onClick={() => { setActiveSubTab('status'); setSelectedLawCode(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === 'status' && !selectedLawCode ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Gauge className="w-4 h-4" />
          Stav a plánovač
        </button>
        <button
          onClick={() => { setActiveSubTab('laws'); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === 'laws' || selectedLawCode ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Zákony a znění {laws.length > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-800 font-mono font-black">{laws.length}</span>}
        </button>
        <button
          onClick={() => { setActiveSubTab('audits'); setSelectedLawCode(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === 'audits' && !selectedLawCode ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Layers className="w-4 h-4" />
          Logy auditů {audits.length > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-800 font-mono font-black">{audits.length}</span>}
        </button>
        <button
          onClick={() => { setActiveSubTab('stats'); setSelectedLawCode(null); }}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeSubTab === 'stats' && !selectedLawCode ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          <Clock className="w-4 h-4" />
          Statistiky
        </button>
      </div>
    </>
  );
};
