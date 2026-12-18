import React from 'react';
import { StudyManager } from './StudyManager';
import { WikiManager } from './WikiManager';
import { LegalGuideManager } from './LegalGuideManager';
import { VideoManager } from './VideoManager';
import { QuizManager } from './QuizManager';
import { MementoManager } from './MementoManager';
import { ForumManager } from './ForumManager';
import { useCmsManager } from './cms/useCmsManager';
import { CmsSubtabNav } from './cms/CmsSubtabNav';
import { CmsDashboardTab } from './cms/CmsDashboardTab';
import { CmsPagesTab } from './cms/CmsPagesTab';
import { CmsArticlesTab } from './cms/CmsArticlesTab';
import { CmsCategoriesTab } from './cms/CmsCategoriesTab';
import { CmsFaqsTab } from './cms/CmsFaqsTab';
import { CmsNavTab } from './cms/CmsNavTab';
import { CmsMediaTab } from './cms/CmsMediaTab';
import { CmsPageEditModal } from './cms/CmsPageEditModal';

interface CmsManagerProps {
  onNavigate?: (path: string) => void;
}

export const CmsManager: React.FC<CmsManagerProps> = ({ onNavigate }) => {
  const cms = useCmsManager(onNavigate);
  const { activeSubtab } = cms;

  return (
    <div className="space-y-6">
      {/* Subtab Header Navigation */}
      <CmsSubtabNav cms={cms} />

      {/* 1. DASHBOARD SUBTAB */}
      {activeSubtab === 'dashboard' && <CmsDashboardTab cms={cms} />}

      {/* 2. PAGES & PAGE SECTIONS SUBTAB */}
      {activeSubtab === 'pages' && <CmsPagesTab cms={cms} />}

      {/* 3. ARTICLES SUBTAB */}
      {activeSubtab === 'articles' && <CmsArticlesTab cms={cms} />}

      {/* 4. CATEGORIES SUBTAB */}
      {activeSubtab === 'categories' && <CmsCategoriesTab cms={cms} />}

      {/* 5. FAQS SUBTAB */}
      {activeSubtab === 'faqs' && <CmsFaqsTab cms={cms} />}

      {/* 6. NAVIGATION SUBTAB */}
      {activeSubtab === 'nav' && <CmsNavTab cms={cms} />}

      {/* 7. MEDIA SUBTAB */}
      {activeSubtab === 'media' && <CmsMediaTab cms={cms} />}

      {/* Page Edit Modal */}
      <CmsPageEditModal cms={cms} />
      {/* 8. STUDIES SUBTAB */}
      {activeSubtab === 'studies' && <StudyManager />}
      {/* 9. WIKI SUBTAB */}
      {activeSubtab === 'wiki' && <WikiManager />}
      {/* 10. LEGAL GUIDES SUBTAB */}
      {activeSubtab === 'legal-guides' && <LegalGuideManager />}
      {/* 11. VIDEOS SUBTAB */}
      {activeSubtab === 'videos' && <VideoManager />}
      {/* 12. QUIZZES SUBTAB */}
      {activeSubtab === 'quizzes' && <QuizManager />}
      {/* 13. MEMENTO SUBTAB */}
      {activeSubtab === 'memento' && <MementoManager />}
      {/* 14. FORUM & MENTORING SUBTAB */}
      {activeSubtab === 'forum' && <ForumManager />}
    </div>
  );
};
