import React from 'react';
import { useContentProjectCenter } from './contentProject/useContentProjectCenter';
import { HeaderSection } from './contentProject/HeaderSection';
import { SubTabsNav } from './contentProject/SubTabsNav';
import { OverviewTab } from './contentProject/OverviewTab';
import { ContentTab } from './contentProject/ContentTab';
import { ComparisonTab } from './contentProject/ComparisonTab';
import { RecommendationsTab } from './contentProject/RecommendationsTab';
import { BacklogTab } from './contentProject/BacklogTab';
import { RoadmapTab } from './contentProject/RoadmapTab';
import { CreateTaskModal } from './contentProject/CreateTaskModal';

interface ContentProjectCenterProps {
  onNavigate?: (path: string) => void;
}

export const ContentProjectCenter: React.FC<ContentProjectCenterProps> = ({ onNavigate }) => {
  const state = useContentProjectCenter();

  return (
    <div className="space-y-6">
      <HeaderSection {...state} />
      <SubTabsNav {...state} />
      <OverviewTab {...state} />
      <ContentTab {...state} onNavigate={onNavigate} />
      <ComparisonTab {...state} />
      <RecommendationsTab {...state} />
      <BacklogTab {...state} />
      <RoadmapTab {...state} />
      <CreateTaskModal {...state} />
    </div>
  );
};
