import React from 'react';
import {
  FileText,
  BookOpen,
  HelpCircle,
  FolderTree,
  Navigation,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  BookMarked,
  Video,
  Award,
  AlertTriangle,
} from 'lucide-react';
import type { CmsState } from './useCmsManager';

export const CmsSubtabNav: React.FC<{ cms: CmsState }> = ({ cms }) => {
  const {
    activeSubtab,
    setActiveSubtab,
    pages,
    articles,
    categories,
    faqs,
    navItems,
    mediaItems,
  } = cms;
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-3xl border border-slate-200 shadow-xs">
      <div>
        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
          <FileText className="w-6 h-6 text-blue-600" />
          Správa Obsahu (CMS Core)
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Data-driven CMS: Stránky, sekce, články, kategorie, FAQ, navigace a média.
        </p>
      </div>

      <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl overflow-x-auto text-xs font-bold text-slate-700">
        <button
          onClick={() => setActiveSubtab('dashboard')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'dashboard' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" />
          Přehled
        </button>
        <button
          onClick={() => setActiveSubtab('pages')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'pages' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Stránky (Legacy: {pages.length})
        </button>
        <button
          onClick={() => setActiveSubtab('articles')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'articles' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Články ({articles.length})
        </button>
        <button
          onClick={() => setActiveSubtab('categories')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'categories' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <FolderTree className="w-3.5 h-3.5" />
          Kategorie ({categories.length})
        </button>
        <button
          onClick={() => setActiveSubtab('faqs')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'faqs' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          FAQ ({faqs.length})
        </button>
        <button
          onClick={() => setActiveSubtab('nav')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'nav' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <Navigation className="w-3.5 h-3.5" />
          Navigace (Archiv: {navItems.length})
        </button>
        <button
          onClick={() => setActiveSubtab('media')}
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'media' ? 'bg-slate-900 text-white shadow-2xs' : 'hover:bg-slate-200'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5" />
          Média ({mediaItems.length})
        </button>
        <button
          onClick={() => setActiveSubtab('wiki')}
          id="cms-subtab-wiki"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'wiki' ? 'bg-indigo-600 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Encyklopedie & Wiki
        </button>
        <button
          onClick={() => setActiveSubtab('legal-guides')}
          id="cms-subtab-legal-guides"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'legal-guides' ? 'bg-amber-600 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Právní průvodci
        </button>
        <button
          onClick={() => setActiveSubtab('studies')}
          id="cms-subtab-studies"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'studies' ? 'bg-blue-600 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          <BookMarked className="w-3.5 h-3.5" />
          Knihovna studií
        </button>
        <button
          onClick={() => setActiveSubtab('videos')}
          id="cms-subtab-videos"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'videos' ? 'bg-rose-600 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          <Video className="w-3.5 h-3.5" />
          Videotéka
        </button>
        <button
          onClick={() => setActiveSubtab('quizzes')}
          id="cms-subtab-quizzes"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'quizzes' ? 'bg-emerald-600 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Kvízy
        </button>
        <button
          onClick={() => setActiveSubtab('memento')}
          id="cms-subtab-memento"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'memento' ? 'bg-amber-500 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          Procesní chyby
        </button>
        <button
          onClick={() => setActiveSubtab('forum')}
          id="cms-subtab-forum"
          className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-all ${
            activeSubtab === 'forum' ? 'bg-indigo-600 text-white shadow-2xs font-extrabold' : 'hover:bg-slate-200'
          }`}
        >
          Fórum a mentoring
        </button>
      </div>
    </div>
  );
};
