import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../utils/apiClient';
import { useAuth } from '../../context/AuthContext';
import { useOfflineSync } from '../../hooks/useOfflineSync';
import type { ClientCase } from '../../types';
import type { CaseTabKey } from './types';
import { createMyCaseHandlers } from './createMyCaseHandlers';

export const useMyCasePage = () => {
  const { currentUser } = useAuth();
  const offlineSync = useOfflineSync({ autoSyncOnOnline: true });
  const [activeTab, setActiveTab] = useState<CaseTabKey>('overview');
  const [cases, setCases] = useState<ClientCase[]>([]);
  const [activeCase, setActiveCase] = useState<ClientCase | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreatingCase, setIsCreatingCase] = useState<boolean>(false);
  const [isJudgmentImportOpen, setIsJudgmentImportOpen] = useState<boolean>(false);
  const [newCaseTitle, setNewCaseTitle] = useState<string>('');
  const [newCaseNumber, setNewCaseNumber] = useState<string>('');
  const [newCourt, setNewCourt] = useState<string>('');
  const [newCareType, setNewCareType] = useState<string>('');

  const token = localStorage.getItem('tatovacesta_auth_token');
  const authHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    authHeaders['Authorization'] = `Bearer ${token}`;
  }

  const loadCases = async () => {
    if (!currentUser) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/api/cases', { credentials: 'include', headers: authHeaders });
      if (!res.ok) {
        throw new Error(`Nepodařilo se načíst spisy (kód: ${res.status})`);
      }
      const _resData = await res.json();
      const data: ClientCase[] = _resData.success ? _resData.data : _resData;
      setCases(data);
      if (data.length > 0) {
        // preserve selected case or pick first
        setActiveCase((prev) => (prev ? data.find((c) => c.id === prev.id) || data[0] : data[0]));
      } else {
        setActiveCase(null);
      }
    } catch (err: any) {
      console.error('Chyba načítání spisu:', err);
      setError(err.message || 'Chyba serveru při načítání spisu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, [currentUser?.id]);

  // Case creation
  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaseTitle.trim()) return;
    try {
      const res = await apiFetch('/api/cases', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: newCaseTitle,
          caseNumber: newCaseNumber,
          court: newCourt,
          currentCareType: newCareType || null,
        }),
      });
      if (!res.ok) throw new Error('Chyba při zakládání spisu.');
      const result = await res.json();
    const created = result.success ? result.data : result;
      setCases((prev) => [created, ...prev]);
      setActiveCase(created);
      setIsCreatingCase(false);
      setNewCaseTitle('');
      setNewCaseNumber('');
      setNewCourt('');
      setNewCareType('');
    } catch (err: any) {
      alert(`Chyba: ${err.message}`);
    }
  };

  // Case update
  const handleUpdateCase = async (data: Partial<ClientCase>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Chyba aktualizace spisu.');
    const result = await res.json();
    const updated = result.success ? result.data : result;
    setActiveCase(updated);
    setCases((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleCreateFictionalCase = async () => {
    const res = await apiFetch('/api/cases/fictional', { method: 'POST', headers: authHeaders });
    if (!res.ok) throw new Error('Nepodařilo se vytvořit fiktivní spis.');
    const result = await res.json();
    const created = result.success ? result.data : result;
    setCases((prev) => [created, ...prev]);
    setActiveCase(created);
    setActiveTab('overview');
  };

  const handleDeleteCase = async () => {
    if (!activeCase) return;
    if (!window.confirm(`Opravdu smazat spis „${activeCase.title}“ včetně všech záznamů? Akce je nevratná.`)) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}`, { method: 'DELETE', headers: authHeaders });
    if (!res.ok) throw new Error('Nepodařilo se smazat spis.');
    const remaining = cases.filter((c) => c.id !== activeCase.id);
    setCases(remaining);
    setActiveCase(remaining[0] || null);
  };

  const handlers = createMyCaseHandlers({
    activeCase,
    setActiveCase,
    setCases,
    authHeaders,
  });

  return {
    currentUser,
    offlineSync,
    activeTab,
    setActiveTab,
    cases,
    activeCase,
    setActiveCase,
    loading,
    error,
    isCreatingCase,
    setIsCreatingCase,
    isJudgmentImportOpen,
    setIsJudgmentImportOpen,
    newCaseTitle,
    setNewCaseTitle,
    newCaseNumber,
    setNewCaseNumber,
    newCourt,
    setNewCourt,
    newCareType,
    setNewCareType,
    loadCases,
    handleCreateCase,
    handleCreateFictionalCase,
    handleDeleteCase,
    handleUpdateCase,
    ...handlers,
  };
};
