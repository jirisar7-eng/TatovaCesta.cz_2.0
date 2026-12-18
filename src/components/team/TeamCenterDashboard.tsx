import React from 'react';
import { useTeamCenterDashboard } from './dashboard/useTeamCenterDashboard';
import { DashboardHeader } from './dashboard/DashboardHeader';
import { OverviewTab } from './dashboard/OverviewTab';
import { TicketsTab } from './dashboard/TicketsTab';
import { TicketDetail } from './dashboard/TicketDetail';
import { VolunteersTab } from './dashboard/VolunteersTab';
import { KnowledgeTab } from './dashboard/KnowledgeTab';
import { AssignModal } from './dashboard/AssignModal';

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
      <OverviewTab {...dashboard} />
      <TicketsTab {...dashboard} />
      <TicketDetail {...dashboard} />
      <VolunteersTab {...dashboard} />
      <KnowledgeTab {...dashboard} />
      <AssignModal {...dashboard} />
    </div>
  );
};

export default TeamCenterDashboard;
