import React from 'react';
import { SeoHead } from './SeoHead';
import { useCareHubPublicLanding } from './careHub/useCareHubPublicLanding';
import { CareHubIntroSections } from './careHub/CareHubIntroSections';
import { CareHubNewbornSection } from './careHub/CareHubNewbornSection';
import { CareHubCareSetupSections } from './careHub/CareHubCareSetupSections';
import { CareHubGuidanceSections } from './careHub/CareHubGuidanceSections';
import { CareHubPlanSections } from './careHub/CareHubPlanSections';
import { CareHubClosingSections } from './careHub/CareHubClosingSections';

interface CareHubPublicLandingViewProps {
  onNavigate?: (path: string) => void;
}

export const CareHubPublicLandingView: React.FC<CareHubPublicLandingViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    selectedModel,
    setSelectedModel,
    checklist,
    toggleCheckitem,
    navigateTo,
    handleCtaClick,
    handlePrint,
    scrollToSection,
    currentStats,
    checklistItems,
  } = useCareHubPublicLanding(onNavigate);

  return (
    <div className="space-y-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-300">
      <SeoHead
        title="Péče o novorozence a malé děti • Care Hub • Táta má právo"
        description="Praktický průvodce péčí, předáváním dítěte a spoluprací rodičů. Edukační metodika pro novorozence, kojence, předškoláky a školní děti, modely péče, praktický checklist a zdroje."
        canonicalPath="/pece"
      />

      <CareHubIntroSections
        currentUser={currentUser}
        navigateTo={navigateTo}
        handleCtaClick={handleCtaClick}
        handlePrint={handlePrint}
        scrollToSection={scrollToSection}
      />
      <CareHubNewbornSection />
      <CareHubCareSetupSections
        selectedModel={selectedModel}
        setSelectedModel={setSelectedModel}
        currentStats={currentStats}
      />
      <CareHubGuidanceSections navigateTo={navigateTo} />
      <CareHubPlanSections
        checklist={checklist}
        checklistItems={checklistItems}
        toggleCheckitem={toggleCheckitem}
      />
      <CareHubClosingSections
        currentUser={currentUser}
        navigateTo={navigateTo}
        handleCtaClick={handleCtaClick}
      />
    </div>
  );
};
