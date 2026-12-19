import React from 'react';
import { Briefcase } from 'lucide-react';
import { CaseOverviewTab } from '../../components/case/CaseOverviewTab';
import { CaseChildrenTab } from '../../components/case/CaseChildrenTab';
import { CaseCalendarTab } from '../../components/case/CaseCalendarTab';
import { CaseDocumentsTab } from '../../components/case/CaseDocumentsTab';
import { CaseEventsTab } from '../../components/case/CaseEventsTab';
import { CaseProceedingsTab } from '../../components/case/CaseProceedingsTab';
import { CaseTasksTab } from '../../components/case/CaseTasksTab';
import { CaseNotesTab } from '../../components/case/CaseNotesTab';
import { CaseEvidenceTab } from '../../components/case/CaseEvidenceTab';
import { CaseTimelineTab } from '../../components/case/CaseTimelineTab';
import { CaseSecurityTab } from '../../components/case/CaseSecurityTab';
import { OfflineVaultSyncTab } from '../../components/case/OfflineVaultSyncTab';
import { CareHubTab } from '../../components/case/care/CareHubTab';
import type { CaseTabKey } from './types';
import { CaseRelatedLinks } from './CaseRelatedLinks';
import type { useMyCasePage } from './useMyCasePage';

type MyCasePageState = ReturnType<typeof useMyCasePage>;

type MyCaseTabContentProps = Pick<
  MyCasePageState,
  | 'activeCase'
  | 'activeTab'
  | 'setActiveTab'
  | 'setIsCreatingCase'
  | 'setIsJudgmentImportOpen'
  | 'loadCases'
  | 'offlineSync'
  | 'handleUpdateCase'
  | 'handleAddChild'
  | 'handleUpdateChild'
  | 'handleDeleteChild'
  | 'handleAddEvent'
  | 'handleDeleteEvent'
  | 'handleUploadDoc'
  | 'handleDeleteDoc'
  | 'handleAddParticipant'
  | 'handleUpdateParticipant'
  | 'handleDeleteParticipant'
  | 'handleAddTask'
  | 'handleUpdateTask'
  | 'handleDeleteTask'
  | 'handleAddDeadline'
  | 'handleToggleDeadline'
  | 'handleDeleteDeadline'
  | 'handleAddNote'
  | 'handleUpdateNote'
  | 'handleDeleteNote'
  | 'handleAddEvidence'
  | 'handleDeleteEvidence'
  | 'handleAddCareArrangement'
> & { onNavigate?: (path: string) => void };

export const MyCaseTabContent: React.FC<MyCaseTabContentProps> = ({
  activeCase,
  activeTab,
  setActiveTab,
  setIsCreatingCase,
  setIsJudgmentImportOpen,
  loadCases,
  offlineSync,
  handleUpdateCase,
  handleAddChild,
  handleUpdateChild,
  handleDeleteChild,
  handleAddEvent,
  handleDeleteEvent,
  handleUploadDoc,
  handleDeleteDoc,
  handleAddParticipant,
  handleUpdateParticipant,
  handleDeleteParticipant,
  handleAddTask,
  handleUpdateTask,
  handleDeleteTask,
  handleAddDeadline,
  handleToggleDeadline,
  handleDeleteDeadline,
  handleAddNote,
  handleUpdateNote,
  handleDeleteNote,
  handleAddEvidence,
  handleDeleteEvidence,
  handleAddCareArrangement,
  onNavigate,
}) => {
  return (
    <>
    {/* Tab Content */}
    {activeCase ? (
      <div>
        {activeTab === 'overview' && (
          <CaseOverviewTab
            activeCase={activeCase}
            onTabChange={setActiveTab}
            onOpenNewEvent={() => setActiveTab('events')}
            onOpenNewTask={() => setActiveTab('tasks')}
            onOpenNewDoc={() => setActiveTab('documents')}
            onOpenNewDeadline={() => setActiveTab('tasks')}
            onOpenJudgmentImport={() => setIsJudgmentImportOpen(true)}
          />
        )}

        {activeTab === 'care' && (
          <CareHubTab
            activeCase={activeCase}
            onRefreshCase={loadCases}
          />
        )}

        {activeTab === 'children' && (
          <CaseChildrenTab
            activeCase={activeCase}
            onAddChild={handleAddChild}
            onUpdateChild={handleUpdateChild}
            onDeleteChild={handleDeleteChild}
          />
        )}

        {activeTab === 'calendar' && (
          <CaseCalendarTab
            activeCase={activeCase}
            onAddEvent={handleAddEvent}
            onDeleteEvent={handleDeleteEvent}
            onRefreshCase={loadCases}
          />
        )}

        {activeTab === 'documents' && (
          <CaseDocumentsTab
            activeCase={activeCase}
            onUploadDoc={handleUploadDoc}
            onDeleteDoc={handleDeleteDoc}
          />
        )}

        {activeTab === 'events' && (
          <CaseEventsTab
            activeCase={activeCase}
            onAddEvent={handleAddEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        )}

        {activeTab === 'proceedings' && (
          <CaseProceedingsTab
            activeCase={activeCase}
            onUpdateCase={handleUpdateCase}
            onAddParticipant={handleAddParticipant}
            onUpdateParticipant={handleUpdateParticipant}
            onDeleteParticipant={handleDeleteParticipant}
            onAddCareArrangement={handleAddCareArrangement}
          />
        )}

        {activeTab === 'tasks' && (
          <CaseTasksTab
            activeCase={activeCase}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onAddDeadline={handleAddDeadline}
            onToggleDeadline={handleToggleDeadline}
            onDeleteDeadline={handleDeleteDeadline}
          />
        )}

        {activeTab === 'notes' && (
          <CaseNotesTab
            activeCase={activeCase}
            onAddNote={handleAddNote}
            onUpdateNote={handleUpdateNote}
            onDeleteNote={handleDeleteNote}
          />
        )}

        {activeTab === 'evidence' && (
          <CaseEvidenceTab
            activeCase={activeCase}
            onAddEvidence={handleAddEvidence}
            onDeleteEvidence={handleDeleteEvidence}
          />
        )}

        {activeTab === 'timeline' && <CaseTimelineTab activeCase={activeCase} />}

        {activeTab === 'security' && <CaseSecurityTab activeCase={activeCase} />}

        {activeTab === 'offline-sync' && (
          <OfflineVaultSyncTab activeCase={activeCase} syncHook={offlineSync} />
        )}
        <div className="mt-6">
          <CaseRelatedLinks activeTab={activeTab} onNavigate={onNavigate} />
        </div>
      </div>
    ) : (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3">
        <Briefcase className="w-12 h-12 text-slate-300 mx-auto" />
        <h3 className="text-base font-bold text-slate-800">Zatím nemáte založený žádný spis</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Založte svůj první případ pro evidenci dětí, soudních stání, zpráv OSPOD a důkazních materiálů.
        </p>
        <button
          onClick={() => setIsCreatingCase(true)}
          className="mt-2 px-5 py-2.5 rounded-xl bg-blue-900 text-white font-bold text-xs hover:bg-blue-800 cursor-pointer"
        >
          Založit první spis
        </button>
      </div>
    )}
    </>
  );
};
