import React from 'react';
import { useQADashboard } from './useQADashboard';
import { QAHeader } from './QAHeader';
import { QADashboardTab } from './QADashboardTab';
import { QARegistryTab } from './QARegistryTab';
import { QARunsTab } from './QARunsTab';
import { QAFindingsTab } from './QAFindingsTab';
import { QASofieTab } from './QASofieTab';

interface QADashboardProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

// Pět stránek, každá jedno téma: Přehled / Nálezy / Registr / Historie /
// Sofie a AI analýza (sloučené, dřív dvě záložky s duplicitní telemetrií).
export const QADashboard: React.FC<QADashboardProps> = ({ currentPath, onNavigate }) => {
  const qa = useQADashboard(currentPath, onNavigate);
  return (
    <div className="space-y-6">
      <QAHeader qa={qa} />
      {qa.activeTab === 'dashboard' && <QADashboardTab qa={qa} />}
      {qa.activeTab === 'findings' && <QAFindingsTab qa={qa} />}
      {qa.activeTab === 'registry' && <QARegistryTab qa={qa} />}
      {qa.activeTab === 'runs' && <QARunsTab qa={qa} />}
      {qa.activeTab === 'sofie' && <QASofieTab qa={qa} />}
    </div>
  );
};
