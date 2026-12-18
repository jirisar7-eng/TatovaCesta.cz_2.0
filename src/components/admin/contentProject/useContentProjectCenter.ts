import React, { useState, useEffect } from 'react';
import type {
  ProjectControlOverview,
  ProjectTaskItem,
  ProjectTaskStatus,
  ProjectTaskPriority,
  ProjectTaskCategory,
  PortalContentItem,
  AuditRecommendationItem,
  ProjectPhaseItem,
} from '../../../types/projectControl';
import { useAuth } from '../../../context/AuthContext';
import type { SubTab } from './types';

export const useContentProjectCenter = () => {
  const { currentUser, hasRole } = useAuth();

  const [activeSubTab, setActiveSubTab] = useState<SubTab>('overview');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [overview, setOverview] = useState<ProjectControlOverview | null>(null);
  const [contentCatalog, setContentCatalog] = useState<PortalContentItem[]>([]);
  const [recommendations, setRecommendations] = useState<AuditRecommendationItem[]>([]);
  const [phases, setPhases] = useState<ProjectPhaseItem[]>([]);
  const [tasks, setTasks] = useState<ProjectTaskItem[]>([]);

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedPriority, setSelectedPriority] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Modal / Form state for creating a new task
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskStatus, setNewTaskStatus] = useState<ProjectTaskStatus>('IDEA');
  const [newTaskPriority, setNewTaskPriority] = useState<ProjectTaskPriority>('P2_MEDIUM');
  const [newTaskCategory, setNewTaskCategory] = useState<ProjectTaskCategory>('CONTENT');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, contentRes, recsRes, phasesRes, tasksRes] = await Promise.all([
        fetch('/api/admin/project-control/overview'),
        fetch('/api/admin/project-control/content'),
        fetch('/api/admin/project-control/recommendations'),
        fetch('/api/admin/project-control/phases'),
        fetch('/api/admin/project-control/tasks'),
      ]);

      const [overviewData, contentData, recsData, phasesData, tasksData] = await Promise.all([
        overviewRes.json(),
        contentRes.json(),
        recsRes.json(),
        phasesRes.json(),
        tasksRes.json(),
      ]);

      if (overviewData.success) setOverview(overviewData.data);
      if (contentData.success) setContentCatalog(contentData.data);
      if (recsData.success) setRecommendations(recsData.data);
      if (phasesData.success) setPhases(phasesData.data);
      if (tasksData.success) setTasks(tasksData.data);
    } catch (err: any) {
      console.error('Error loading project control data:', err);
      setError('Nepodařilo se načíst data řídicího centra. Zkontrolujte připojení k serveru.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/project-control/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle,
          description: newTaskDesc,
          status: newTaskStatus,
          priority: newTaskPriority,
          category: newTaskCategory,
          assignedToName: newTaskAssignee,
          notes: newTaskNotes,
        }),
      });

      const json = await res.json();
      if (json.success) {
        setIsCreateModalOpen(false);
        setNewTaskTitle('');
        setNewTaskDesc('');
        setNewTaskNotes('');
        setNewTaskAssignee('');
        fetchData();
      } else {
        alert(json.error || 'Chyba při vytváření úkolu.');
      }
    } catch (err: any) {
      alert('Chyba při komunikaci se serverem: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (taskId: string, newStatus: ProjectTaskStatus) => {
    try {
      const res = await fetch(`/api/admin/project-control/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (json.success) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
        );
        fetchData();
      }
    } catch (err) {
      console.error('Error updating task status:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Opravdu chcete tento úkol / nápad odstranit?')) return;
    try {
      const res = await fetch(`/api/admin/project-control/tasks/${taskId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        fetchData();
      }
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  const filteredTasks = tasks.filter((t) => {
    if (selectedStatus !== 'ALL' && t.status !== selectedStatus) return false;
    if (selectedPriority !== 'ALL' && t.priority !== selectedPriority) return false;
    if (selectedCategory !== 'ALL' && t.category !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.assignedToName && t.assignedToName.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const filteredContent = contentCatalog.filter((item) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        item.title.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredRecs = recommendations.filter((rec) => {
    if (selectedStatus !== 'ALL' && rec.status !== selectedStatus) return false;
    if (selectedPriority !== 'ALL' && rec.priority !== selectedPriority) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        rec.title.toLowerCase().includes(q) ||
        rec.description.toLowerCase().includes(q) ||
        rec.targetModule.toLowerCase().includes(q) ||
        rec.phase.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return {
    activeSubTab,
    setActiveSubTab,
    loading,
    error,
    overview,
    contentCatalog,
    recommendations,
    phases,
    tasks,
    searchQuery,
    setSearchQuery,
    selectedStatus,
    setSelectedStatus,
    selectedPriority,
    setSelectedPriority,
    selectedCategory,
    setSelectedCategory,
    isCreateModalOpen,
    setIsCreateModalOpen,
    newTaskTitle,
    setNewTaskTitle,
    newTaskDesc,
    setNewTaskDesc,
    newTaskStatus,
    setNewTaskStatus,
    newTaskPriority,
    setNewTaskPriority,
    newTaskCategory,
    setNewTaskCategory,
    newTaskAssignee,
    setNewTaskAssignee,
    newTaskNotes,
    setNewTaskNotes,
    isSubmitting,
    fetchData,
    handleCreateTask,
    handleUpdateStatus,
    handleDeleteTask,
    filteredTasks,
    filteredContent,
    filteredRecs,
  };
};

export type ContentProjectState = ReturnType<typeof useContentProjectCenter>;
