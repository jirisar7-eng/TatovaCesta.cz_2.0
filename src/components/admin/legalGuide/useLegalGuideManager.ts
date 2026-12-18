import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { LegalGuide, LegalGuideChapter } from '../../../types';

export const CATEGORIES = [
  { id: 'all', label: 'Všechny kategorie' },
  { id: 'ospod', label: 'OSPOD & Sociální šetření' },
  { id: 'soud', label: 'Soudní řízení a jednání' },
  { id: 'pece', label: 'Péče & Střídavka' },
  { id: 'vyzivne', label: 'Výživné a finance' },
  { id: 'mediace', label: 'Dohody & Mediace' },
  { id: 'posudky', label: 'Znalecké posudky' },
  { id: 'vykon', label: 'Výkon rozhodnutí' },
  { id: 'krize', label: 'Krizové situace' },
  { id: 'mezinarodni', label: 'Mezinárodní prvek' },
];

export const useLegalGuideManager = () => {
  const [guides, setGuides] = useState<LegalGuide[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedGuide, setSelectedGuide] = useState<LegalGuide | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<LegalGuide>>({
    title: '',
    slug: '',
    subtitle: '',
    excerpt: '',
    category: 'ospod',
    categoryLabel: 'OSPOD & Sociální šetření',
    order: 1,
    status: 'PUBLISHED',
    badgeText: '',
    badgeBg: '',
    disclaimer: '',
    sources: [],
    checklist: [],
    faqs: [],
    chapters: [],
    seoTitle: '',
    seoDescription: '',
  });

  const [newSource, setNewSource] = useState('');
  const [newChecklist, setNewChecklist] = useState('');
  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  // Chapter editing
  const [expandedChapterIdx, setExpandedChapterIdx] = useState<number | null>(null);

  const fetchGuides = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/cms/legal-guides');
      if (res.ok) {
        const data = await res.json();
        setGuides(data);
      }
    } catch (err) {
      console.error('Chyba při načítání průvodců:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGuides();
  }, []);

  const handleOpenCreate = () => {
    setFormData({
      title: '',
      slug: '',
      subtitle: '',
      excerpt: '',
      category: 'ospod',
      categoryLabel: 'OSPOD & Sociální šetření',
      order: guides.length + 1,
      status: 'PUBLISHED',
      badgeText: '',
      badgeBg: '',
      disclaimer: 'Tento průvodce slouží jako informační a metodický přehled pro rodiče. Nenahrazuje individuální právní pomoc advokáta.',
      sources: ['Zákon č. 89/2012 Sb., občanský zákoník', 'Zákon č. 292/2013 Sb., o zvláštních řízeních soudních'],
      checklist: [],
      faqs: [],
      chapters: [
        {
          id: `ch-1`,
          title: '1. Základní přehled a práva rodiče',
          content: 'Zde popište první krok průvodce...',
          order: 1,
          type: 'info',
        },
      ],
      seoTitle: '',
      seoDescription: '',
    });
    setSelectedGuide(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (guide: LegalGuide) => {
    setSelectedGuide(guide);
    setFormData({
      title: guide.title,
      slug: guide.slug,
      subtitle: guide.subtitle || '',
      excerpt: guide.excerpt,
      category: guide.category,
      categoryLabel: guide.categoryLabel,
      order: guide.order,
      status: guide.status,
      badgeText: guide.badgeText || '',
      badgeBg: guide.badgeBg || '',
      disclaimer: guide.disclaimer || '',
      sources: [...(guide.sources || [])],
      checklist: [...(guide.checklist || [])],
      faqs: [...(guide.faqs || [])],
      chapters: (guide.chapters || []).map((ch) => ({ ...ch })),
      seoTitle: guide.seoTitle || '',
      seoDescription: guide.seoDescription || '',
    });
    setIsEditModalOpen(true);
  };

  const handleOpenPreview = (guide: LegalGuide) => {
    setSelectedGuide(guide);
    setIsPreviewModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.excerpt) {
      alert('Vyplňte prosím název a stručný souhrn průvodce.');
      return;
    }

    try {
      const payload = {
        ...formData,
        slug:
          formData.slug ||
          formData.title
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
      };

      let res;
      if (selectedGuide) {
        res = await apiFetch(`/api/cms/legal-guides/${selectedGuide.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await apiFetch('/api/cms/legal-guides', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        setIsEditModalOpen(false);
        fetchGuides();
      } else {
        const data = await res.json();
        alert(`Chyba: ${data.error || 'Nepodařilo se uložit průvodce'}`);
      }
    } catch (err: any) {
      alert(`Chyba při ukládání: ${err.message}`);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Opravdu chcete smazat průvodce "${title}"?`)) return;
    try {
      const res = await apiFetch(`/api/cms/legal-guides/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchGuides();
      } else {
        alert('Chyba při mazání průvodce.');
      }
    } catch (err: any) {
      alert(`Chyba: ${err.message}`);
    }
  };

  // Chapter management
  const addChapter = () => {
    const chapters = formData.chapters || [];
    const newCh: LegalGuideChapter = {
      id: `ch-${Date.now()}`,
      title: `${chapters.length + 1}. Nová kapitola`,
      content: '',
      order: chapters.length + 1,
      type: 'info',
    };
    setFormData({
      ...formData,
      chapters: [...chapters, newCh],
    });
    setExpandedChapterIdx(chapters.length);
  };

  const updateChapter = (idx: number, patch: Partial<LegalGuideChapter>) => {
    const chapters = [...(formData.chapters || [])];
    chapters[idx] = { ...chapters[idx], ...patch };
    setFormData({ ...formData, chapters });
  };

  const removeChapter = (idx: number) => {
    const chapters = (formData.chapters || []).filter((_, i) => i !== idx);
    setFormData({ ...formData, chapters });
  };

  const addSource = () => {
    if (!newSource.trim()) return;
    setFormData((prev) => ({
      ...prev,
      sources: [...(prev.sources || []), newSource.trim()],
    }));
    setNewSource('');
  };

  const removeSource = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      sources: (prev.sources || []).filter((_, i) => i !== idx),
    }));
  };

  const addChecklistItem = () => {
    if (!newChecklist.trim()) return;
    setFormData((prev) => ({
      ...prev,
      checklist: [...(prev.checklist || []), { id: `chk-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`, label: newChecklist.trim() }],
    }));
    setNewChecklist('');
  };

  const removeChecklistItem = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      checklist: (prev.checklist || []).filter((_, i) => i !== idx),
    }));
  };

  const addFaqItem = () => {
    if (!newFaqQ.trim() || !newFaqA.trim()) return;
    setFormData((prev) => ({
      ...prev,
      faqs: [...(prev.faqs || []), { question: newFaqQ.trim(), answer: newFaqA.trim() }],
    }));
    setNewFaqQ('');
    setNewFaqA('');
  };

  const removeFaqItem = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      faqs: (prev.faqs || []).filter((_, i) => i !== idx),
    }));
  };

  const filteredGuides = guides.filter((g) => {
    const matchSearch =
      !search ||
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      (g.subtitle && g.subtitle.toLowerCase().includes(search.toLowerCase())) ||
      g.excerpt.toLowerCase().includes(search.toLowerCase());

    const matchCategory = categoryFilter === 'all' || g.category === categoryFilter;
    const matchStatus = statusFilter === 'all' || g.status === statusFilter;

    return matchSearch && matchCategory && matchStatus;
  });

  return {
    guides,
    loading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    isEditModalOpen,
    setIsEditModalOpen,
    isPreviewModalOpen,
    setIsPreviewModalOpen,
    selectedGuide,
    formData,
    setFormData,
    newSource,
    setNewSource,
    newChecklist,
    setNewChecklist,
    newFaqQ,
    setNewFaqQ,
    newFaqA,
    setNewFaqA,
    expandedChapterIdx,
    setExpandedChapterIdx,
    handleOpenCreate,
    handleOpenEdit,
    handleOpenPreview,
    handleSave,
    handleDelete,
    addChapter,
    updateChapter,
    removeChapter,
    addSource,
    removeSource,
    addChecklistItem,
    removeChecklistItem,
    addFaqItem,
    removeFaqItem,
    filteredGuides,
  };
};

export type LegalGuideManagerState = ReturnType<typeof useLegalGuideManager>;
