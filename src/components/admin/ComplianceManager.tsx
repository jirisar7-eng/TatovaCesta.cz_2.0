import React from 'react';
import { useComplianceManager } from './compliance/useComplianceManager';
import { ComplianceHeader } from './compliance/ComplianceHeader';
import { ComplianceDocsTab } from './compliance/ComplianceDocsTab';
import { ComplianceVersionsTab } from './compliance/ComplianceVersionsTab';
import { ComplianceDraftsTab } from './compliance/ComplianceDraftsTab';
import { ComplianceConsentsTab } from './compliance/ComplianceConsentsTab';
import { ComplianceAuditTab } from './compliance/ComplianceAuditTab';
import { ComplianceSettingsTab } from './compliance/ComplianceSettingsTab';
import { ComplianceNewDocModal } from './compliance/ComplianceNewDocModal';
import { ComplianceNewVersionModal } from './compliance/ComplianceNewVersionModal';
import { ComplianceInspectVersionModal } from './compliance/ComplianceInspectVersionModal';

export const ComplianceManager: React.FC = () => {
  const c = useComplianceManager();

  return (
    <div className="space-y-6">
      <ComplianceHeader c={c} />
      <ComplianceDocsTab c={c} />
      <ComplianceVersionsTab c={c} />
      <ComplianceDraftsTab c={c} />
      <ComplianceConsentsTab c={c} />
      <ComplianceAuditTab c={c} />
      <ComplianceSettingsTab c={c} />
      <ComplianceNewDocModal c={c} />
      <ComplianceNewVersionModal c={c} />
      <ComplianceInspectVersionModal c={c} />
    </div>
  );
};
