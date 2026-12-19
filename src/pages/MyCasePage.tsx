import React from 'react';
import { AlertCircle } from 'lucide-react';
import { CareJudgmentImportModal } from '../components/case/care/CareJudgmentImportModal';
import { CreateCaseForm } from './myCase/CreateCaseForm';
import { MyCaseHeader } from './myCase/MyCaseHeader';
import { MyCaseLoginGate } from './myCase/MyCaseLoginGate';
import { MyCaseTabContent } from './myCase/MyCaseTabContent';
import { MyCaseTabsNav } from './myCase/MyCaseTabsNav';
import { useMyCasePage } from './myCase/useMyCasePage';

export type { CaseTabKey } from './myCase/types';

interface MyCasePageProps {
  onNavigate?: (path: string) => void;
}

export const MyCasePage: React.FC<MyCasePageProps> = ({ onNavigate }) => {
  const {
    currentUser,
    offlineSync,
    activeTab,
    setActiveTab,
    cases,
    activeCase,
    setActiveCase,
    loading,
    error,
    isCreatingCase,
    setIsCreatingCase,
    isJudgmentImportOpen,
    setIsJudgmentImportOpen,
    newCaseTitle,
    setNewCaseTitle,
    newCaseNumber,
    setNewCaseNumber,
    newCourt,
    setNewCourt,
    newCareType,
    setNewCareType,
    loadCases,
    handleCreateCase,
    handleCreateFictionalCase,
    handleDeleteCase,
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
  } = useMyCasePage();

  if (!currentUser) {
    return <MyCaseLoginGate onNavigate={onNavigate} />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <MyCaseHeader
        currentUser={currentUser}
        activeCase={activeCase}
        cases={cases}
        setActiveCase={setActiveCase}
        offlineSync={offlineSync}
        setActiveTab={setActiveTab}
        setIsCreatingCase={setIsCreatingCase}
        loadCases={loadCases}
        loading={loading}
        handleCreateFictionalCase={handleCreateFictionalCase}
        handleDeleteCase={handleDeleteCase}
      />

      {/* Case Creation Modal */}
      {isCreatingCase && (
        <CreateCaseForm
          handleCreateCase={handleCreateCase}
          setIsCreatingCase={setIsCreatingCase}
          newCaseTitle={newCaseTitle}
          setNewCaseTitle={setNewCaseTitle}
          newCaseNumber={newCaseNumber}
          setNewCaseNumber={setNewCaseNumber}
          newCourt={newCourt}
          setNewCourt={setNewCourt}
          newCareType={newCareType}
          setNewCareType={setNewCareType}
        />
      )}

      <MyCaseTabsNav
        activeCase={activeCase}
        offlineSync={offlineSync}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Error display */}
      {error && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{error} Data se nenačetla ze serveru, zkuste obnovit stránku.</span>
        </div>
      )}

      <MyCaseTabContent
        activeCase={activeCase}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setIsCreatingCase={setIsCreatingCase}
        setIsJudgmentImportOpen={setIsJudgmentImportOpen}
        loadCases={loadCases}
        offlineSync={offlineSync}
        handleUpdateCase={handleUpdateCase}
        handleAddChild={handleAddChild}
        handleUpdateChild={handleUpdateChild}
        handleDeleteChild={handleDeleteChild}
        handleAddEvent={handleAddEvent}
        handleDeleteEvent={handleDeleteEvent}
        handleUploadDoc={handleUploadDoc}
        handleDeleteDoc={handleDeleteDoc}
        handleAddParticipant={handleAddParticipant}
        handleUpdateParticipant={handleUpdateParticipant}
        handleDeleteParticipant={handleDeleteParticipant}
        handleAddTask={handleAddTask}
        handleUpdateTask={handleUpdateTask}
        handleDeleteTask={handleDeleteTask}
        handleAddDeadline={handleAddDeadline}
        handleToggleDeadline={handleToggleDeadline}
        handleDeleteDeadline={handleDeleteDeadline}
        handleAddNote={handleAddNote}
        handleUpdateNote={handleUpdateNote}
        handleDeleteNote={handleDeleteNote}
        handleAddEvidence={handleAddEvidence}
        handleDeleteEvidence={handleDeleteEvidence}
        handleAddCareArrangement={handleAddCareArrangement}
        onNavigate={onNavigate}
      />

      {activeCase && (
        <CareJudgmentImportModal
          isOpen={isJudgmentImportOpen}
          onClose={() => setIsJudgmentImportOpen(false)}
          caseId={activeCase.id}
          childrenList={activeCase.children || []}
          onImportPlan={loadCases}
        />
      )}
    </div>
  );
};
