import { apiFetch } from '../../../utils/apiClient';
import React, { useState, useEffect } from 'react';
import {
  Users, Home, Calendar, Handshake, MessageSquare, Repeat,
  DollarSign, Folder, Backpack, BookOpen, Send, BarChart2,
  Download, Settings,
} from 'lucide-react';

export const useCoParent = () => {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [space, setSpace] = useState<any>(null);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form states for interactive actions
  const [newMessage, setNewMessage] = useState<string>('');
  const [newExpense, setNewExpense] = useState({ title: '', amount: '', category: 'GENERAL' });
  const [newRequest, setNewRequest] = useState({ type: 'SCHEDULE_CHANGE', details: '' });
  const [newAgreement, setNewAgreement] = useState({ title: '', content: '' });

  // Invite & Pairing & AI Judgment Import states
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteResult, setInviteResult] = useState<any>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showJudgmentModal, setShowJudgmentModal] = useState(false);
  const [pairCodeInput, setPairCodeInput] = useState('');
  const [members, setMembers] = useState<any[]>([]);

  // Print view state
  const [isPrintingAudit, setIsPrintingAudit] = useState<boolean>(false);
  const [auditDataForPrint, setAuditDataForPrint] = useState<any>(null);

  // Handover Log state & Case File Notice
  const [newHandover, setNewHandover] = useState({
    date: new Date().toISOString().slice(0, 10),
    time: '16:00',
    location: '',
    status: 'COMPLETED_OK',
    note: ''
  });
  const [handoverLogs, setHandoverLogs] = useState<any[]>([]);
  const [caseFileNotice, setCaseFileNotice] = useState<string | null>(null);

  const getAuthHeaders = (contentType?: string): Record<string, string> => {
    const token = localStorage.getItem('tatovacesta_auth_token') || sessionStorage.getItem('tatovacesta_auth_token') || localStorage.getItem('token');
    const headers: Record<string, string> = {};
    if (contentType) {
      headers['Content-Type'] = contentType;
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  };

  const fetchHandoverLogs = async () => {
    try {
      const res = await apiFetch('/api/incidents?category=handover', {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        const body = await res.json();
        if (body.data) setHandoverLogs(body.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchHandoverLogs();
  }, []);

  const handleCreateHandoverLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHandover.date || !newHandover.location) {
      alert('Vyplňte prosím datum a místo předání.');
      return;
    }
    const statusText = newHandover.status === 'COMPLETED_OK' ? 'Proběhlo bez výhrad' : newHandover.status === 'DELAYED' ? 'Zpoždění' : 'Neproběhlo / Odmítnuto';
    const title = `Předání dítěte — ${statusText}`;
    const description = `Čas: ${newHandover.time}\nMísto: ${newHandover.location}\nStav: ${statusText}\nPoznámka: ${newHandover.note || 'Bez poznámky'}`;

    try {
      const res = await apiFetch('/api/incidents', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({
          title,
          description,
          date: `${newHandover.date}T${newHandover.time || '12:00'}:00`,
          category: 'handover'
        })
      });
      if (res.ok) {
        setNewHandover({
          date: new Date().toISOString().slice(0, 10),
          time: '16:00',
          location: '',
          status: 'COMPLETED_OK',
          note: ''
        });
        fetchHandoverLogs();
      } else {
        const localEntry = {
          id: `local_inc_${Date.now()}`,
          title,
          description,
          date: `${newHandover.date}T${newHandover.time || '12:00'}:00`,
          category: 'handover'
        };
        setHandoverLogs(prev => [localEntry, ...prev]);
        setNewHandover({
          date: new Date().toISOString().slice(0, 10),
          time: '16:00',
          location: '',
          status: 'COMPLETED_OK',
          note: ''
        });
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleDeleteHandoverLog = async (id: string) => {
    if (!confirm('Opravdu chcete smazat tento záznam předání?')) return;
    try {
      await apiFetch(`/api/incidents/${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include'
      });
    } catch (e) {
      console.error(e);
    }
    setHandoverLogs(prev => prev.filter(item => item.id !== id));
  };

  const handleSaveToCaseFile = async (title: string, category: string, content: string) => {
    try {
      const res = await apiFetch('/api/case-files', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ title, category, content })
      });
      if (res.ok) {
        setCaseFileNotice(`Úspěšně uloženo do Osobního spisu: "${title}"`);
      } else {
        setCaseFileNotice(`Záznam připraven pro Osobní spis: "${title}"`);
      }
    } catch (e) {
      setCaseFileNotice(`Záznam připraven pro Osobní spis: "${title}"`);
    }
    setTimeout(() => setCaseFileNotice(null), 4000);
  };


  const fetchMembers = async () => {
    if (!space?.id) return;
    try {
      const res = await apiFetch(`/api/coparent/members?spaceId=${space.id}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setMembers(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (space?.id) {
      fetchMembers();
    }
  }, [space?.id]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!space || !inviteEmail) return;
    try {
      const res = await apiFetch('/api/coparent/invite/create', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ spaceId: space.id, email: inviteEmail })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při vytváření pozvánky.');
      setInviteResult(data);
      setInviteEmail('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pairCodeInput.trim()) return;
    try {
      const res = await apiFetch('/api/coparent/invite/accept', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ code: pairCodeInput.trim().toUpperCase() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při přijímání pozvánky.');
      alert('Úspěšně propojeno se spolurodičovským prostorem!');
      setPairCodeInput('');
      fetchCoParentData();
      fetchMembers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const fetchCoParentData = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/coparent/dashboard', {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(data.error || 'Připravujeme váš Spolurodičovský prostor...');
      }
      setDashboard(data);
      setSpace(data.space);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Připravujeme váš Spolurodičovský prostor...');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoParentData();
  }, []);

  const handleConflictModeChange = async (mode: string) => {
    try {
      if (!space) return;
      const res = await apiFetch('/api/coparent/conflict-mode', {
        method: 'PUT',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ spaceId: space.id, conflictMode: mode })
      });
      if (!res.ok) throw new Error('Chyba při změně režimu konfliktu.');
      await fetchCoParentData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !space) return;
    try {
      const res = await apiFetch('/api/coparent/messages', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ spaceId: space.id, content: newMessage })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při odesílání zprávy.');
      setNewMessage('');
      await fetchCoParentData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount || !space) return;
    try {
      const res = await apiFetch('/api/coparent/expenses', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ 
          spaceId: space.id, 
          title: newExpense.title, 
          amount: parseFloat(newExpense.amount),
          category: newExpense.category 
        })
      });
      if (!res.ok) throw new Error('Chyba při přidávání výdaje.');
      setNewExpense({ title: '', amount: '', category: 'GENERAL' });
      await fetchCoParentData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRequest.details || !space) return;
    try {
      const res = await apiFetch('/api/coparent/requests', {
        method: 'POST',
        headers: getAuthHeaders('application/json'),
        credentials: 'include',
        body: JSON.stringify({ 
          spaceId: space.id, 
          type: newRequest.type, 
          details: newRequest.details 
        })
      });
      if (!res.ok) throw new Error('Chyba při vytváření žádosti.');
      setNewRequest({ type: 'SCHEDULE_CHANGE', details: '' });
      await fetchCoParentData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleExportData = async () => {
    if (!space) return;
    try {
      const res = await apiFetch(`/api/coparent/export?spaceId=${space.id}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Chyba při generování exportu.');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `coparent-audit-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleShowPrintAudit = async () => {
    if (!space) return;
    try {
      const res = await apiFetch(`/api/coparent/export?spaceId=${space.id}`, {
        headers: getAuthHeaders(),
        credentials: 'include'
      });
      if (!res.ok) throw new Error('Chyba při načítání dat pro audit.');
      const data = await res.json();
      setAuditDataForPrint(data);
      setIsPrintingAudit(true);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const tabs = [
    { key: 'overview', label: 'Přehled', icon: Home },
    { key: 'children', label: 'Děti', icon: Users },
    { key: 'calendar', label: 'Kalendář', icon: Calendar },
    { key: 'agreements', label: 'Dohody', icon: Handshake },
    { key: 'messages', label: 'Komunikace', icon: MessageSquare },
    { key: 'handovers', label: 'Deník předávání', icon: Repeat },
    { key: 'expenses', label: 'Výdaje', icon: DollarSign },
    { key: 'documents', label: 'Dokumenty', icon: Folder },
    { key: 'items', label: 'Věci dítěte', icon: Backpack },
    { key: 'daily', label: 'Denní záznamy', icon: BookOpen },
    { key: 'requests', label: 'Žádosti', icon: Send },
    { key: 'stats', label: 'Statistiky', icon: BarChart2 },
    { key: 'export', label: 'Export záznamů', icon: Download },
    { key: 'settings', label: 'Nastavení', icon: Settings },
  ];

  const conflictMode = dashboard?.conflictMode || 'COOPERATION';

  return {
    activeTab, setActiveTab, space, dashboard,
    loading, error, setError, newMessage,
    setNewMessage, newExpense, setNewExpense, newRequest,
    setNewRequest, newAgreement, setNewAgreement, inviteEmail,
    setInviteEmail, inviteResult, showInviteModal, setShowInviteModal,
    showJudgmentModal, setShowJudgmentModal, pairCodeInput, setPairCodeInput,
    members, isPrintingAudit, setIsPrintingAudit, auditDataForPrint,
    setAuditDataForPrint, newHandover, setNewHandover, handoverLogs,
    caseFileNotice, fetchHandoverLogs, handleCreateHandoverLog, handleDeleteHandoverLog,
    handleSaveToCaseFile, fetchMembers, handleCreateInvite, handleAcceptInvite,
    fetchCoParentData, handleConflictModeChange, handleSendMessage, handleCreateExpense,
    handleCreateRequest, handleExportData, handleShowPrintAudit, tabs,
    conflictMode,
  };
};

export type CoParentState = ReturnType<typeof useCoParent>;
