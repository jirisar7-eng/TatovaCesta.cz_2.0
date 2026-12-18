import React from 'react';
import {
  Baby,
  Briefcase,
  Calendar,
  CheckSquare,
  Clock,
  Database,
  FileText,
  Scale,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { CaseTabKey } from './types';
import type { useMyCasePage } from './useMyCasePage';

type MyCasePageState = ReturnType<typeof useMyCasePage>;

type MyCaseTabsNavProps = Pick<
  MyCasePageState,
  'activeCase' | 'offlineSync' | 'activeTab' | 'setActiveTab'
>;

export const MyCaseTabsNav: React.FC<MyCaseTabsNavProps> = ({
  activeCase,
  offlineSync,
  activeTab,
  setActiveTab,
}) => {
  const tabItems: Array<{ key: CaseTabKey; label: string; icon: React.ReactNode; count?: number }> = [
    { key: 'overview', label: 'Přehled spisu', icon: <Briefcase className="w-4 h-4" /> },
    { key: 'care', label: 'Péče & Harmonogram', icon: <Sparkles className="w-4 h-4 text-amber-500" /> },
    { key: 'children', label: 'Děti ve spisu', icon: <Baby className="w-4 h-4" />, count: activeCase?.children?.length },
    { key: 'calendar', label: 'Kalendář péče', icon: <Calendar className="w-4 h-4" />, count: activeCase?.events?.length },
    { key: 'documents', label: 'Trezor dokumentů', icon: <FileText className="w-4 h-4" />, count: activeCase?.documents?.length },
    { key: 'events', label: 'Deník & Incidenty', icon: <Clock className="w-4 h-4" /> },
    { key: 'proceedings', label: 'Soud & OSPOD', icon: <Scale className="w-4 h-4" />, count: activeCase?.participants?.length },
    { key: 'tasks', label: 'Úkoly & Lhůty', icon: <CheckSquare className="w-4 h-4" />, count: (activeCase?.tasks?.length || 0) + (activeCase?.deadlines?.length || 0) },
    { key: 'notes', label: 'Strategické zápisy', icon: <FileText className="w-4 h-4" />, count: activeCase?.notes?.length },
    { key: 'evidence', label: 'Katalog důkazů', icon: <Search className="w-4 h-4" />, count: activeCase?.evidence?.length },
    { key: 'timeline', label: 'Časová osa', icon: <Clock className="w-4 h-4" /> },
    { key: 'security', label: 'Zabezpečení & Export', icon: <ShieldCheck className="w-4 h-4" /> },
    { key: 'offline-sync', label: 'Offline Trezor & Sync', icon: <Database className="w-4 h-4 text-blue-600" />, count: offlineSync.queue.length },
  ];

  return (
    <>
    {/* Tabs Navigation */}
    <div className="bg-white rounded-3xl border border-slate-200 p-3 shadow-xs grid grid-rows-2 grid-flow-col auto-cols-max gap-2 overflow-x-auto pb-2 scrollbar-thin">
      {tabItems.map((tab) => (
        <button
          key={tab.key}
          onClick={() => setActiveTab(tab.key)}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === tab.key
              ? 'bg-blue-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          {tab.icon}
          <span>{tab.label}</span>
          {typeof tab.count === 'number' && tab.count > 0 && (
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
    </>
  );
};
