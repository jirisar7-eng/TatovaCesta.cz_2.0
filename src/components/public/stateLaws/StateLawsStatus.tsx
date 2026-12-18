import React from 'react';
import { AlertTriangle, Database, Scale } from 'lucide-react';
import { SeoHead } from '../SeoHead';

// 1. Error Page (HTTP 503 State)
export const ServiceUnavailableView: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-6">
      <SeoHead
        title="Databáze nedostupná (503) • Táta má právo"
        description="Systém státní e-Legislativy a e-Sbírky je momentálně nedostupný."
        canonicalPath="/state-laws"
      />
      <div className="w-20 h-20 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto shadow-sm border border-red-200">
        <Database className="w-10 h-10 animate-pulse" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Služba je dočasně nedostupná (Chyba 503)</h1>
        <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
          Místní databáze PostgreSQL, která spravuje znění a historii právních předpisů e-Sbírky, je momentálně odpojena nebo probíhá údržba.
        </p>
      </div>
      <div className="bg-amber-50 border border-amber-200 text-amber-900 px-6 py-4 rounded-2xl max-w-md mx-auto text-xs text-left flex gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
        <div className="space-y-1">
          <strong className="font-bold block text-amber-950">Vyjádření DevSecOps a QA:</strong>
          <span>Zásada integrity dat zakazuje načítání neověřených dummy/in-memory náhrad pro produkční právní informace. Prosím, zkuste akci opakovat později.</span>
        </div>
      </div>
      <button
        onClick={() => window.location.reload()}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-900 text-white text-xs font-bold rounded-xl hover:bg-blue-950 transition-all shadow"
      >
        Opakovat pokus o připojení
      </button>
    </div>
  );
};

// 2. Loading State
export const StateLawsLoading: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-4">
      <Scale className="w-12 h-12 text-blue-900 animate-spin mx-auto" />
      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Načítám opatrovnickou e-Legislativu...</p>
    </div>
  );
};
