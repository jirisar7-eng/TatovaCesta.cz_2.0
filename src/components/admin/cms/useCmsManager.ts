import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import { Page, Article, Category, Faq, NavItem, MediaItem } from '../../../types';

export type CmsSubtab =
  | 'dashboard'
  | 'pages'
  | 'articles'
  | 'categories'
  | 'faqs'
  | 'nav'
  | 'media'
  | 'studies'
  | 'wiki'
  | 'legal-guides'
  | 'videos'
  | 'quizzes'
  | 'memento'
  | 'forum';

export const useCmsManager = (onNavigate?: (path: string) => void) => {
  const [activeSubtab, setActiveSubtab] = useState<CmsSubtab>('dashboard');
  const [pages, setPages] = useState<Page[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [navItems, setNavItems] = useState<NavItem[]>([]);
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);

  // Selected Page for Section Editing
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const selectedPage = pages.find((p) => p.id === selectedPageId);

  // Edit Mode state
  const [editingPage, setEditingPage] = useState<Partial<Page> | null>(null);
  const [editingArticle, setEditingArticle] = useState<Partial<Article> | null>(null);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [editingFaq, setEditingFaq] = useState<Partial<Faq> | null>(null);

  // Create forms state
  const [newPage, setNewPage] = useState({ title: '', slug: '', content: '', seoTitle: '', seoDescription: '' });
  const [newSection, setNewSection] = useState({
    sectionKey: 'hero',
    title: '',
    content: '',
    order: 1,
    config: '{}',
  });
  const [newArticle, setNewArticle] = useState({
    title: '',
    slug: '',
    summary: '',
    content: '',
    category: 'Judikatura',
  });
  const [newCategory, setNewCategory] = useState({ name: '', slug: '', description: '', type: 'article' });
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'Právní dotazy' });
  const [newNavItem, setNewNavItem] = useState({ labelKey: '', url: '', target: '_self', isExternal: false });
  const [newMedia, setNewMedia] = useState({ name: '', url: '', type: 'image', size: 102400, alt: '' });

  const fetchCmsData = () => {
    apiFetch('/api/cms/pages')
      .then((res) => res.json())
      .then((data) => {
        setPages(data);
        if (data.length > 0 && !selectedPageId) {
          setSelectedPageId(data[0].id);
        }
      });
    apiFetch('/api/cms/articles')
      .then((res) => res.json())
      .then((data) => setArticles(data));
    apiFetch('/api/cms/categories')
      .then((res) => res.json())
      .then((data) => setCategories(data));
    apiFetch('/api/cms/faqs')
      .then((res) => res.json())
      .then((data) => setFaqs(data));
    apiFetch('/api/cms/nav')
      .then((res) => res.json())
      .then((data) => setNavItems(data));
    apiFetch('/api/cms/media')
      .then((res) => res.json())
      .then((data) => setMediaItems(data));
  };

  useEffect(() => {
    fetchCmsData();
  }, []);

  // --- PAGES & SECTIONS HANDLERS ---
  const handleSyncPages = async () => {
    try {
      await apiFetch('/api/admin/pages/sync-modules', { method: 'POST' });
      fetchCmsData();
    } catch (err) {
      console.error('Error syncing module pages:', err);
    }
  };

  const handleCreatePage = async (e: FormEvent) => {
    e.preventDefault();
    if (!newPage.title || !newPage.slug) return;
    await apiFetch('/api/cms/pages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newPage, published: true }),
    });
    setNewPage({ title: '', slug: '', content: '', seoTitle: '', seoDescription: '' });
    fetchCmsData();
  };

  const handleUpdatePage = async (id: string, updatedData: Partial<Page>) => {
    await apiFetch(`/api/cms/pages/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedData),
    });
    setEditingPage(null);
    fetchCmsData();
  };

  const handleTogglePublishPage = async (page: Page) => {
    await apiFetch(`/api/cms/pages/${page.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !page.published }),
    });
    fetchCmsData();
  };

  const handleDeletePage = async (id: string) => {
    if (!confirm('Opravdu chcete smazat tuto stránku?')) return;
    await apiFetch(`/api/cms/pages/${id}`, { method: 'DELETE' });
    if (selectedPageId === id) setSelectedPageId(null);
    fetchCmsData();
  };

  const handleCreateSection = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPageId) return;
    await apiFetch(`/api/cms/pages/${selectedPageId}/sections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSection),
    });
    setNewSection({ sectionKey: 'hero', title: '', content: '', order: 1, config: '{}' });
    fetchCmsData();
  };

  const handleDeleteSection = async (sectionId: string) => {
    await apiFetch(`/api/cms/sections/${sectionId}`, { method: 'DELETE' });
    fetchCmsData();
  };

  // --- ARTICLES HANDLERS ---
  const handleCreateArticle = async (e: FormEvent) => {
    e.preventDefault();
    if (!newArticle.title || !newArticle.slug) return;
    await apiFetch('/api/cms/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newArticle, published: true }),
    });
    setNewArticle({ title: '', slug: '', summary: '', content: '', category: 'Judikatura' });
    fetchCmsData();
  };

  const handleTogglePublishArticle = async (art: Article) => {
    await apiFetch(`/api/cms/articles/${art.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ published: !art.published }),
    });
    fetchCmsData();
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Opravdu smazat tento článek?')) return;
    await apiFetch(`/api/cms/articles/${id}`, { method: 'DELETE' });
    fetchCmsData();
  };

  // --- CATEGORY HANDLERS ---
  const handleCreateCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCategory.name || !newCategory.slug) return;
    await apiFetch('/api/cms/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCategory),
    });
    setNewCategory({ name: '', slug: '', description: '', type: 'article' });
    fetchCmsData();
  };

  const handleDeleteCategory = async (id: string) => {
    await apiFetch(`/api/cms/categories/${id}`, { method: 'DELETE' });
    fetchCmsData();
  };

  // --- FAQ HANDLERS ---
  const handleCreateFaq = async (e: FormEvent) => {
    e.preventDefault();
    if (!newFaq.question || !newFaq.answer) return;
    await apiFetch('/api/cms/faqs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newFaq, order: faqs.length + 1, published: true }),
    });
    setNewFaq({ question: '', answer: '', category: 'Právní dotazy' });
    fetchCmsData();
  };

  const handleDeleteFaq = async (id: string) => {
    await apiFetch(`/api/cms/faqs/${id}`, { method: 'DELETE' });
    fetchCmsData();
  };

  // --- NAV HANDLERS ---
  const handleCreateNavItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!newNavItem.labelKey || !newNavItem.url) return;
    await apiFetch('/api/cms/nav', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newNavItem, order: navItems.length + 1 }),
    });
    setNewNavItem({ labelKey: '', url: '', target: '_self', isExternal: false });
    fetchCmsData();
  };

  const handleDeleteNavItem = async (id: string) => {
    await apiFetch(`/api/cms/nav/${id}`, { method: 'DELETE' });
    fetchCmsData();
  };

  // --- MEDIA HANDLERS ---
  const handleAddMedia = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMedia.name || !newMedia.url) return;
    await apiFetch('/api/cms/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newMedia),
    });
    setNewMedia({ name: '', url: '', type: 'image', size: 102400, alt: '' });
    fetchCmsData();
  };

  const handleDeleteMedia = async (id: string) => {
    await apiFetch(`/api/cms/media/${id}`, { method: 'DELETE' });
    fetchCmsData();
  };

  return {
    onNavigate,
    activeSubtab,
    setActiveSubtab,
    pages,
    articles,
    categories,
    faqs,
    navItems,
    mediaItems,
    selectedPageId,
    setSelectedPageId,
    selectedPage,
    editingPage,
    setEditingPage,
    editingArticle,
    setEditingArticle,
    editingCategory,
    setEditingCategory,
    editingFaq,
    setEditingFaq,
    newPage,
    setNewPage,
    newSection,
    setNewSection,
    newArticle,
    setNewArticle,
    newCategory,
    setNewCategory,
    newFaq,
    setNewFaq,
    newNavItem,
    setNewNavItem,
    newMedia,
    setNewMedia,
    fetchCmsData,
    handleSyncPages,
    handleCreatePage,
    handleUpdatePage,
    handleTogglePublishPage,
    handleDeletePage,
    handleCreateSection,
    handleDeleteSection,
    handleCreateArticle,
    handleTogglePublishArticle,
    handleDeleteArticle,
    handleCreateCategory,
    handleDeleteCategory,
    handleCreateFaq,
    handleDeleteFaq,
    handleCreateNavItem,
    handleDeleteNavItem,
    handleAddMedia,
    handleDeleteMedia,
  };
};

export type CmsState = ReturnType<typeof useCmsManager>;
