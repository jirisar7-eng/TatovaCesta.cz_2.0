import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import type { LawAct, SchedulerStatus, SyncAudit } from './types';

export const useEsbirkaAdminPanel = () => {
  const [schedulerStatus, setSchedulerStatus] = useState<SchedulerStatus | null>(null);
  const [audits, setAudits] = useState<SyncAudit[]>([]);
  const [laws, setLaws] = useState<LawAct[]>([]);
  const [selectedLaw, setSelectedLaw] = useState<LawAct | null>(null);
  const [selectedLawCode, setSelectedLawCode] = useState<string | null>(null);

  // Loading & error states
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [loadingAudits, setLoadingAudits] = useState(true);
  const [loadingLaws, setLoadingLaws] = useState(true);
  const [loadingLawDetails, setLoadingLawDetails] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState<any | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Tab within the panel
  const [activeSubTab, setActiveSubTab] = useState<'status' | 'laws' | 'versions' | 'audits' | 'stats'>('status');

  // Manual Sync fields
  const [manualActCode, setManualActCode] = useState<string>('89/2012');
  const [customCislo, setCustomCislo] = useState<string>('');
  const [customRok, setCustomRok] = useState<string>('');
  const [useCustomAct, setUseCustomAct] = useState<boolean>(false);

  const fetchStatus = async () => {
    try {
      setLoadingStatus(true);
      const res = await apiFetch('/api/admin/esbirka/scheduler/status');
      const data = await res.json();
      if (data.success) {
        setSchedulerStatus(data.status);
      } else {
        setError(data.error || 'Nepodařilo se načíst stav plánovače.');
      }
    } catch (err: any) {
      setError(err?.message || 'Chyba při komunikaci se serverem.');
    } finally {
      setLoadingStatus(false);
    }
  };

  const fetchAudits = async () => {
    try {
      setLoadingAudits(true);
      const res = await apiFetch('/api/admin/esbirka/audits?limit=50');
      const data = await res.json();
      if (data.success) {
        setAudits(data.audits);
      }
    } catch (err) {
      console.error('Chyba při načítání auditů:', err);
    } finally {
      setLoadingAudits(false);
    }
  };

  const fetchLaws = async () => {
    try {
      setLoadingLaws(true);
      const res = await apiFetch('/api/admin/esbirka/laws');
      const data = await res.json();
      if (data.success) {
        setLaws(data.laws);
      }
    } catch (err) {
      console.error('Chyba při načítání zákonů:', err);
    } finally {
      setLoadingLaws(false);
    }
  };

  const fetchLawDetails = async (code: string) => {
    try {
      setLoadingLawDetails(true);
      const urlFriendlyCode = code.replace('/', '-');
      const res = await apiFetch(`/api/admin/esbirka/laws/${urlFriendlyCode}`);
      const data = await res.json();
      if (data.success) {
        setSelectedLaw(data.law);
      }
    } catch (err) {
      console.error('Chyba při načítání detailů zákona:', err);
    } finally {
      setLoadingLawDetails(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchAudits();
    fetchLaws();
  }, []);

  useEffect(() => {
    if (selectedLawCode) {
      fetchLawDetails(selectedLawCode);
    } else {
      setSelectedLaw(null);
    }
  }, [selectedLawCode]);

  const handleManualSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncing(true);
    setSyncSuccess(null);
    setSyncError(null);

    let payload: any = {};
    if (useCustomAct) {
      if (!customCislo || !customRok) {
        setSyncError('Prosím zadejte číslo a rok předpisu.');
        setSyncing(false);
        return;
      }
      payload = {
        cislo: Number(customCislo),
        rok: Number(customRok),
      };
    } else {
      payload = {
        actCode: manualActCode,
      };
    }

    try {
      const res = await apiFetch('/api/esbirka/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setSyncSuccess(data.result);
        // Refresh data
        fetchStatus();
        fetchAudits();
        fetchLaws();
        if (selectedLawCode) {
          fetchLawDetails(selectedLawCode);
        }
      } else {
        setSyncError(data.error || 'Synchronizace selhala.');
      }
    } catch (err: any) {
      setSyncError(err?.message || 'Chyba sítě při požadavku na synchronizaci.');
    } finally {
      setSyncing(false);
    }
  };

  const getSyncStats = () => {
    if (audits.length === 0) return { successRate: null, total: 0, success: 0, failed: 0, unchanged: 0, skipped: 0 };
    const total = audits.length;
    const success = audits.filter(a => a.status === 'SUCCESS').length;
    const unchanged = audits.filter(a => a.status === 'UNCHANGED').length;
    const skipped = audits.filter(a => a.status === 'SKIPPED').length;
    const failed = audits.filter(a => a.status === 'FAILED' || a.status === 'RATE_LIMITED' || a.status === 'QUOTA_EXCEEDED').length;
    const successRate = total > 0 ? Math.round(((success + unchanged + skipped) / total) * 100) : null;

    return { successRate, total, success, failed, unchanged, skipped };
  };

  const stats = getSyncStats();

  return {
    schedulerStatus,
    audits,
    laws,
    selectedLaw,
    selectedLawCode,
    setSelectedLawCode,
    loadingStatus,
    loadingAudits,
    loadingLaws,
    loadingLawDetails,
    syncing,
    error,
    syncSuccess,
    syncError,
    activeSubTab,
    setActiveSubTab,
    manualActCode,
    setManualActCode,
    customCislo,
    setCustomCislo,
    customRok,
    setCustomRok,
    useCustomAct,
    setUseCustomAct,
    fetchStatus,
    fetchAudits,
    fetchLaws,
    fetchLawDetails,
    handleManualSync,
    stats,
  };
};

export type EsbirkaAdminPanelState = ReturnType<typeof useEsbirkaAdminPanel>;
