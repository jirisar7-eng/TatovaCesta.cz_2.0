import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Subjekt } from '../../../types';
import { matchesAdvancedFilters } from '../../../utils/mapFilters';
import { useVerifiedProfile } from './useVerifiedProfile';

export const CZECH_REGIONS = [
  'Všechny kraje',
  'Hlavní město Praha',
  'Středočeský kraj',
  'Jihočeský kraj',
  'Plzeňský kraj',
  'Karlovarský kraj',
  'Ústecký kraj',
  'Liberecký kraj',
  'Královéhradecký kraj',
  'Pardubický kraj',
  'Kraj Vysočina',
  'Jihomoravský kraj',
  'Olomoucký kraj',
  'Zlínský kraj',
  'Moravskoslezský kraj',
];

// Stav, načítání a handlery mapy subjektů (přesunuto z MapaSubjektuView, chování beze změny).
export const useMapaSubjektu = (currentPath: string, onNavigate?: (path: string) => void) => {
  const { currentUser } = useAuth();
  const [subjekty, setSubjekty] = useState<Subjekt[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeType, setActiveType] = useState<string>('ALL');
  const [selectedRegion, setSelectedRegion] = useState<string>('Všechny kraje');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);

  // Advanced verified filters (GAP-02 FÁZE A)
  const [onlyAccessible, setOnlyAccessible] = useState<boolean>(false);
  const [noAppointmentNeeded, setNoAppointmentNeeded] = useState<boolean>(false);
  const [openToday, setOpenToday] = useState<boolean>(false);

  // Selected subject for map highlighting & detail modal
  const [selectedSubjektId, setSelectedSubjektId] = useState<string | null>(null);
  const [detailSubjekt, setDetailSubjekt] = useState<Subjekt | null>(null);
  const [showReviewModal, setShowReviewModal] = useState<Subjekt | null>(null);
  const [showAddPracovnikModal, setShowAddPracovnikModal] = useState<boolean>(false);

  // Form states
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    supportSharedCare: 5,
    professionalism: 5,
    speedAndDeadlines: 5,
    comment: '',
    isAnonymous: true,
  });

  const [pracovnikForm, setPracovnikForm] = useState({
    jmeno: '',
    pozice: '',
    telefon: '',
    email: '',
    kancelar: '',
  });

  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [copiedDataBox, setCopiedDataBox] = useState<boolean>(false);

  // Fetch verified profile if detailSubjekt is loaded without verifiedProfile (e.g. from direct modal open)
  useEffect(() => {
    if (!detailSubjekt?.id) return;
    if (detailSubjekt.verifiedProfile === undefined) {
      let isMounted = true;
      apiFetch(`/api/subjekty/${detailSubjekt.id}/verified-profile`)
        .then((res) => (res.ok ? res.json() : null))
        .then((profile) => {
          if (isMounted && profile) {
            setDetailSubjekt((prev) =>
              prev && prev.id === detailSubjekt.id ? { ...prev, verifiedProfile: profile } : prev
            );
          }
        })
        .catch(() => {});
      return () => {
        isMounted = false;
      };
    }
  }, [detailSubjekt?.id]);

  const { safeBookingUrl, formattedSubmissionMethods, renderedOpeningHours } =
    useVerifiedProfile(detailSubjekt);

  // Extract query parameter on mount or path change
  useEffect(() => {
    let search = '';
    if (currentPath && currentPath.includes('?')) {
      search = currentPath.substring(currentPath.indexOf('?'));
    } else if (typeof window !== 'undefined' && window.location.search) {
      search = window.location.search;
    }

    const params = new URLSearchParams(search);
    const targetSubjectId =
      params.get('subject') || params.get('subjekt') || params.get('id') || null;

    if (targetSubjectId) {
      setSelectedSubjektId(targetSubjectId);
    }

    const accessibleParam = params.get('bezbarierove') || params.get('accessible');
    if (accessibleParam === '1' || accessibleParam === 'true') {
      setOnlyAccessible(true);
    }
    const noAppointmentParam = params.get('bez-objednani') || params.get('no-appointment');
    if (noAppointmentParam === '1' || noAppointmentParam === 'true') {
      setNoAppointmentNeeded(true);
    }
    const openTodayParam = params.get('otevreno-dnes') || params.get('open-today');
    if (openTodayParam === '1' || openTodayParam === 'true') {
      setOpenToday(true);
    }
  }, [currentPath]);

  // Fetch subjects from backend API
  useEffect(() => {
    fetchSubjekty();
  }, [activeType, selectedRegion, searchQuery, minRatingFilter]);

  const fetchSubjekty = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeType !== 'ALL') params.append('type', activeType);
      if (selectedRegion && selectedRegion !== 'Všechny kraje') {
        params.append('region', selectedRegion);
        params.append('kraj', selectedRegion);
      }
      if (searchQuery.trim()) params.append('search', searchQuery.trim());
      if (minRatingFilter > 0) params.append('minRating', minRatingFilter.toString());

      const res = await apiFetch(`/api/subjekty?${params.toString()}`);
      if (res.ok) {
        const data: Subjekt[] = await res.json();
        setSubjekty(data);
      }
    } catch (err) {
      console.error('Error loading subjekty for map:', err);
    } finally {
      setLoading(false);
    }
  };

  // Find targeted subject object
  const targetedSubject = useMemo(() => {
    if (!selectedSubjektId) return null;
    return subjekty.find((s) => s.id === selectedSubjektId) || null;
  }, [selectedSubjektId, subjekty]);

  // Check if targeted subject has coordinates
  const targetedSubjectHasCoords = useMemo(() => {
    if (!targetedSubject) return false;
    return (
      typeof targetedSubject.lat === 'number' &&
      typeof targetedSubject.lng === 'number' &&
      !isNaN(targetedSubject.lat) &&
      !isNaN(targetedSubject.lng)
    );
  }, [targetedSubject]);

  // Check if any advanced verified filter is active
  const hasActiveAdvancedFilters = onlyAccessible || noAppointmentNeeded || openToday;

  const resetAdvancedFilters = () => {
    setOnlyAccessible(false);
    setNoAppointmentNeeded(false);
    setOpenToday(false);
  };

  // Subjekty filtered by advanced verified attributes (fail-closed)
  const filteredSubjekty = useMemo(() => {
    if (!hasActiveAdvancedFilters) return subjekty;
    return subjekty.filter((s) =>
      matchesAdvancedFilters(s, {
        onlyAccessible,
        noAppointmentNeeded,
        openToday,
      })
    );
  }, [subjekty, onlyAccessible, noAppointmentNeeded, openToday, hasActiveAdvancedFilters]);

  // Subjekty with valid coordinates for the map
  const mapSubjekty = useMemo(() => {
    return filteredSubjekty.filter(
      (s) =>
        typeof s.lat === 'number' &&
        typeof s.lng === 'number' &&
        !isNaN(s.lat) &&
        !isNaN(s.lng)
    );
  }, [filteredSubjekty]);

  const handleSelectSubjektFromMap = (s: Subjekt) => {
    setSelectedSubjektId(s.id);
    setDetailSubjekt(s);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showReviewModal) return;

    setFormSubmitting(true);
    try {
      const res = await apiFetch(`/api/subjekty/${showReviewModal.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewForm),
      });

      if (res.status === 401 || res.status === 403) {
        if (confirm('Platnost přihlášení vypršela. Chcete se nyní přihlásit?')) {
          if (onNavigate) onNavigate('/login');
          else window.location.href = '/login';
        }
        return;
      }
      if (!res.ok) {
        setSuccessMessage('Chyba při odesílání hodnocení. Zkuste to prosím znovu.');
        setTimeout(() => setSuccessMessage(null), 5000);
        return;
      }

      if (res.ok) {
        setShowReviewModal(null);
        setReviewForm({
          rating: 5,
          supportSharedCare: 5,
          professionalism: 5,
          speedAndDeadlines: 5,
          comment: '',
          isAnonymous: true,
        });
        setSuccessMessage('Děkujeme za hodnocení! Bylo odesláno ke schválení administrátorovi.');
        setTimeout(() => setSuccessMessage(null), 5000);
        fetchSubjekty();
      }
    } catch (err) {
      console.error('Error creating review:', err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleAddPracovnik = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailSubjekt || !pracovnikForm.jmeno.trim()) return;

    setFormSubmitting(true);
    try {
      const res = await apiFetch('/api/pracovnici', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pracovnikForm,
          subjektId: detailSubjekt.id,
          status: 'PENDING',
        }),
      });

      if (res.status === 401 || res.status === 403) {
        if (confirm('Platnost přihlášení vypršela nebo nemáte oprávnění. Chcete se nyní přihlásit?')) {
          if (onNavigate) onNavigate('/login');
          else window.location.href = '/login';
        }
        return;
      }
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        alert(`Chyba při odesílání návrhu: ${errorData.error || 'Neznámá chyba'}`);
        return;
      }

      setPracovnikForm({ jmeno: '', pozice: '', telefon: '', email: '', kancelar: '' });
      setShowAddPracovnikModal(false);
      setSuccessMessage('Děkujeme! Návrh byl odeslán ke schválení administrátorovi.');
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      console.error('Error adding pracovnik:', err);
      alert('Došlo k systémové chybě při odesílání návrhu.');
    } finally {
      setFormSubmitting(false);
    }
  };

  return {
    currentPath,
    onNavigate,
    currentUser,
    subjekty,
    setSubjekty,
    loading,
    activeType,
    setActiveType,
    selectedRegion,
    setSelectedRegion,
    searchQuery,
    setSearchQuery,
    minRatingFilter,
    setMinRatingFilter,
    onlyAccessible,
    setOnlyAccessible,
    noAppointmentNeeded,
    setNoAppointmentNeeded,
    openToday,
    setOpenToday,
    selectedSubjektId,
    setSelectedSubjektId,
    detailSubjekt,
    setDetailSubjekt,
    showReviewModal,
    setShowReviewModal,
    showAddPracovnikModal,
    setShowAddPracovnikModal,
    reviewForm,
    setReviewForm,
    pracovnikForm,
    setPracovnikForm,
    formSubmitting,
    successMessage,
    setSuccessMessage,
    sidebarOpen,
    setSidebarOpen,
    copiedDataBox,
    setCopiedDataBox,
    safeBookingUrl,
    formattedSubmissionMethods,
    renderedOpeningHours,
    fetchSubjekty,
    targetedSubject,
    targetedSubjectHasCoords,
    hasActiveAdvancedFilters,
    resetAdvancedFilters,
    filteredSubjekty,
    mapSubjekty,
    handleSelectSubjektFromMap,
    handleReviewSubmit,
    handleAddPracovnik,
  };
};

export type MapaState = ReturnType<typeof useMapaSubjektu>;
