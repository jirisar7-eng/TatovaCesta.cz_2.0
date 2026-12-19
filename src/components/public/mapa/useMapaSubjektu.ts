import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { Subjekt } from '../../../types';
import { matchesAdvancedFilters } from '../../../utils/mapFilters';
import {
  hasValidCoords,
  matchesSearchQuery,
  sortSubjekty,
  type GeoPoint,
  type MapaSort,
} from '../../../utils/mapaSubjektu';
import { useVerifiedProfile } from './useVerifiedProfile';
import { cleanSubjekty } from '../../../utils/registrSubjektu';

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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<MapaSort>('nazev');
  const [userLocation, setUserLocation] = useState<GeoPoint | null>(null);
  const [locating, setLocating] = useState<boolean>(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(30);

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
    const typeParam = params.get('typ') || params.get('type');
    if (typeParam) setActiveType(typeParam);
    const regionParam = params.get('kraj') || params.get('region');
    if (regionParam && CZECH_REGIONS.includes(regionParam)) setSelectedRegion(regionParam);
    const searchParam = params.get('hledat') || params.get('search');
    if (searchParam) setSearchQuery(searchParam);
    const ratingParam = Number(params.get('hodnoceni') || params.get('minRating'));
    if (ratingParam > 0) setMinRatingFilter(ratingParam);
    const sortParam = params.get('razeni') || params.get('sort');
    if (sortParam === 'hodnoceni' || sortParam === 'nejblizsi' || sortParam === 'nazev') {
      setSortBy(sortParam);
    }
  }, [currentPath]);

  // Subjekty načteme jednou celé; filtrování, hledání i řazení běží
  // v prohlížeči — okamžitě, bez volání serveru při každém znaku
  // a s pravdivými počty v záložkách kategorií.
  useEffect(() => {
    fetchSubjekty();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSubjekty = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiFetch('/api/subjekty');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: Subjekt[] = await res.json();
      setSubjekty(cleanSubjekty(Array.isArray(data) ? data : []));
    } catch (err) {
      console.error('Error loading subjekty for map:', err);
      setLoadError('Subjekty se nepodařilo načíst. Zkontrolujte připojení a zkuste to znovu.');
    } finally {
      setLoading(false);
    }
  };

  // Poloha jen na výslovné kliknutí, nikam se neposílá ani neukládá.
  const locateUser = () => {
    if (!('geolocation' in navigator)) {
      setLocationError('Toto zařízení polohu neposkytuje.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSortBy('nejblizsi');
        setLocating(false);
      },
      () => {
        setLocationError('Polohu se nepodařilo zjistit. Zkontrolujte oprávnění prohlížeče.');
        setLocating(false);
      },
      { timeout: 10000, maximumAge: 300000 }
    );
  };

  const resetAllFilters = () => {
    setActiveType('ALL');
    setSelectedRegion('Všechny kraje');
    setSearchQuery('');
    setMinRatingFilter(0);
    resetAdvancedFilters();
    setSortBy('nazev');
  };

  const hasAnyFilter =
    activeType !== 'ALL' ||
    selectedRegion !== 'Všechny kraje' ||
    searchQuery.trim() !== '' ||
    minRatingFilter > 0 ||
    onlyAccessible ||
    noAppointmentNeeded ||
    openToday;

  // Sdílitelná adresa: filtry i vybraný subjekt v URL (replaceState,
  // ať se nezaplní historie prohlížeče).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (activeType !== 'ALL') params.set('typ', activeType);
    if (selectedRegion !== 'Všechny kraje') params.set('kraj', selectedRegion);
    if (searchQuery.trim()) params.set('hledat', searchQuery.trim());
    if (minRatingFilter > 0) params.set('hodnoceni', String(minRatingFilter));
    if (onlyAccessible) params.set('bezbarierove', '1');
    if (noAppointmentNeeded) params.set('bez-objednani', '1');
    if (openToday) params.set('otevreno-dnes', '1');
    if (sortBy !== 'nazev') params.set('razeni', sortBy);
    if (selectedSubjektId) params.set('subject', selectedSubjektId);
    const qs = params.toString();
    const next = `${window.location.pathname}${qs ? `?${qs}` : ''}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState({}, '', next);
    }
  }, [activeType, selectedRegion, searchQuery, minRatingFilter, onlyAccessible, noAppointmentNeeded, openToday, sortBy, selectedSubjektId]);

  // Při změně filtrů začni seznam zase od začátku.
  useEffect(() => {
    setVisibleCount(30);
  }, [activeType, selectedRegion, searchQuery, minRatingFilter, onlyAccessible, noAppointmentNeeded, openToday, sortBy]);

  // Find targeted subject object
  const targetedSubject = useMemo(() => {
    if (!selectedSubjektId) return null;
    return subjekty.find((s) => s.id === selectedSubjektId) || null;
  }, [selectedSubjektId, subjekty]);

  // Check if targeted subject has coordinates
  const targetedSubjectHasCoords = useMemo(() => {
    if (!targetedSubject) return false;
    return hasValidCoords(targetedSubject);
  }, [targetedSubject]);

  // Check if any advanced verified filter is active
  const hasActiveAdvancedFilters = onlyAccessible || noAppointmentNeeded || openToday;

  const resetAdvancedFilters = () => {
    setOnlyAccessible(false);
    setNoAppointmentNeeded(false);
    setOpenToday(false);
  };

  // Plné filtrování v prohlížeči: typ, kraj, hledání bez diakritiky,
  // hodnocení, ověřené filtry (fail-closed) a řazení.
  const filteredSubjekty = useMemo(() => {
    const filtered = subjekty.filter((s) => {
      if (activeType !== 'ALL' && s.type !== activeType) return false;
      if (selectedRegion !== 'Všechny kraje' && s.region !== selectedRegion) return false;
      if (minRatingFilter > 0 && (s.avgRating || 0) < minRatingFilter) return false;
      if (!matchesSearchQuery(s, searchQuery)) return false;
      if (
        hasActiveAdvancedFilters &&
        !matchesAdvancedFilters(s, { onlyAccessible, noAppointmentNeeded, openToday })
      ) {
        return false;
      }
      return true;
    });
    return sortSubjekty(filtered, sortBy, userLocation);
  }, [subjekty, activeType, selectedRegion, minRatingFilter, searchQuery, onlyAccessible, noAppointmentNeeded, openToday, hasActiveAdvancedFilters, sortBy, userLocation]);

  // Pravdivé počty kategorií z celého načteného seznamu.
  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const s of subjekty) counts[s.type] = (counts[s.type] || 0) + 1;
    return counts;
  }, [subjekty]);

  const mapSubjekty = useMemo(
    () => filteredSubjekty.filter((s) => hasValidCoords(s)),
    [filteredSubjekty]
  );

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
    loadError,
    sortBy,
    setSortBy,
    userLocation,
    locating,
    locationError,
    locateUser,
    visibleCount,
    setVisibleCount,
    resetAllFilters,
    hasAnyFilter,
    typeCounts,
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
