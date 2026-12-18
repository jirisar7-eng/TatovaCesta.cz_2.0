import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { Study, StudyStatus } from '../../../types';

export const useStudyManager = () => {
  const [studies, setStudies] = useState<Study[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  // Modal states
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [selectedStudy, setSelectedStudy] = useState<Study | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Study>>({
    title: '',
    originalTitle: '',
    slug: '',
    authors: '',
    publicationYear: new Date().getFullYear(),
    publisher: '',
    doi: '',
    sourceUrl: '',
    abstract: '',
    summary: '',
    methodology: '',
    findings: '',
    limitations: '',
    relevance: '',
    keywords: '',
    category: 'stridava_pece',
    status: 'DRAFT',
    featured: false,
    pdfUrl: '',
    pdfMediaId: '',
    pdfSize: 0,
  });

  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');

  const token = localStorage.getItem('tatovacesta_token');

  const fetchStudies = async () => {
    setLoading(true);
    try {
      let url = '/api/cms/studies';
      const params: string[] = [];
      if (search) params.push(`search=${encodeURIComponent(search)}`);
      if (statusFilter !== 'ALL') params.push(`status=${statusFilter}`);
      if (categoryFilter !== 'ALL') params.push(`category=${categoryFilter}`);
      if (params.length > 0) url += `?${params.join('&')}`;

      const res = await apiFetch(url);
      const data = await res.json();
      if (Array.isArray(data)) {
        setStudies(data);
      }
    } catch (err) {
      console.error('Chyba při načítání studií:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudies();
  }, [search, statusFilter, categoryFilter]);

  const handleOpenCreate = () => {
    setSelectedStudy(null);
    setFormData({
      title: '',
      originalTitle: '',
      slug: '',
      authors: '',
      publicationYear: new Date().getFullYear(),
      publisher: '',
      doi: '',
      sourceUrl: '',
      abstract: '',
      summary: '',
      methodology: '',
      findings: '',
      limitations: '',
      relevance: '',
      keywords: '',
      category: 'stridava_pece',
      status: 'DRAFT',
      featured: false,
      pdfUrl: '',
      pdfMediaId: '',
      pdfSize: 0,
    });
    setUploadError('');
    setUploadSuccess('');
    setIsEditModalOpen(true);
  };

  const handleOpenEdit = (study: Study) => {
    setSelectedStudy(study);
    setFormData({ ...study });
    setUploadError('');
    setUploadSuccess('');
    setIsEditModalOpen(true);
  };

  const handleOpenPreview = (study: Study) => {
    setSelectedStudy(study);
    setIsPreviewModalOpen(true);
  };

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    setFormData((prev) => ({
      ...prev,
      title,
      slug: prev.slug || generateSlug(title),
    }));
  };

  const handlePdfFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Vyberte prosím platný PDF soubor.');
      return;
    }

    setUploadingPdf(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        const res = await apiFetch('/api/cms/studies/upload-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            fileName: file.name,
            fileData: base64,
            mimeType: 'application/pdf',
            size: file.size,
          }),
        });

        const data = await res.json();
        if (res.ok && data.url) {
          setFormData((prev) => ({
            ...prev,
            pdfUrl: data.url,
            pdfMediaId: data.mediaId,
            pdfSize: data.size,
          }));
          setUploadSuccess('PDF bylo úspěšně zkontrolováno ClamAV (CLEAN) a uloženo do MinIO.');
        } else {
          setUploadError(data.error || 'Nahrání PDF selhalo.');
        }
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      setUploadError('Chyba při nahrávání souboru: ' + err.message);
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.authors) {
      alert('Název a autoři jsou povinné údaje.');
      return;
    }

    try {
      const payload = {
        ...formData,
        slug: formData.slug || generateSlug(formData.title || 'studie'),
        publicationYear: formData.publicationYear ? Number(formData.publicationYear) : undefined,
      };

      const url = selectedStudy ? `/api/cms/studies/${selectedStudy.id}` : '/api/cms/studies';
      const method = selectedStudy ? 'PUT' : 'POST';

      const res = await apiFetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsEditModalOpen(false);
        fetchStudies();
      } else {
        const errData = await res.json();
        alert('Chyba uložení: ' + (errData.error || 'Neznámá chyba'));
      }
    } catch (err: any) {
      alert('Chyba komunikace s API: ' + err.message);
    }
  };

  const handleStatusChange = async (study: Study, newStatus: StudyStatus) => {
    try {
      const res = await apiFetch(`/api/cms/studies/${study.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        fetchStudies();
      }
    } catch (err) {
      console.error('Chyba změny stavu:', err);
    }
  };

  const handleDelete = async (study: Study) => {
    if (!confirm(`Opravdu chcete odstranit vědeckou studii "${study.title}"?`)) return;

    try {
      const res = await apiFetch(`/api/cms/studies/${study.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        fetchStudies();
      }
    } catch (err) {
      console.error('Chyba mazání:', err);
    }
  };

  return {
    studies,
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
    selectedStudy,
    formData,
    setFormData,
    uploadingPdf,
    uploadError,
    uploadSuccess,
    handleOpenCreate,
    handleOpenEdit,
    handleOpenPreview,
    handleTitleChange,
    handlePdfFileUpload,
    handleSubmit,
    handleStatusChange,
    handleDelete,
  };
};

export type StudyManagerState = ReturnType<typeof useStudyManager>;
