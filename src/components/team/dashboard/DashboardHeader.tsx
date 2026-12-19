import React from 'react';
import {
  Shield,
  Sparkles,
  MessageSquare,
  Users,
  BookOpen,
} from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';
import { teamRoleLabel } from './types';

type DashboardHeaderProps = Pick<TeamCenterDashboardState, 'currentUser' | 'activeTab' | 'setActiveTab' | 'setSelectedTicket' | 'stats'>;

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ currentUser, activeTab, setActiveTab, setSelectedTicket, stats }) => {
  return (
    <>
      {/* Top Banner Header */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-blue-800/40 relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-200 border border-blue-400/30 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-blue-300" />
                Centrum pomoci a koordinace
              </span>

            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
              🏛️ Team Center
            </h1>
            <p className="text-blue-200/90 text-sm mt-1.5 max-w-2xl leading-relaxed">
              Pracovní prostředí pro mentory, dobrovolníky a koordinátory. Správa klientských požadavků, moderace registru a vzájemná peer podpora.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/10">
            <div className="text-right px-2">
              <div className="text-sm text-blue-200 font-medium">{currentUser?.role === 'SUPER_ADMIN_OWNER' ? 'Autor a majitel projektu' : 'Přihlášený člen týmu'}</div>
              <div className="text-sm font-bold text-white truncate max-w-[160px]">{currentUser?.name}</div>
              <div className="text-sm text-blue-300 font-bold">{teamRoleLabel(currentUser?.role)}</div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-white/10">
          <button
            onClick={() => { setActiveTab('overview'); setSelectedTicket(null); }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-white text-blue-900 shadow-md scale-102'
                : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Přehled
          </button>
          <button
            onClick={() => { setActiveTab('tickets'); setSelectedTicket(null); }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer relative ${
              activeTab === 'tickets'
                ? 'bg-white text-blue-900 shadow-md scale-102'
                : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            Tikety & Podpora
            {stats.unassignedTriage > 0 && (
              <span className="ml-1.5 px-2 py-0.5 bg-amber-500 text-white rounded-full text-[10px] font-black animate-pulse">
                {stats.unassignedTriage}
              </span>
            )}
          </button>
          <button
            onClick={() => { setActiveTab('moderation'); setSelectedTicket(null); }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer relative ${
              activeTab === 'moderation' ? 'bg-white text-blue-900 shadow-md' : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <Shield className="w-4 h-4" />
            Moderace
            {(stats.pendingSubjects + stats.pendingReviews) > 0 && (
              <span className="ml-1.5 px-2 py-0.5 bg-amber-500 text-white rounded-full text-sm font-black">{stats.pendingSubjects + stats.pendingReviews}</span>
            )}
          </button>
          <button
            onClick={() => { setActiveTab('volunteers'); setSelectedTicket(null); }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'volunteers'
                ? 'bg-white text-blue-900 shadow-md scale-102'
                : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <Users className="w-4 h-4" />
            Tým projektu
          </button>
          <button
            onClick={() => { setActiveTab('knowledge'); setSelectedTicket(null); }}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'knowledge'
                ? 'bg-white text-blue-900 shadow-md scale-102'
                : 'text-blue-100 hover:bg-white/10'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Znalostní báze & Metodiky
          </button>
        </div>
      </div>
    </>
  );
};
