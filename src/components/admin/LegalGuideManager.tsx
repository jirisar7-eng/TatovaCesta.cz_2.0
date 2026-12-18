import React from 'react';
import { useLegalGuideManager } from './legalGuide/useLegalGuideManager';
import { LegalGuideListSection } from './legalGuide/LegalGuideListSection';
import { LegalGuideEditModal } from './legalGuide/LegalGuideEditModal';
import { LegalGuidePreviewModal } from './legalGuide/LegalGuidePreviewModal';

export const LegalGuideManager: React.FC = () => {
  const c = useLegalGuideManager();
  return (
    <div className="space-y-6" id="legal-guide-manager">
      <LegalGuideListSection c={c} />
      <LegalGuideEditModal c={c} />
      <LegalGuidePreviewModal c={c} />
    </div>
  );
};
