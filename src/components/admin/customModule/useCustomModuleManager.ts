import { useState, useEffect } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import { CustomModule } from '../../../types';
import { JSON_PRESETS } from './presets';

export const useCustomModuleManager = () => {
  const [modules, setModules] = useState<CustomModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');

  // Editor states
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Krizová pomoc & Komunita');
  const [icon, setIcon] = useState('Box');
  const [showInMenu, setShowInMenu] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [contentJson, setContentJson] = useState('{\n  "version": "1.0",\n  "sections": []\n}');
  const [jsonError, setJsonError] = useState<string | null>(null);

  // View / Preview Mode in editor
  const [editorTab, setEditorTab] = useState<'editor' | 'preview'>('editor');
  const [previewModalModule, setPreviewModalModule] = useState<CustomModule | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchModules = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/api/custom-modules/admin');
      if (res.ok) {
        const data = await res.json();
        setModules(data);
      } else {
        const fallbackRes = await apiFetch('/api/custom-modules?all=true');
        if (fallbackRes.ok) {
          const fallbackData = await fallbackRes.json();
          setModules(fallbackData);
        }
      }
    } catch (err) {
      console.error('Chyba při načítání custom modulů:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  const handleOpenCreate = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setCategory('Krizová pomoc & Komunita');
    setIcon('Box');
    setShowInMenu(true);
    setIsActive(true);
    setContentJson(JSON.stringify(JSON_PRESETS[0].json, null, 2));
    setJsonError(null);
    setEditorTab('editor');
    setIsEditing(true);
  };

  const handleOpenEdit = (mod: CustomModule) => {
    setEditingId(mod.id);
    setTitle(mod.title);
    setSlug(mod.slug);
    setCategory(mod.category);
    setIcon(mod.icon || 'Box');
    setShowInMenu(mod.showInMenu);
    setIsActive(mod.isActive);
    try {
      const parsed = JSON.parse(mod.contentJson);
      setContentJson(JSON.stringify(parsed, null, 2));
    } catch {
      setContentJson(mod.contentJson);
    }
    setJsonError(null);
    setEditorTab('editor');
    setIsEditing(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editingId) {
      const autoSlug = val
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9_-]/g, '-')
        .replace(/-+/g, '-');
      setSlug(autoSlug);
    }
  };

  const validateJson = (): boolean => {
    try {
      JSON.parse(contentJson);
      setJsonError(null);
      return true;
    } catch (err: any) {
      setJsonError(`Chyba v zápisu JSON: ${err.message}`);
      return false;
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(contentJson);
      setContentJson(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch (err: any) {
      setJsonError(`Nelze formátovat neplatný JSON: ${err.message}`);
    }
  };

  const handleApplyPreset = (presetJson: any) => {
    setContentJson(JSON.stringify(presetJson, null, 2));
    setJsonError(null);
  };

  const handleSave = async () => {
    if (!title || !slug) {
      alert('Vyplňte prosím název a slug modulu.');
      return;
    }

    if (!validateJson()) {
      alert('Váš JSON obsahuje syntaktickou chybu. Opravte ji před uložením.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        slug,
        category,
        icon,
        showInMenu,
        isActive,
        contentJson,
      };

      const url = editingId ? `/api/custom-modules/${editingId}` : '/api/custom-modules';
      const method = editingId ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Uložení selhalo');
      }

      await fetchModules();
      setIsEditing(false);
    } catch (err: any) {
      alert(`Chyba při ukládání: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleState = async (id: string, field: 'isActive' | 'showInMenu', currentValue: boolean) => {
    try {
      const res = await apiFetch(`/api/custom-modules/${id}/toggle`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: !currentValue }),
      });
      if (res.ok) {
        setModules((prev) =>
          prev.map((m) => (m.id === id ? { ...m, [field]: !currentValue } : m))
        );
      }
    } catch (err) {
      console.error('Chyba při přepínání stavu:', err);
    }
  };

  const handleDelete = async (id: string, moduleTitle: string) => {
    if (!window.confirm(`Opravdu chcete smazat modul "${moduleTitle}"?`)) return;

    try {
      const res = await apiFetch(`/api/custom-modules/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setModules((prev) => prev.filter((m) => m.id !== id));
      } else {
        const data = await res.json();
        alert(`Chyba při mazání: ${data.error}`);
      }
    } catch (err: any) {
      alert(`Chyba při mazání: ${err.message}`);
    }
  };

  const filteredModules = modules.filter((mod) => {
    const matchesSearch =
      mod.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mod.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      mod.category.toLowerCase().includes(searchQuery.toLowerCase());

    if (filterStatus === 'active') return matchesSearch && mod.isActive;
    if (filterStatus === 'inactive') return matchesSearch && !mod.isActive;
    return matchesSearch;
  });

  return {
    modules,
    loading,
    searchQuery,
    setSearchQuery,
    filterStatus,
    setFilterStatus,
    isEditing,
    setIsEditing,
    editingId,
    title,
    slug,
    setSlug,
    category,
    setCategory,
    icon,
    setIcon,
    showInMenu,
    setShowInMenu,
    isActive,
    setIsActive,
    contentJson,
    setContentJson,
    jsonError,
    setJsonError,
    editorTab,
    setEditorTab,
    previewModalModule,
    setPreviewModalModule,
    saving,
    fetchModules,
    handleOpenCreate,
    handleOpenEdit,
    handleTitleChange,
    validateJson,
    handleFormatJson,
    handleApplyPreset,
    handleSave,
    handleToggleState,
    handleDelete,
    filteredModules,
  };
};
