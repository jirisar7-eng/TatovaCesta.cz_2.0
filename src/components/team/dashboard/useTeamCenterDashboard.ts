import { useState, useEffect } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import { useAuth } from '../../../context/AuthContext';
import type { Ticket, Volunteer, TeamStats } from './types';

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
  const [knowledgeItems, setKnowledgeItems] = useState<any[]>([]);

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
    hasRole('ADMIN') ||
    hasRole('SUPER_ADMIN') ||
    hasRole('SYSTEM_ADMIN') ||
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'SUPER_ADMIN';

  // Load initial stats and data
  useEffect(() => {
    loadStats();
    loadVolunteers();
    loadKnowledge();
  }, []);

  useEffect(() => {
    if (activeTab === 'tickets') {
      loadTickets();
    }
  }, [activeTab, ticketView, statusFilter, categoryFilter, searchQuery]);

  const loadStats = async () => {
    try {
      const res = await apiFetch('/api/team/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.warn('Failed to load team stats:', err);
    }
  };

  const loadVolunteers = async () => {
    try {
      const res = await apiFetch('/api/team/volunteers');
      if (res.ok) {
        const data = await res.json();
        setVolunteers(data);
      }
    } catch (err) {
      console.warn('Failed to load volunteers:', err);
    }
  };

  const loadKnowledge = async () => {
    try {
      const res = await apiFetch('/api/team/knowledge');
      if (res.ok) {
        const data = await res.json();
        setKnowledgeItems(data);
      }
    } catch (err) {
      console.warn('Failed to load knowledge base:', err);
    }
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
      console.error('Failed to load ticket detail:', err);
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
      console.error('Self-assign failed:', err);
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
      console.error('Assign failed:', err);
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
      console.error('Send reply failed:', err);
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
      console.error('Status update failed:', err);
    }
  };

  return {
    currentUser,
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
