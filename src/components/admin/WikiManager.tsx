import React from 'react';
import { useWikiManager } from './wiki/useWikiManager';
import { WikiListSection } from './wiki/WikiListSection';
import { WikiEditModal } from './wiki/WikiEditModal';
import { WikiPreviewModal } from './wiki/WikiPreviewModal';

export const WikiManager: React.FC = () => {
  const c = useWikiManager();
  return (
    <div className="space-y-6" id="wiki-manager">
      <WikiListSection c={c} />
      <WikiEditModal c={c} />
      <WikiPreviewModal c={c} />
    </div>
  );
};
