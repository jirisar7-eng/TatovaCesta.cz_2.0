import React from 'react';
import {
  Users,
} from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';
import { teamRoleLabel } from './types';

type VolunteersTabProps = Pick<TeamCenterDashboardState, 'activeTab' | 'volunteers'>;

export const VolunteersTab: React.FC<VolunteersTabProps> = ({ activeTab, volunteers }) => {
  return (
    <>
      {/* ---------------------------------------------------- */}
      {/* 3. VOLUNTEERS HUB TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'volunteers' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-600" />
                Tým projektu
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Autor a majitel, administrátoři, mentoři a dobrovolníci včetně aktuálního vytížení.
              </p>
            </div>
          </div>

          {volunteers.length === 0 && <p className="text-sm text-slate-500">Seznam týmu je prázdný nebo se nepodařil načíst.</p>}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {volunteers.map((v) => (
              <div
                key={v.id}
                className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-black text-sm flex items-center justify-center border border-blue-200">
                    {v.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 truncate">{v.name}</h3>
                    <span className="text-sm font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                      {teamRoleLabel(v.role)}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                  <span>Aktivní tikety v péči:</span>
                  <strong className="text-blue-700 font-bold">{v._count?.assignedTickets || 0}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
