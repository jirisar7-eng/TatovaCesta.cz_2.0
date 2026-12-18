import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { WikiTerm } from '../../../types';

export const CATEGORIES = [
  { id: 'all', label: 'Všechny kategorie' },
  { id: 'pravo', label: 'Právní pojmy' },
  { id: 'psychologie', label: 'Psychologie & Rodina' },
  { id: 'instituce', label: 'Instituce a orgány' },
  { id: 'rizeni', label: 'Soudní řízení' },
  { id: 'pece', label: 'Péče & Výživné' },
];

export const useWikiManager = () => {
  const [terms, setTerms] = useState<WikiTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [letterFilter, setLetterFilter] = useState<string>('all');

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<WikiTerm | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<WikiTerm>>({
    term: '',
    firstLetter: 'A',
    slug: '',
    category: 'pravo',
    categoryLabel: 'Právní pojmy',
    citation: '',
    definition: '',
    practicalTips: [],
    relatedTerms: [],
    sources: [],
    order: 0,
    status: 'PUBLISHED',
    seoTitle: '',
    seoDescription: '',
  });

  const [newTip, setNewTip] = useState('');
  const [newRelated, setNewRelated] = useState('');
  const [newSource, setNewSource] = useState('');

  const fetchTerms = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/cms/wiki');
      if (res.ok) {
        const data = await res.json();
        setTerms(data);
      }
    } catch (err) {
      console.error('Chyba při načítání wiki pojmů:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTerms();
  }, []);

  const handleOpenCreate = () => {
    setFormData({
      term: '',
      firstLetter: 'A',
      slug: '',
      category: 'pravo',
      categoryLabel: 'Právní pojmy',
      citation: '',
      definition: '',
      practicalTips: [],
      relatedTerms: [],
      sources: [],
      order: terms.length + 1,
      status: 'PUBLISHED',
      seoTitle: '',
      seoDescription: '',
    });
    setSelectedTerm(null);
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (term: WikiTerm) => {
    setSelectedTerm(term);
    setFormData({
      term: term.term,
      firstLetter: term.firstLetter,
      slug: term.slug,
      category: term.category,
      categoryLabel: term.categoryLabel,
      citation: term.citation || '',
      definition: term.definition,
      practicalTips: [...(term.practicalTips || [])],
      relatedTerms: [...(term.relatedTerms || [])],
      sources: [...(term.sources || [])],
      order: term.order,
      status: term.status,
      seoTitle: term.seoTitle || '',
      seoDescription: term.seoDescription || '',
    });
    setIsEditModalOpen(true);
  };

  const handleOpenPreview = (term: WikiTerm) => {
    setSelectedTerm(term);
    setIsPreviewModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.term || !formData.definition) {
      alert('Vyplňte prosím název pojmu a jeho definici.');
      return;
    }

    try {
      const payload = {
        ...formData,
        firstLetter: (formData.term.trim().charAt(0) || 'A').toUpperCase(),
        slug:
          formData.slug ||
          formData.term
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, ''),
      };

      let res;
      if (selectedTerm) {
        res = await apiFetch(`/api/cms/wiki/${selectedTerm.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await apiFetch('/api/cms/wiki', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      if (res.ok) {
        setIsEditModalOpen(false);
        fetchTerms();
      } else {
        const data = await res.json();
        alert(`Chyba: ${data.error || 'Nepodařilo se uložit pojem'}`);
      }
    } catch (err: any) {
      alert(`Chyba při ukládání: ${err.message}`);
    }
  };

  const handleDelete = async (id: string, termName: string) => {
    if (!confirm(`Opravdu chcete smazat pojem "${termName}"?`)) return;
    try {
      const res = await apiFetch(`/api/cms/wiki/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchTerms();
      } else {
        alert('Chyba při mazání pojmu.');
      }
    } catch (err: any) {
      alert(`Chyba: ${err.message}`);
    }
  };

  const addTip = () => {
    if (!newTip.trim()) return;
    setFormData((prev) => ({
      ...prev,
      practicalTips: [...(prev.practicalTips || []), newTip.trim()],
    }));
    setNewTip('');
  };

  const removeTip = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      practicalTips: (prev.practicalTips || []).filter((_, i) => i !== idx),
    }));
  };

  const addRelated = () => {
    if (!newRelated.trim()) return;
    setFormData((prev) => ({
      ...prev,
      relatedTerms: [...(prev.relatedTerms || []), newRelated.trim()],
    }));
    setNewRelated('');
  };

  const removeRelated = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      relatedTerms: (prev.relatedTerms || []).filter((_, i) => i !== idx),
    }));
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

  // Letters for filter
  const uniqueLetters = Array.from(new Set(terms.map((t) => t.firstLetter.toUpperCase()))).sort((a, b) =>
    a.localeCompare(b, 'cs')
  );

  const filteredTerms = terms.filter((t) => {
    const matchSearch =
      !search ||
      t.term.toLowerCase().includes(search.toLowerCase()) ||
      t.definition.toLowerCase().includes(search.toLowerCase()) ||
      (t.citation && t.citation.toLowerCase().includes(search.toLowerCase()));

    const matchCategory = categoryFilter === 'all' || t.category === categoryFilter;
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchLetter = letterFilter === 'all' || t.firstLetter.toUpperCase() === letterFilter.toUpperCase();

    return matchSearch && matchCategory && matchStatus && matchLetter;
  });

  return {
    terms,
    loading,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    letterFilter,
    setLetterFilter,
    isEditModalOpen,
    setIsEditModalOpen,
    isPreviewModalOpen,
    setIsPreviewModalOpen,
    selectedTerm,
    formData,
    setFormData,
    newTip,
    setNewTip,
    newRelated,
    setNewRelated,
    newSource,
    setNewSource,
    handleOpenCreate,
    handleOpenEdit,
    handleOpenPreview,
    handleSave,
    handleDelete,
    addTip,
    removeTip,
    addRelated,
    removeRelated,
    addSource,
    removeSource,
    uniqueLetters,
    filteredTerms,
  };
};

export type WikiManagerState = ReturnType<typeof useWikiManager>;
