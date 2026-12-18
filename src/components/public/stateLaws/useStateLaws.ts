import { useState, useEffect } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import type {
  DateWordingResult,
  LegalAct,
  LegislativeBill,
  Section,
  StateAdminResult,
  Version,
  WordingMode,
} from './types';

// Stav, načítání a handlery e-Sbírky (přesunuto ze StateLawsView, chování beze změny).
export const useStateLaws = () => {
  const [activePortalTab, setActivePortalTab] = useState<'laws' | 'bills'>('laws');
  const [laws, setLaws] = useState<LegalAct[]>([]);
  const [selectedLawCode, setSelectedLawCode] = useState<string | null>(null);
  const [selectedLaw, setSelectedLaw] = useState<LegalAct | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // P4 Legislative Bills State
  const [billsData, setBillsData] = useState<StateAdminResult<LegislativeBill[]> | null>(null);
  const [billsLoading, setBillsLoading] = useState<boolean>(false);

  // 3-way mode switch: "current" | "date" | "history"
  const [wordingMode, setWordingMode] = useState<WordingMode>('current');

  // Reference date picker state
  const [targetDate, setTargetDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [dateWordingLoading, setDateWordingLoading] = useState<boolean>(false);
  const [dateWordingError, setDateWordingError] = useState<string | null>(null);
  const [dateWordingResult, setDateWordingResult] = useState<DateWordingResult | null>(null);

  // Search & Filters inside the selected law
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Vše');

  // Specific historical version selected from history list
  const [selectedHistoricalVersion, setSelectedHistoricalVersion] = useState<Version | null>(null);

  // Fetch all laws on mount
  useEffect(() => {
    setLoading(true);
    setErrorStatus(null);
    setErrorMessage(null);
    apiFetch('/api/esbirka/acts')
      .then(async (res) => {
        if (!res.ok) {
          setErrorStatus(res.status);
          const errData = await res.json().catch(() => null);
          throw new Error(errData?.error || `HTTP Error ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.success && Array.isArray(data.acts)) {
          setLaws(data.acts);
        } else if (data.success && Array.isArray(data.laws)) {
          setLaws(data.laws);
        } else {
          setLaws([]);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load laws:', err);
        setErrorMessage(err.message || 'Služba je dočasně nedostupná.');
        setLoading(false);
      });

    fetchLegislativeBills();
  }, []);

  const fetchLegislativeBills = async () => {
    setBillsLoading(true);
    try {
      const res = await apiFetch('/api/state-admin/e-legislativa/bills?actCode=89/2012');
      const data = await res.json();
      setBillsData(data);
    } catch (err) {
      setBillsData({
        success: false,
        source: 'P4_E_LEGISLATIVA',
        fetchedAt: new Date().toISOString(),
        recordsCount: 0,
        data: [],
        error: 'Chyba při komunikaci s API e-Legislativy.',
      });
    } finally {
      setBillsLoading(false);
    }
  };

  // Fetch single law details when selected
  useEffect(() => {
    if (!selectedLawCode) {
      setSelectedLaw(null);
      setWordingMode('current');
      setDateWordingResult(null);
      setSelectedHistoricalVersion(null);
      return;
    }

    setLoading(true);
    setErrorStatus(null);
    setErrorMessage(null);
    setDateWordingResult(null);
    setSelectedHistoricalVersion(null);

    apiFetch(`/api/esbirka/acts/${encodeURIComponent(selectedLawCode)}`)
      .then(async (res) => {
        if (!res.ok) {
          setErrorStatus(res.status);
          const errData = await res.json().catch(() => null);
          throw new Error(errData?.error || `HTTP Error ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.success && data.act) {
          setSelectedLaw(data.act);
        } else if (data.success && data.law) {
          setSelectedLaw(data.law);
        } else {
          setSelectedLaw(null);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load law details:', err);
        setErrorMessage(err.message || 'Chyba při načítání detailu předpisu.');
        setLoading(false);
      });
  }, [selectedLawCode]);

  // Fetch wording at specific date
  const fetchWordingAtDate = (dateStr: string) => {
    if (!selectedLawCode || !dateStr) return;

    setDateWordingLoading(true);
    setDateWordingError(null);

    apiFetch(`/api/esbirka/acts/${encodeURIComponent(selectedLawCode)}/at-date?date=${encodeURIComponent(dateStr)}`)
      .then(async (res) => {
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          if (res.status === 404) {
            throw new Error(errData?.error || `K zadanému datu (${dateStr}) nebylo v lokální databázi nalezeno žádné platné znění předpisu.`);
          }
          throw new Error(errData?.error || `HTTP Error ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        if (data.success) {
          setDateWordingResult({
            version: data.version || null,
            sections: data.sections || [],
            validity: data.validity || 'CURRENT',
            requestedDate: data.requestedDate || dateStr,
          });
        }
        setDateWordingLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch wording at date:', err);
        setDateWordingError(err.message || 'Chyba při načítání znění k datu.');
        setDateWordingResult(null);
        setDateWordingLoading(false);
      });
  };

  // Trigger fetch wording when switching to 'date' mode
  const handleModeChange = (mode: WordingMode) => {
    setWordingMode(mode);
    if (mode === 'date' && !dateWordingResult && !dateWordingLoading) {
      fetchWordingAtDate(targetDate);
    }
  };

  const handleCopyCitation = (sec: any, isHistorical = false, versionNum?: string) => {
    const actTitle = selectedLaw?.shortTitle || selectedLaw?.title || 'Zákon';
    const citationText = `Dle ${sec.sectionNumber} zákona č. ${selectedLaw?.actCode} (${actTitle})${
      isHistorical ? ` ve znění verze ${versionNum || ''}` : ''
    }: "${sec.content}"`;

    navigator.clipboard.writeText(citationText);
    setCopiedId(sec.id || sec.sectionNumber);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Determine current display list of sections depending on active mode
  let activeSections: Section[] = [];
  if (wordingMode === 'current') {
    activeSections = selectedLaw?.sections || [];
  } else if (wordingMode === 'date') {
    activeSections = dateWordingResult?.sections || [];
  } else if (wordingMode === 'history' && selectedHistoricalVersion) {
    const snap = selectedHistoricalVersion.contentSnapshot;
    if (Array.isArray(snap)) {
      activeSections = snap;
    } else if (snap && typeof snap === 'object' && Array.isArray(snap.sections)) {
      activeSections = snap.sections;
    } else {
      activeSections = selectedLaw?.sections || [];
    }
  }

  // Categorize sections inside current view
  const getSectionCategory = (secNum: string): string => {
    const cleanNum = parseInt(secNum.replace(/[^0-9]/g, ''), 10);
    if (isNaN(cleanNum)) return 'Obecná ustanovení';

    if (selectedLaw?.actCode === '89/2012') {
      if (cleanNum >= 855 && cleanNum <= 859) return 'Rodičovská odpovědnost';
      if (cleanNum >= 888 && cleanNum <= 891) return 'Styk s dítětem';
      if (cleanNum >= 906 && cleanNum <= 909) return 'Péče a svěření';
      if (cleanNum >= 910 && cleanNum <= 923) return 'Výživné dětí';
    }
    if (selectedLaw?.actCode === '359/1999') {
      if (cleanNum <= 10) return 'Základní ustanovení SPOD';
      if (cleanNum <= 20) return 'Opatření k ochraně dětí';
      return 'Výkon pěstounské a ústavní péče';
    }
    if (selectedLaw?.actCode === '292/2013') {
      if (cleanNum >= 452 && cleanNum <= 470) return 'Předběžná opatření v péči soudu o nezletilé';
      if (cleanNum >= 471 && cleanNum <= 507) return 'Řízení ve věcech péče soudu o nezletilé';
      return 'Zvláštní soudní řízení';
    }
    if (selectedLaw?.actCode === '99/1963') {
      if (cleanNum <= 50) return 'Účastníci a zastoupení';
      if (cleanNum >= 74 && cleanNum <= 80) return 'Předběžná opatření';
      return 'Postup v občanském soudním řízení';
    }
    return 'Ostatní ustanovení';
  };

  // Filter sections based on search and optional category
  const filteredSections = activeSections.filter((sec) => {
    const matchesCategory =
      selectedCategory === 'Vše' || getSectionCategory(sec.sectionNumber) === selectedCategory;

    const lowerSearch = searchTerm.toLowerCase();
    const matchesSearch =
      sec.sectionNumber.toLowerCase().includes(lowerSearch) ||
      (sec.title && sec.title.toLowerCase().includes(lowerSearch)) ||
      sec.content.toLowerCase().includes(lowerSearch) ||
      (sec.practicalNote && sec.practicalNote.toLowerCase().includes(lowerSearch)) ||
      (sec.courtRelevance && sec.courtRelevance.toLowerCase().includes(lowerSearch));

    return matchesCategory && matchesSearch;
  });

  const categories = ['Vše'];
  if (selectedLaw) {
    const foundCats = Array.from(
      new Set(selectedLaw.sections?.map((s) => getSectionCategory(s.sectionNumber)) || [])
    );
    foundCats.forEach((c) => {
      if (!categories.includes(c)) categories.push(c);
    });
  }

  return {
    activePortalTab,
    setActivePortalTab,
    laws,
    selectedLawCode,
    setSelectedLawCode,
    selectedLaw,
    loading,
    errorStatus,
    errorMessage,
    copiedId,
    billsData,
    billsLoading,
    wordingMode,
    targetDate,
    setTargetDate,
    dateWordingLoading,
    dateWordingError,
    dateWordingResult,
    searchTerm,
    setSearchTerm,
    selectedCategory,
    setSelectedCategory,
    selectedHistoricalVersion,
    setSelectedHistoricalVersion,
    fetchWordingAtDate,
    handleModeChange,
    handleCopyCitation,
    filteredSections,
    categories,
    getSectionCategory,
  };
};

export type StateLawsState = ReturnType<typeof useStateLaws>;
