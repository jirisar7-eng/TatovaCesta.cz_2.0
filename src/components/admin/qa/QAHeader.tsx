import React from 'react';
import { Activity, AlertCircle, BarChart3, Clock, Layers, Sparkles } from 'lucide-react';
import type { QADashboardState, QATab } from './useQADashboard';

// Jedno téma na stránku: hlavička je jen název + navigace.
// Akce (spuštění auditu, AI analýza, discovery) žijí na stránce,
// ke které patří — ne opakovaně nad každou záložkou.
const TABS: Array<{ id: QATab; label: (qa: QADashboardState) => string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: () => 'Přehled', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'findings', label: (qa) => `Nálezy (${qa.allFindings.length})`, icon: <AlertCircle className="w-4 h-4" /> },
  { id: 'registry', label: (qa) => `Registr (${qa.registryItems.length})`, icon: <Layers className="w-4 h-4" /> },
  { id: 'runs', label: () => 'Historie běhů', icon: <Clock className="w-4 h-4" /> },
  { id: 'sofie', label: () => 'Sofie a AI analýza', icon: <Sparkles className="w-4 h-4" /> },
];

export const QAHeader: React.FC<{ qa: QADashboardState }> = ({ qa }) => (
  <div className="space-y-3">
    <div className="flex items-center gap-3">
      <Activity className="w-6 h-6 text-purple-600 shrink-0" />
      <div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight">QA, Sofie &amp; Audit</h1>
        <p className="text-xs text-slate-500">
          Deterministický QA audit a registr nálezů. AI verdikt platí jen s dostupným schváleným
          modelem; bez něj systém pravdivě hlásí nedostupnost.
        </p>
      </div>
    </div>
    <nav className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-1" aria-label="Sekce QA">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          onClick={() => qa.handleTabChange(tab.id)}
          aria-current={qa.activeTab === tab.id ? 'page' : undefined}
          className={`px-4 py-2.5 min-h-[44px] rounded-2xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap cursor-pointer ${
            qa.activeTab === tab.id
              ? 'bg-purple-600 text-white shadow-md shadow-purple-600/20'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {tab.icon}
          {tab.label(qa)}
        </button>
      ))}
    </nav>
  </div>
);
