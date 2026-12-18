import React from 'react';
import { Users, ShieldCheck, AlertTriangle, ShieldAlert } from 'lucide-react';
import type { CoParentState } from './useCoParent';

export const CoParentHeader: React.FC<{ cp: CoParentState }> = ({ cp }) => {
  const { activeTab, setActiveTab, space, dashboard, tabs, conflictMode } = cp;
  return (
    <>
      {/* Top Banner & Status Header */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-3xl p-6 text-white shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-xs font-semibold flex items-center gap-1.5 border border-white/20">
              <Users className="w-3.5 h-3.5 text-blue-300" />
              Spolurodičovský Hub (CoParent)
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
              conflictMode === 'COOPERATION' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
              conflictMode === 'DISAGREEMENT' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
              'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}>
              {conflictMode === 'COOPERATION' && <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />}
              {conflictMode === 'DISAGREEMENT' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
              {conflictMode === 'HIGH_CONFLICT' && <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />}
              {conflictMode === 'COOPERATION' ? '🟢 Spolupracujeme' : conflictMode === 'DISAGREEMENT' ? '🟡 Máme neshody' : '🔴 Vysoký konflikt'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {space?.title || 'Spolurodičovský prostor'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
            Bezpečné prostředí pro koordinaci péče o děti, správu výdajů, kalendáře a auditní komunikaci mezi rodiči.
          </p>
        </div>

        {/* Quick Stats Badges */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15 text-center min-w-[90px]">
            <div className="text-xs text-slate-300 font-medium">Čekající výdaje</div>
            <div className="text-lg font-extrabold text-amber-300 mt-0.5">{dashboard?.pendingExpenses?.length || 0}</div>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15 text-center min-w-[90px]">
            <div className="text-xs text-slate-300 font-medium">Nové žádosti</div>
            <div className="text-lg font-extrabold text-blue-300 mt-0.5">{dashboard?.pendingRequests?.length || 0}</div>
          </div>
        </div>
      </div>

      {/* Two-row grid navigation sub-navbar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-3 shadow-xs">
        <div className="grid grid-rows-2 grid-flow-col auto-cols-max gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                  isActive
                    ? 'bg-blue-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
