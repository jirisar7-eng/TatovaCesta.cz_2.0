import React from 'react';
import {
  MessageSquare,
  Inbox,
  CheckCircle2,
  Users,
  Clock,
  ArrowRight,
  Lock,
} from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';

type OverviewTabProps = Pick<TeamCenterDashboardState, 'activeTab' | 'stats' | 'volunteers' | 'setActiveTab' | 'setTicketView'>;

export const OverviewTab: React.FC<OverviewTabProps> = ({ activeTab, stats, volunteers, setActiveTab, setTicketView }) => {
  return (
    <>
      {/* ---------------------------------------------------- */}
      {/* 1. OVERVIEW TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Metrics Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Moje přidělené tikety</div>
                <div className="text-2xl font-black text-blue-700 mt-1">{stats.myAssigned}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Aktivní požadavky v péči</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                <MessageSquare className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Fronta Triage</div>
                <div className="text-2xl font-black text-amber-600 mt-1">{stats.unassignedTriage}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Čeká na přiřazení mentora</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                <Inbox className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Vyřešené případy</div>
                <div className="text-2xl font-black text-emerald-600 mt-1">{stats.resolvedCount}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Úspěšně uzavřená pomoc</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tým projektu</div>
                <div className="text-2xl font-black text-purple-600 mt-1">{volunteers.length}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Včetně autora a majitele</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                <Users className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Quick Actions & Security Notice */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                Rychlé operace & Akutní požadavky
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Níže naleznete doporučené kroky pro koordinaci peer podpory a správu příchozích případů.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => {
                    setActiveTab('tickets');
                    setTicketView('triage');
                  }}
                  className="p-4 rounded-2xl border border-amber-200 bg-amber-50/50 hover:bg-amber-50 text-left transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <Inbox className="w-4 h-4 text-amber-600" />
                      Fronta Triage ({stats.unassignedTriage})
                    </span>
                    <ArrowRight className="w-4 h-4 text-amber-600 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="text-[11px] text-amber-800/80">
                    Převezměte nepřiřazený klientský požadavek k okamžitému řešení.
                  </p>
                </button>

                <button
                  onClick={() => setActiveTab('moderation')}
                  className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 text-left transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-bold text-emerald-900">Moderace ({stats.pendingSubjects + stats.pendingReviews})</span>
                    <ArrowRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="text-sm text-emerald-800/80">Navržené instituce a recenze čekající na posouzení.</p>
                </button>
                <button
                  onClick={() => {
                    setActiveTab('tickets');
                    setTicketView('my');
                  }}
                  className="p-4 rounded-2xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 text-left transition-all group cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-blue-600" />
                      Moje aktivní tikety ({stats.myAssigned})
                    </span>
                    <ArrowRight className="w-4 h-4 text-blue-600 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <p className="text-[11px] text-blue-800/80">
                    Zkontrolujte své rozpracované případy a odpovězte rodičům v tísni.
                  </p>
                </button>
              </div>
            </div>

            {/* Security Isolation Protocol Card */}
            <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-blue-500/20 text-blue-300 flex items-center justify-center mb-3 border border-blue-400/30">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-white mb-1.5">
                  Bezpečnostní protokol izolace spisů
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Týmová role neposkytuje plošný přístup k osobním spisům (Case) ani citlivým rodinným dokumentům. Všechny operace jsou striktně auditovány v souladu s GDPR.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-800 text-[11px] text-slate-400 font-mono">
                Least Privilege • Fail-Closed RBAC
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
