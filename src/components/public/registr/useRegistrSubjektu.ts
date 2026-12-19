import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import { Subjekt, EntityType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { useVerifiedProfile } from './useVerifiedProfile';
import { cleanSubjekty } from './registrText';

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


// Stav, načítání a handlery registru subjektů (přesunuto z RegistrSubjektu, chování beze změny).
export const useRegistrSubjektu = (onNavigate?: (path: string) => void) => {
  const [subjekty, setSubjekty] = useState<Subjekt[]>([]);
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  // Přímý odkaz na kategorii (?type=SOUD z průvodců) registr dřív
  // ignoroval a vždy ukazoval všechny subjekty.
  const [activeType, setActiveTypeState] = useState<string>(() => {
    try {
      const t = new URLSearchParams(window.location.search).get('type');
      return t && /^[A-Z_]+$/.test(t) ? t : 'ALL';
    } catch { return 'ALL'; }
  });
  const setActiveType = (t: string) => {
    setActiveTypeState(t);
    try {
      const url = new URL(window.location.href);
      if (t === 'ALL') url.searchParams.delete('type'); else url.searchParams.set('type', t);
      window.history.replaceState({}, '', url.toString());
    } catch { /* sdílení odkazu je bonus, ne podmínka */ }
  };
  const [counts, setCounts] = useState<{ total: number; byType: Record<string, number> } | null>(null);
  const [sortMode, setSortMode] = useState<'RATING' | 'NAME' | 'REVIEWS'>('RATING');
  const [onlyWithContact, setOnlyWithContact] = useState(false);
  useEffect(() => {
    apiFetch('/api/subjekty/prehled')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (data && typeof data.total === 'number') setCounts(data); })
      .catch(() => {});
  }, []);
  const [selectedRegion, setSelectedRegion] = useState<string>('Všechny kraje');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'LIST' | 'MAP'>('LIST');

  // P3 ARES Verification state
  const [aresIco, setAresIco] = useState('');
  const [aresResult, setAresResult] = useState<any | null>(null);
  const [aresLoading, setAresLoading] = useState(false);

  // Modals state
  const [selectedSubjekt, setSelectedSubjekt] = useState<Subjekt | null>(null);
  const [showAddSubjektModal, setShowAddSubjektModal] = useState<boolean>(false);
  const [showReviewModal, setShowReviewModal] = useState<Subjekt | null>(null);
  const [showAddPracovnikModal, setShowAddPracovnikModal] = useState<boolean>(false);

  const handleVerifyAres = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aresIco.trim()) return;
    setAresLoading(true);
    try {
      const res = await apiFetch(`/api/state-admin/registries/verify-professional?ico=${encodeURIComponent(aresIco.trim())}`);
      const data = await res.json();
      setAresResult(data);
    } catch (err) {
      setAresResult({
        success: false,
        source: 'P3_PUBLIC_REGISTRIES_ARES',
        fetchedAt: new Date().toISOString(),
        data: null,
        error: 'Chyba při komunikaci s ARES v3 API.',
      });
    } finally {
      setAresLoading(false);
    }
  };

  // New Subjekt Form
  const [newSubjektForm, setNewSubjektForm] = useState({
    type: 'SOUD' as EntityType,
    name: '',
    titleBefore: '',
    position: '',
    institution: '',
    city: '',
    region: 'Pardubický kraj',
    address: '',
    email: '',
    phone: '',
    website: '',
    lat: undefined as number | undefined,
    lng: undefined as number | undefined,
  });

  // Review Form
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    supportSharedCare: 5,
    professionalism: 5,
    speedAndDeadlines: 5,
    comment: '',
    isAnonymous: true,
  });

  // Worker rating state
  const [showPracovnikRatingModal, setShowPracovnikRatingModal] = useState<boolean>(false);
  const [selectedPracovnikForRating, setSelectedPracovnikForRating] = useState<any | null>(null);
  const [pracovnikReviewForm, setPracovnikReviewForm] = useState({
    rating: 5,
    objektivita: 5,
    komunikace: 5,
    rychlost: 5,
    comment: '',
    isAnonymous: true,
  });

  // Pracovnik Form
  const [pracovnikForm, setPracovnikForm] = useState({
    jmeno: '',
    pozice: '',
    telefon: '',
    email: '',
    kancelar: '',
  });

  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [geocodeLoading, setGeocodeLoading] = useState(false);
  const [geocodeWarning, setGeocodeWarning] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<Subjekt | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [copiedDataBox, setCopiedDataBox] = useState<boolean>(false);

  // Fetch verified profile if selectedSubjekt is opened without verifiedProfile loaded
  useEffect(() => {
    if (!selectedSubjekt?.id) return;
    if (selectedSubjekt.verifiedProfile === undefined) {
      let isMounted = true;
      apiFetch(`/api/subjekty/${selectedSubjekt.id}/verified-profile`)
        .then((res) => (res.ok ? res.json() : null))
        .then((profile) => {
          if (isMounted && profile) {
            setSelectedSubjekt((prev) =>
              prev && prev.id === selectedSubjekt.id ? { ...prev, verifiedProfile: profile } : prev
            );
          }
        })
        .catch(() => {});
      return () => {
        isMounted = false;
      };
    }
  }, [selectedSubjekt?.id]);

  const { safeBookingUrl, formattedSubmissionMethods, renderedOpeningHours } =
    useVerifiedProfile(selectedSubjekt);

  const handleAddPracovnik = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjekt || !pracovnikForm.jmeno.trim()) return;
    try {
      const res = await apiFetch('/api/pracovnici', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pracovnikForm,
          subjektId: selectedSubjekt.id,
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
    }
  };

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
        const data = await res.json();
        setSubjekty(cleanSubjekty(Array.isArray(data) ? data : []));
      }
    } catch (err) {
      console.error('Error loading subjekty:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubjekt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjektForm.name || !newSubjektForm.city || !newSubjektForm.region) return;

    if (!newSubjektForm.lat && !geocodeWarning) {
      // Step 1: Geocode
      setGeocodeLoading(true);
      try {
        const geoRes = await apiFetch('/api/subjekty/geocode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ address: newSubjektForm.address, city: newSubjektForm.city })
        });
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          // Check if city matches
          if (newSubjektForm.city && geoData.name && !geoData.name.toLowerCase().includes(newSubjektForm.city.toLowerCase())) {
            setGeocodeWarning(`⚠️ Výsledek geokódování neodpovídá zadanému městu (${geoData.name}). Prosím, potvrďte polohu nebo ji upravte.`);
            setNewSubjektForm({ ...newSubjektForm, lat: geoData.lat, lng: geoData.lng });
            setGeocodeLoading(false);
            return;
          }
          setNewSubjektForm({ ...newSubjektForm, lat: geoData.lat, lng: geoData.lng });
        } else {
          setGeocodeWarning('⚠️ Lokace nenalezena. Můžete návrh odeslat bez GPS.');
          setGeocodeLoading(false);
          return;
        }
      } catch (err) {
        setGeocodeWarning('⚠️ Chyba geokódování. Můžete návrh odeslat bez GPS.');
        setGeocodeLoading(false);
        return;
      }
      setGeocodeLoading(false);
    }
    
    // Step 2: Check Duplicates
    if (!duplicateWarning) {
      const isDuplicate = subjekty.find(s => 
        s.name.toLowerCase() === newSubjektForm.name.toLowerCase() && 
        s.city.toLowerCase() === newSubjektForm.city.toLowerCase()
      );
      if (isDuplicate) {
        setDuplicateWarning(isDuplicate);
        return;
      }
    }

    // Step 3: Submit
    setFormSubmitting(true);
    try {
      const res = await apiFetch('/api/subjekty/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newSubjektForm),
      });
      if (res.ok) {
        setShowAddSubjektModal(false);
        setNewSubjektForm({
          type: 'SOUD', name: '', titleBefore: '', position: '', institution: '', city: '', region: 'Pardubický kraj', address: '', email: '', phone: '', website: '', lat: undefined, lng: undefined
        });
        setGeocodeWarning(null);
        setDuplicateWarning(null);
        setSuccessMessage('Děkujeme. Návrh subjektu byl odeslán ke kontrole administrátorovi.');
        setTimeout(() => setSuccessMessage(null), 5000);
        fetchSubjekty();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showReviewModal || !reviewForm.comment) return;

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
        setSuccessMessage('Vaše věcné hodnocení bylo úspěšně uloženo!');
        setTimeout(() => setSuccessMessage(null), 4000);
        fetchSubjekty();

        // Refresh detail if open
        if (selectedSubjekt && selectedSubjekt.id === showReviewModal.id) {
          const detailRes = await apiFetch(`/api/subjekty/${selectedSubjekt.id}`);
          if (detailRes.ok) {
            const updatedDetail = await detailRes.json();
            setSelectedSubjekt(updatedDetail);
          }
        }
      }
    } catch (err) {
      console.error('Error adding review:', err);
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleAddPracovnikReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjekt || !selectedPracovnikForRating || !pracovnikReviewForm.comment) return;

    setFormSubmitting(true);
    try {
      const res = await apiFetch(`/api/subjekty/${selectedSubjekt.id}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pracovnikReviewForm,
          pracovnikId: selectedPracovnikForRating.id,
        }),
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
        setShowPracovnikRatingModal(false);
        setPracovnikReviewForm({
          rating: 5,
          objektivita: 5,
          komunikace: 5,
          rychlost: 5,
          comment: '',
          isAnonymous: true,
        });
        setSuccessMessage('Vaše hodnocení pracovníka bylo úspěšně odesláno!');
        setTimeout(() => setSuccessMessage(null), 4000);

        // Refresh detail to get the new reviews of the workers
        const detailRes = await apiFetch(`/api/subjekty/${selectedSubjekt.id}`);
        if (detailRes.ok) {
          const updatedDetail = await detailRes.json();
          setSelectedSubjekt(updatedDetail);
        }
      }
    } catch (err) {
      console.error('Error adding worker review:', err);
    } finally {
      setFormSubmitting(false);
    }
  };


  return {
    onNavigate,
    currentUser,
    subjekty,
    setSubjekty,
    loading,
    activeType,
    setActiveType,
    counts,
    sortMode,
    setSortMode,
    onlyWithContact,
    setOnlyWithContact,
    selectedRegion,
    setSelectedRegion,
    searchQuery,
    setSearchQuery,
    minRatingFilter,
    setMinRatingFilter,
    viewMode,
    setViewMode,
    aresIco,
    setAresIco,
    aresResult,
    setAresResult,
    aresLoading,
    handleVerifyAres,
    selectedSubjekt,
    setSelectedSubjekt,
    showAddSubjektModal,
    setShowAddSubjektModal,
    showReviewModal,
    setShowReviewModal,
    showAddPracovnikModal,
    setShowAddPracovnikModal,
    newSubjektForm,
    setNewSubjektForm,
    reviewForm,
    setReviewForm,
    showPracovnikRatingModal,
    setShowPracovnikRatingModal,
    selectedPracovnikForRating,
    setSelectedPracovnikForRating,
    pracovnikReviewForm,
    setPracovnikReviewForm,
    pracovnikForm,
    setPracovnikForm,
    formSubmitting,
    geocodeLoading,
    geocodeWarning,
    setGeocodeWarning,
    duplicateWarning,
    setDuplicateWarning,
    successMessage,
    setSuccessMessage,
    copiedDataBox,
    setCopiedDataBox,
    safeBookingUrl,
    formattedSubmissionMethods,
    renderedOpeningHours,
    handleAddPracovnik,
    fetchSubjekty,
    handleCreateSubjekt,
    handleAddReview,
    handleAddPracovnikReview,
  };
};

export type RegistrState = ReturnType<typeof useRegistrSubjektu>;
