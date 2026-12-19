import React from 'react';
import {
  Baby, Briefcase, Calendar, CheckSquare, Clock, Database, FileText,
  Scale, Search, ShieldCheck, Sparkles,
} from 'lucide-react';
import { CASE_TABS, CASE_TAB_GROUPS, caseTabCount } from './caseTabs';
import type { CaseTabKey } from './types';
import type { useMyCasePage } from './useMyCasePage';

type MyCasePageState = ReturnType<typeof useMyCasePage>;
type MyCaseTabsNavProps = Pick<MyCasePageState, 'activeCase' | 'offlineSync' | 'activeTab' | 'setActiveTab'>;

const ICONS: Record<CaseTabKey, React.ReactNode> = {
  overview: <Briefcase className="w-4 h-4" />,
  proceedings: <Scale className="w-4 h-4" />,
  timeline: <Clock className="w-4 h-4" />,
  care: <Sparkles className="w-4 h-4 text-amber-500" />,
  children: <Baby className="w-4 h-4" />,
  calendar: <Calendar className="w-4 h-4" />,
  documents: <FileText className="w-4 h-4" />,
  evidence: <Search className="w-4 h-4" />,
  events: <Clock className="w-4 h-4" />,
  tasks: <CheckSquare className="w-4 h-4" />,
  notes: <FileText className="w-4 h-4" />,
  security: <ShieldCheck className="w-4 h-4" />,
  'offline-sync': <Database className="w-4 h-4 text-blue-600" />,
};

/** Skupinová navigace: každá skupina jedno téma, cíle min. 44 px. */
export const MyCaseTabsNav: React.FC<MyCaseTabsNavProps> = ({ activeCase, offlineSync, activeTab, setActiveTab }) => (
  <nav aria-label="Sekce spisu" className="bg-white rounded-3xl border border-slate-200 p-3 shadow-xs space-y-2">
    {CASE_TAB_GROUPS.map((group) => (
      <div key={group} className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
        <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 w-32 shrink-0 hidden sm:block">{group}</span>
        {CASE_TABS.filter((t) => t.group === group).map((tab) => {
          const count = caseTabCount(tab.key, activeCase, offlineSync.queue.length);
          const active = activeTab === tab.key;
          return (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)} aria-current={active ? 'page' : undefined}
              title={tab.topic}
              className={`px-3.5 min-h-11 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                active ? 'bg-blue-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}>
              {ICONS[tab.key]}
              <span>{tab.label}</span>
              {typeof count === 'number' && count > 0 && (
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    ))}
  </nav>
);
