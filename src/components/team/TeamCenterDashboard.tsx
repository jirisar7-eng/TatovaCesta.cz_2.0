import React from 'react';
import { useTeamCenterDashboard } from './dashboard/useTeamCenterDashboard';
import { DashboardHeader } from './dashboard/DashboardHeader';
import { OverviewTab } from './dashboard/OverviewTab';
import { TicketsTab } from './dashboard/TicketsTab';
import { TicketDetail } from './dashboard/TicketDetail';
import { VolunteersTab } from './dashboard/VolunteersTab';
import { KnowledgeTab } from './dashboard/KnowledgeTab';
import { AssignModal } from './dashboard/AssignModal';
import { ModerationTab } from './dashboard/ModerationTab';

interface TeamCenterDashboardProps {
  onNavigate?: (path: string) => void;
  isEmbedded?: boolean;
}

export const TeamCenterDashboard: React.FC<TeamCenterDashboardProps> = ({
  onNavigate,
  isEmbedded = false,
}) => {
  const dashboard = useTeamCenterDashboard();

  return (
    <div className={`space-y-6 ${!isEmbedded ? 'max-w-7xl mx-auto px-4 py-8' : ''}`}>
      <DashboardHeader {...dashboard} />
      {dashboard.loadError && <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">{dashboard.loadError}</div>}
      {dashboard.actionMessage && <div role="status" className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-sm font-medium">{dashboard.actionMessage}</div>}
      <OverviewTab {...dashboard} />
      <TicketsTab {...dashboard} />
      <TicketDetail {...dashboard} />
      <ModerationTab {...dashboard} />
      <VolunteersTab {...dashboard} />
      <KnowledgeTab {...dashboard} />
      <AssignModal {...dashboard} />
    </div>
  );
};

export default TeamCenterDashboard;
