import React from 'react';
import { useQADashboard } from './useQADashboard';
import { QAHeader } from './QAHeader';
import { QADashboardTab } from './QADashboardTab';
import { QARegistryTab } from './QARegistryTab';
import { QARunsTab } from './QARunsTab';
import { QAFindingsTab } from './QAFindingsTab';
import { QAAiTab } from './QAAiTab';
import { QACopilotTab } from './QACopilotTab';

interface QADashboardProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export const QADashboard: React.FC<QADashboardProps> = ({ currentPath, onNavigate }) => {
  const qa = useQADashboard(currentPath, onNavigate);
  const { activeTab } = qa;

  return (
    <div className="space-y-6">
      <QAHeader qa={qa} />

      {/* TAB 1: OVERVIEW DASHBOARD */}
      {activeTab === 'dashboard' && <QADashboardTab qa={qa} />}

      {/* TAB: REGISTRY & DEPENDENCY GRAPH */}
      {activeTab === 'registry' && <QARegistryTab qa={qa} />}

      {/* TAB 2: HISTORY & COMPARISON */}
      {activeTab === 'runs' && <QARunsTab qa={qa} />}

      {/* TAB 3: FINDINGS MANAGER */}
      {activeTab === 'findings' && <QAFindingsTab qa={qa} />}

      {/* TAB 4: AI AUDIT ANALYST */}
      {activeTab === 'ai' && <QAAiTab qa={qa} />}

      {/* TAB 5: SYNTHESIS ADMIN COPILOT */}
      {activeTab === 'copilot' && <QACopilotTab qa={qa} />}
    </div>
  );
};
