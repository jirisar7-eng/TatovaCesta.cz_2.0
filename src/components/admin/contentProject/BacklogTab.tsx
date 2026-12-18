import React from 'react';
import { Lightbulb, Plus, Search, Trash2 } from 'lucide-react';
import type { ProjectTaskStatus } from '../../../types/projectControl';
import { getStatusBadge, getPriorityBadge } from './badges';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'activeSubTab' | 'searchQuery' | 'setSearchQuery' | 'selectedStatus' | 'setSelectedStatus' | 'selectedPriority' | 'setSelectedPriority' | 'setIsCreateModalOpen' | 'filteredTasks' | 'handleUpdateStatus' | 'handleDeleteTask'>;

export const BacklogTab: React.FC<Props> = ({ activeSubTab, searchQuery, setSearchQuery, selectedStatus, setSelectedStatus, selectedPriority, setSelectedPriority, setIsCreateModalOpen, filteredTasks, handleUpdateStatus, handleDeleteTask }) => {
  return (
    <>
      {/* SUB-TAB 5: NÁPADY & BACKLOG */}
      {activeSubTab === 'backlog' && (
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Hledat úkol, nápad..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-900"
                />
              </div>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-900"
              >
                <option value="ALL">Všechny stavy</option>
                <option value="DONE">HOTOVO</option>
                <option value="IN_PROGRESS">ROZPRACOVÁNO</option>
                <option value="PLANNED">PLÁNOVÁNO</option>
                <option value="IDEA">NÁPAD</option>
                <option value="BLOCKED">BLOKOVÁNO</option>
                <option value="ARCHIVED">ARCHIV</option>
              </select>

              <select
                value={selectedPriority}
                onChange={(e) => setSelectedPriority(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-900"
              >
                <option value="ALL">Všechny priority</option>
                <option value="P0_CRITICAL">P0 Kritická</option>
                <option value="P1_HIGH">P1 Vysoká</option>
                <option value="P2_MEDIUM">P2 Střední</option>
                <option value="P3_LOW">P3 Nízká</option>
              </select>
            </div>

            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer self-stretch md:self-auto justify-center"
            >
              <Plus className="w-4 h-4" />
              Přidat položku
            </button>
          </div>

          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 text-slate-500">
                <Lightbulb className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-bold text-slate-700">Žádné úkoly neodpovídají zadanému filtru.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedStatus('ALL');
                    setSelectedPriority('ALL');
                  }}
                  className="mt-3 text-xs text-blue-900 font-bold hover:underline cursor-pointer"
                >
                  Resetovat filtry
                </button>
              </div>
            ) : (
              filteredTasks.map((task) => {
                const sBadge = getStatusBadge(task.status);
                const pBadge = getPriorityBadge(task.priority);
                return (
                  <div
                    key={task.id}
                    className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs hover:border-blue-900/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {task.ticketNumber && (
                          <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                            #{task.ticketNumber}
                          </span>
                        )}
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${pBadge.color}`}>
                          {pBadge.label}
                        </span>
                        <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {task.category}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Přiřazeno: <strong>{task.assignedToName || 'Nepřiřazeno'}</strong>
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900">{task.title}</h4>
                      {task.description && (
                        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                          {task.description}
                        </p>
                      )}
                      {task.notes && (
                        <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-100 italic">
                          Poznámka: {task.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
                      <select
                        value={task.status}
                        onChange={(e) => handleUpdateStatus(task.id, e.target.value as ProjectTaskStatus)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border cursor-pointer focus:outline-none ${sBadge.bg}`}
                      >
                        <option value="DONE">🟢 HOTOVO</option>
                        <option value="IN_PROGRESS">🟡 ROZPRACOVÁNO</option>
                        <option value="PLANNED">🔵 PLÁNOVÁNO</option>
                        <option value="IDEA">🟣 NÁPAD</option>
                        <option value="BLOCKED">🔴 BLOKOVÁNO</option>
                        <option value="ARCHIVED">⚪ ARCHIV</option>
                      </select>

                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Odstranit úkol"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </>
  );
};
