import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { JudgmentImportModal } from '../../components/coparent/JudgmentImportModal';
import { InviteModal } from '../../components/coparent/InviteModal';
import { AuditPrintView } from '../../components/coparent/AuditPrintView';
import { useCoParent } from './coparent/useCoParent';
import { CoParentHeader } from './coparent/CoParentHeader';
import { OverviewSection } from './coparent/OverviewSection';
import { ChildrenCalendarSection } from './coparent/ChildrenCalendarSection';
import { AgreementsMessagesSection } from './coparent/AgreementsMessagesSection';
import { HandoversSection } from './coparent/HandoversSection';
import { ExpensesSection } from './coparent/ExpensesSection';
import { DocumentsItemsDailySection } from './coparent/DocumentsItemsDailySection';
import { RequestsStatsExportSection } from './coparent/RequestsStatsExportSection';
import { SettingsSection } from './coparent/SettingsSection';

interface CoParentPageProps {
  onNavigate?: (path: string) => void;
}

export const CoParentPage: React.FC<CoParentPageProps> = ({ onNavigate }) => {
  const cp = useCoParent();
  const {
    loading, error, setError, fetchCoParentData, space,
    showInviteModal, setShowInviteModal, showJudgmentModal, setShowJudgmentModal,
    fetchMembers, isPrintingAudit, setIsPrintingAudit,
    auditDataForPrint, setAuditDataForPrint,
  } = cp;

  if (loading) {
    return (
      <div className="py-24 text-center space-y-4">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-blue-900 mb-2" />
        <p className="text-sm font-bold text-slate-800">Načítám Spolurodičovský Hub...</p>
        <p className="text-xs text-slate-500">Probíhá inicializace databázového prostoru.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-20 max-w-xl mx-auto text-center px-4">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-slate-900 mb-2">Chyba při načítání</h2>
        <p className="text-sm text-slate-600 mb-6">{error}</p>
        <div className="flex gap-4 justify-center">
          <button 
            onClick={() => fetchCoParentData()}
            className="px-4 py-2 bg-blue-900 text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Zkusit znovu
          </button>
          <button 
            onClick={() => { setError(null); /* ruční vytvoření logic */ }}
            className="px-4 py-2 bg-white text-blue-900 border border-blue-900 rounded-xl text-xs font-bold cursor-pointer hover:bg-slate-50"
          >
            Založit prostor ručně
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <CoParentHeader cp={cp} />
      <OverviewSection cp={cp} />
      <ChildrenCalendarSection cp={cp} />
      <AgreementsMessagesSection cp={cp} />
      <HandoversSection cp={cp} onNavigate={onNavigate} />
      <ExpensesSection cp={cp} />
      <DocumentsItemsDailySection cp={cp} />
      <RequestsStatsExportSection cp={cp} />
      <SettingsSection cp={cp} />

      {/* INVITE MODAL */}
      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        spaceId={space?.id}
        onOpenJudgmentImport={() => {
          setShowInviteModal(false);
          setShowJudgmentModal(true);
        }}
        onSuccess={() => {
          fetchMembers();
          fetchCoParentData();
        }}
      />

      {/* Judgment Import Modal */}
      <JudgmentImportModal
        spaceId={space?.id}
        isOpen={showJudgmentModal}
        onClose={() => setShowJudgmentModal(false)}
        onSuccess={() => {
          fetchCoParentData();
        }}
      />

      {isPrintingAudit && auditDataForPrint && (
        <AuditPrintView 
          auditData={auditDataForPrint} 
          onClose={() => {
            setIsPrintingAudit(false);
            setAuditDataForPrint(null);
          }} 
        />
      )}
    </div>
  );
};
