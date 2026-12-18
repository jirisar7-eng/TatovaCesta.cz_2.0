import React from 'react';
import { useStudyManager } from './study/useStudyManager';
import { StudyListSection } from './study/StudyListSection';
import { StudyEditModal } from './study/StudyEditModal';
import { StudyPreviewModal } from './study/StudyPreviewModal';

export const StudyManager: React.FC = () => {
  const c = useStudyManager();
  return (
    <div className="space-y-6">
      <StudyListSection c={c} />
      <StudyEditModal c={c} />
      <StudyPreviewModal c={c} />
    </div>
  );
};
