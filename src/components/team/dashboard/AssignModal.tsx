import React from 'react';
import {
  X,
} from 'lucide-react';
import type { TeamCenterDashboardState } from './useTeamCenterDashboard';
import { teamRoleLabel } from './types';

type AssignModalProps = Pick<TeamCenterDashboardState, 'showAssignModal' | 'selectedTicket' | 'setShowAssignModal' | 'selectedAssigneeId' | 'setSelectedAssigneeId' | 'volunteers' | 'handleAssignTicket' | 'assigning'>;

export const AssignModal: React.FC<AssignModalProps> = ({ showAssignModal, selectedTicket, setShowAssignModal, selectedAssigneeId, setSelectedAssigneeId, volunteers, handleAssignTicket, assigning }) => {
  return (
    <>
      {/* ASSIGN MODAL */}
      {showAssignModal && selectedTicket && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Přiřadit / Přerozdělit tiket</h3>
              <button
                onClick={() => setShowAssignModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Vyberte člena týmu, který převezme odpovědnost za tento klientský požadavek.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 block">Řešitel:</label>
              <select
                value={selectedAssigneeId}
                onChange={(e) => setSelectedAssigneeId(e.target.value)}
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium"
              >
                <option value="">-- Nepřiřazeno (Vrátit do Triage) --</option>
                {volunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({teamRoleLabel(v.role)}) — {v._count?.assignedTickets || 0} aktivních tiketů
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowAssignModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Zrušit
              </button>
              <button
                onClick={handleAssignTicket}
                disabled={assigning}
                className="px-4 py-2 bg-blue-800 hover:bg-blue-900 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
              >
                {assigning ? 'Ukládám...' : 'Potvrdit přiřazení'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
