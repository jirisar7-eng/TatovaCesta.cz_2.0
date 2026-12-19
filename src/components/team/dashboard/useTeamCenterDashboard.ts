import { useState, useEffect } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import { useAuth } from '../../../context/AuthContext';
import type { Ticket, Volunteer, TeamStats, ModerationSubject, ModerationReview, KnowledgeItem } from './types';

export const useTeamCenterDashboard = () => {
  const { currentUser, hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'tickets' | 'moderation' | 'volunteers' | 'knowledge'>('overview');
  const [ticketView, setTicketView] = useState<'my' | 'triage' | 'all'>('my');

  const [stats, setStats] = useState<TeamStats>({
    totalOpen: 0,
    unassignedTriage: 0,
    myAssigned: 0,
    resolvedCount: 0,
    pendingSubjects: 0,
    pendingReviews: 0,
  });

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [knowledgeItems, setKnowledgeItems] = useState<KnowledgeItem[]>([]);
  const [loadError, setLoadError] = useState('');
  const [actionMessage, setActionMessage] = useState('');
  const [moderationSubjects, setModerationSubjects] = useState<ModerationSubject[]>([]);
  const [moderationReviews, setModerationReviews] = useState<ModerationReview[]>([]);
  const [canModerateSubjects, setCanModerateSubjects] = useState(false);
  const [canModerateReviews, setCanModerateReviews] = useState(false);
  const [knowledgeForm, setKnowledgeForm] = useState({ id: '', title: '', category: 'Metodika', summary: '', content: '' });
  const [savingKnowledge, setSavingKnowledge] = useState(false);

  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Reply / Note composer state
  const [replyContent, setReplyContent] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [newStatusOnReply, setNewStatusOnReply] = useState<string>('');
  const [sendingReply, setSendingReply] = useState(false);

  // Assign modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const isCoordinatorOrAdmin =
    hasRole('ADMIN') || hasRole('SUPER_ADMIN') || hasRole('SUPER_ADMIN_OWNER') || hasRole('SYSTEM_ADMIN') ||
    ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN'].includes(currentUser?.role || '');

  // Load initial stats and data
  useEffect(() => {
    loadStats();
    loadVolunteers();
    loadKnowledge();
    loadModeration();
  }, []);

  useEffect(() => {
    if (activeTab === 'tickets') {
      loadTickets();
    }
  }, [activeTab, ticketView, statusFilter, categoryFilter, searchQuery]);

  const loadStats = async () => {
    try {
      const res = await apiFetch('/api/team/stats');
      if (res.ok) { setStats(await res.json()); }
      else setLoadError('Statistiky se nepodařilo načíst. Zobrazená čísla nemusí být aktuální.');
    } catch { setLoadError('Statistiky se nepodařilo načíst. Zobrazená čísla nemusí být aktuální.'); }
  };

  const loadVolunteers = async () => {
    try {
      const res = await apiFetch('/api/team/volunteers');
      if (res.ok) { setVolunteers(await res.json()); }
      else setLoadError('Seznam týmu se nepodařilo načíst.');
    } catch { setLoadError('Seznam týmu se nepodařilo načíst.'); }
  };

  const loadKnowledge = async () => {
    try {
      const res = await apiFetch('/api/team/knowledge');
      if (res.ok) { setKnowledgeItems(await res.json()); }
      else setLoadError('Znalostní bázi se nepodařilo načíst.');
    } catch { setLoadError('Znalostní bázi se nepodařilo načíst.'); }
  };

  const loadTickets = async () => {
    setLoading(true);
    try {
      let endpoint = '/api/team/tickets/assigned';
      if (ticketView === 'triage') {
        endpoint = '/api/team/tickets/triage';
      } else if (ticketView === 'all') {
        const params = new URLSearchParams();
        if (statusFilter !== 'all') params.append('status', statusFilter);
        if (categoryFilter !== 'all') params.append('category', categoryFilter);
        if (searchQuery) params.append('search', searchQuery);
        endpoint = `/api/team/tickets/all?${params.toString()}`;
      } else {
        if (statusFilter !== 'all') {
          endpoint += `?status=${statusFilter}`;
        }
      }

      const res = await apiFetch(endpoint);
      if (res.ok) {
        const data = await res.json();
        setTickets(data);
      }
    } catch (err) {
      console.error('Failed to load tickets:', err);
    } finally {
      setLoading(false);
    }
  };

  const openTicketDetail = async (ticketId: string) => {
    try {
      const res = await apiFetch(`/api/team/tickets/${ticketId}`);
      if (res.ok) {
        const fullTicket = await res.json();
        setSelectedTicket(fullTicket);
        setReplyContent('');
        setIsInternalNote(false);
        setNewStatusOnReply(fullTicket.status);
      }
    } catch (err) {
      setActionMessage('Detail tiketu se nepodařilo načíst.');
    }
  };

  const handleSelfAssign = async (ticketId: string) => {
    try {
      const res = await apiFetch(`/api/team/tickets/${ticketId}/self-assign`, {
        method: 'POST',
      });
      if (res.ok) {
        await loadStats();
        if (activeTab === 'tickets') await loadTickets();
        if (selectedTicket && selectedTicket.id === ticketId) {
          await openTicketDetail(ticketId);
        }
      }
    } catch (err) {
      setActionMessage('Tiket se nepodařilo převzít.');
    }
  };

  const handleAssignTicket = async () => {
    if (!selectedTicket) return;
    setAssigning(true);
    try {
      const res = await apiFetch(`/api/team/tickets/${selectedTicket.id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedToId: selectedAssigneeId || null }),
      });
      if (res.ok) {
        setShowAssignModal(false);
        await loadStats();
        await loadTickets();
        await openTicketDetail(selectedTicket.id);
      }
    } catch (err) {
      setActionMessage('Přiřazení se nepodařilo uložit.');
    } finally {
      setAssigning(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyContent.trim()) return;

    setSendingReply(true);
    try {
      const res = await apiFetch(`/api/team/tickets/${selectedTicket.id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyContent,
          isInternal: isInternalNote,
          newStatus: newStatusOnReply || undefined,
        }),
      });

      if (res.ok) {
        setReplyContent('');
        await openTicketDetail(selectedTicket.id);
        await loadStats();
      }
    } catch (err) {
      setActionMessage('Odpověď se nepodařila odeslat.');
    } finally {
      setSendingReply(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedTicket) return;
    try {
      const res = await apiFetch(`/api/team/tickets/${selectedTicket.id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await openTicketDetail(selectedTicket.id);
        await loadStats();
      }
    } catch (err) {
      setActionMessage('Stav tiketu se nepodařilo změnit.');
    }
  };

  const loadModeration = async () => {
    try {
      const res = await apiFetch('/api/team/moderation/pending');
      if (res.ok) {
        const data = await res.json();
        setModerationSubjects(data.subjects || []);
        setModerationReviews(data.reviews || []);
        setCanModerateSubjects(!!data.canSubjects);
        setCanModerateReviews(!!data.canReviews);
      }
    } catch { /* moderace je doplňková, chyba se ukáže prázdnou frontou jen s oprávněním */ }
  };

  const decideModeration = async (kind: 'subjects' | 'reviews', id: string, decision: 'approve' | 'reject', rejectionReason?: string) => {
    setActionMessage('');
    try {
      const res = await apiFetch(`/api/team/moderation/${kind}/${id}/decision`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, rejectionReason }),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); setActionMessage(d.error || 'Rozhodnutí se nepodařilo uložit.'); return; }
      setActionMessage(decision === 'approve' ? 'Schváleno.' : 'Zamítnuto.');
      await loadModeration(); await loadStats();
    } catch { setActionMessage('Rozhodnutí se nepodařilo uložit.'); }
  };

  const saveKnowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!knowledgeForm.title.trim() || !knowledgeForm.content.trim()) return;
    setSavingKnowledge(true); setActionMessage('');
    try {
      const res = await apiFetch(knowledgeForm.id ? `/api/team/knowledge/${knowledgeForm.id}` : '/api/team/knowledge', {
        method: knowledgeForm.id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(knowledgeForm),
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); setActionMessage(d.error || 'Metodiku se nepodařilo uložit.'); return; }
      setKnowledgeForm({ id: '', title: '', category: 'Metodika', summary: '', content: '' });
      setActionMessage('Metodika uložena.');
      await loadKnowledge();
    } catch { setActionMessage('Metodiku se nepodařilo uložit.'); }
    finally { setSavingKnowledge(false); }
  };

  const deleteKnowledge = async (id: string) => {
    setActionMessage('');
    try {
      const res = await apiFetch(`/api/team/knowledge/${id}`, { method: 'DELETE' });
      if (!res.ok) { const d = await res.json().catch(() => ({})); setActionMessage(d.error || 'Položku se nepodařilo smazat.'); return; }
      setActionMessage('Položka smazána.');
      await loadKnowledge();
    } catch { setActionMessage('Položku se nepodařilo smazat.'); }
  };

  return {
    currentUser,
    loadError, actionMessage,
    moderationSubjects, moderationReviews, canModerateSubjects, canModerateReviews, decideModeration,
    knowledgeForm, setKnowledgeForm, savingKnowledge, saveKnowledge, deleteKnowledge,
    activeTab,
    setActiveTab,
    ticketView,
    setTicketView,
    stats,
    tickets,
    selectedTicket,
    setSelectedTicket,
    volunteers,
    knowledgeItems,
    loading,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    replyContent,
    setReplyContent,
    isInternalNote,
    setIsInternalNote,
    newStatusOnReply,
    setNewStatusOnReply,
    sendingReply,
    showAssignModal,
    setShowAssignModal,
    selectedAssigneeId,
    setSelectedAssigneeId,
    assigning,
    isCoordinatorOrAdmin,
    loadTickets,
    openTicketDetail,
    handleSelfAssign,
    handleAssignTicket,
    handleSendReply,
    handleStatusChange,
  };
};

export type TeamCenterDashboardState = ReturnType<typeof useTeamCenterDashboard>;
