import React from 'react';
import { Plus, RefreshCw } from 'lucide-react';
import type { ProjectTaskStatus, ProjectTaskPriority, ProjectTaskCategory } from '../../../types/projectControl';
import type { ContentProjectState } from './useContentProjectCenter';

type Props = Pick<ContentProjectState, 'isCreateModalOpen' | 'setIsCreateModalOpen' | 'handleCreateTask' | 'newTaskTitle' | 'setNewTaskTitle' | 'newTaskDesc' | 'setNewTaskDesc' | 'newTaskStatus' | 'setNewTaskStatus' | 'newTaskPriority' | 'setNewTaskPriority' | 'newTaskCategory' | 'setNewTaskCategory' | 'newTaskAssignee' | 'setNewTaskAssignee' | 'newTaskNotes' | 'setNewTaskNotes' | 'isSubmitting'>;

export const CreateTaskModal: React.FC<Props> = ({ isCreateModalOpen, setIsCreateModalOpen, handleCreateTask, newTaskTitle, setNewTaskTitle, newTaskDesc, setNewTaskDesc, newTaskStatus, setNewTaskStatus, newTaskPriority, setNewTaskPriority, newTaskCategory, setNewTaskCategory, newTaskAssignee, setNewTaskAssignee, newTaskNotes, setNewTaskNotes, isSubmitting }) => {
  return (
    <>
      {/* CREATE TASK MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-900" />
                Nový úkol / nápad do backlogu
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="mt-4 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Název úkolu / nápadu *</label>
                <input
                  type="text"
                  required
                  placeholder="Např. Přidání kalkulačky výživného pro zletilé děti"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-900 text-xs"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Podrobný popis</label>
                <textarea
                  rows={3}
                  placeholder="Popis funkčnosti, zdroje, požadavky..."
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-900 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Výchozí stav</label>
                  <select
                    value={newTaskStatus}
                    onChange={(e) => setNewTaskStatus(e.target.value as ProjectTaskStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <option value="IDEA">🟣 NÁPAD</option>
                    <option value="PLANNED">🔵 PLÁNOVÁNO</option>
                    <option value="IN_PROGRESS">🟡 ROZPRACOVÁNO</option>
                    <option value="DONE">🟢 HOTOVO</option>
                    <option value="BLOCKED">🔴 BLOKOVÁNO</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Priorita</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as ProjectTaskPriority)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <option value="P0_CRITICAL">P0 Kritická</option>
                    <option value="P1_HIGH">P1 Vysoká</option>
                    <option value="P2_MEDIUM">P2 Střední</option>
                    <option value="P3_LOW">P3 Nízká</option>
                    <option value="INFO">INFO</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kategorie</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as ProjectTaskCategory)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  >
                    <option value="CONTENT">Obsah & CMS</option>
                    <option value="LEGAL">Právo & Judikatura</option>
                    <option value="CALCULATOR">Kalkulačky</option>
                    <option value="OSPOD_MAP">OSPOD & Mapa</option>
                    <option value="USER_PORTAL">Klientský portál</option>
                    <option value="COMMUNITY">Komunita</option>
                    <option value="SECURITY">Bezpečnost</option>
                    <option value="DEVOPS">DevSecOps</option>
                    <option value="UX">UX & Design</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Přiřazená osoba / tým</label>
                  <input
                    type="text"
                    placeholder="Např. Právní redakce"
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-900 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Interní poznámka</label>
                <input
                  type="text"
                  placeholder="Interní kontext, deadline, odkaz na audit..."
                  value={newTaskNotes}
                  onChange={(e) => setNewTaskNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-900 text-xs"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-blue-900 text-white font-bold hover:bg-blue-800 shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  Uložit do backlogu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
