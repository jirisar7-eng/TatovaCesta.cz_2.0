import React from 'react';
import { SeoHead } from './SeoHead';
import { useStateLaws } from './stateLaws/useStateLaws';
import { ServiceUnavailableView, StateLawsLoading } from './stateLaws/StateLawsStatus';
import { StateLawsTopSection } from './stateLaws/StateLawsTopSection';
import { LegislativeBillsView } from './stateLaws/LegislativeBillsView';
import { LawsListView } from './stateLaws/LawsListView';
import { LawDetailView } from './stateLaws/LawDetailView';
import { BottomCrossLinksBanner } from './stateLaws/BottomCrossLinksBanner';

interface StateLawsViewProps {
  onNavigate?: (path: string) => void;
}

export const StateLawsView: React.FC<StateLawsViewProps> = ({ onNavigate }) => {
  const stateLaws = useStateLaws();
  const { activePortalTab, errorStatus, laws, loading, selectedLaw } = stateLaws;

  // 1. Error Page (HTTP 503 State)
  if (errorStatus === 503) {
    return <ServiceUnavailableView />;
  }

  // 2. Loading State
  if (loading && laws.length === 0) {
    return <StateLawsLoading />;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SeoHead
        title="Opatrovnická e-Sbírka & e-Legislativa • Táta má právo"
        description="Plně integrované znění a kompletní historie rodinného práva ze systému e-Sbírka a e-Legislativa Ministerstva vnitra ČR."
        canonicalPath="/state-laws"
      />

      <StateLawsTopSection stateLaws={stateLaws} />

      {/* Primary Layout Switcher */}
      {!selectedLaw ? (
        activePortalTab === 'bills' ? (
          <LegislativeBillsView stateLaws={stateLaws} />
        ) : (
          <LawsListView stateLaws={stateLaws} />
        )
      ) : (
        <LawDetailView stateLaws={stateLaws} selectedLaw={selectedLaw} />
      )}

      <BottomCrossLinksBanner onNavigate={onNavigate} />
    </div>
  );
};
