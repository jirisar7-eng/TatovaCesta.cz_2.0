import React from 'react';
import { useSubjektManager } from './subjekty/useSubjektManager';
import { SubjektListSection } from './subjekty/SubjektListSection';
import { SubjektEditModal } from './subjekty/SubjektEditModal';
import { SubjektDetailModal } from './subjekty/SubjektDetailModal';
import { SubjektModerationModals } from './subjekty/SubjektModerationModals';

export const SubjektManager: React.FC = () => {
  const c = useSubjektManager();

  return (
    <div className="space-y-6">
      <SubjektListSection c={c} />
      <SubjektEditModal c={c} />
      <SubjektDetailModal c={c} />
      <SubjektModerationModals c={c} />
    </div>
  );
};
