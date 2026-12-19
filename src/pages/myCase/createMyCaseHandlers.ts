import type { Dispatch, SetStateAction } from 'react';
import { apiFetch } from '../../utils/apiClient';
import type {
  CaseChild,
  CaseDeadline,
  CaseEvent,
  CaseEvidence,
  CaseNote,
  CaseParticipant,
  CaseTask,
  CareArrangement,
  ClientCase,
} from '../../types';

interface MyCaseHandlersDeps {
  activeCase: ClientCase | null;
  setActiveCase: Dispatch<SetStateAction<ClientCase | null>>;
  setCases: Dispatch<SetStateAction<ClientCase[]>>;
  authHeaders: Record<string, string>;
}

export const createMyCaseHandlers = ({
  activeCase,
  setActiveCase,
  setCases,
  authHeaders,
}: MyCaseHandlersDeps) => {
  // Child handlers
  const handleAddChild = async (childData: Partial<CaseChild>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/children`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(childData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat dítě.');
    const result = await res.json();
    const newChild = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      children: [...(activeCase.children || []), newChild],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleUpdateChild = async (childId: string, childData: Partial<CaseChild>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/children/${childId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(childData),
    });
    if (!res.ok) throw new Error('Nepodařilo se upravit dítě.');
    const result = await res.json();
    const updatedChild = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      children: (activeCase.children || []).map((c) => (c.id === childId ? updatedChild : c)),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteChild = async (childId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/children/${childId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat dítě.');
    const updatedCase = {
      ...activeCase,
      children: (activeCase.children || []).filter((c) => c.id !== childId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Event handlers
  const handleAddEvent = async (eventData: Partial<CaseEvent>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/events`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(eventData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat událost.');
    const result = await res.json();
    const newEvt = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      events: [...(activeCase.events || []), newEvt],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/events/${eventId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat událost.');
    const updatedCase = {
      ...activeCase,
      events: (activeCase.events || []).filter((e) => e.id !== eventId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Document upload
  const handleUploadDoc = async (docData: {
    fileName: string;
    fileData?: string;
    category: string;
    notes?: string;
    mimeType?: string;
  }) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/documents`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(docData),
    });
    if (!res.ok) throw new Error('Nepodařilo se nahrát dokument.');
    const result = await res.json();
    const newDoc = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      documents: [newDoc, ...(activeCase.documents || [])],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/documents/${docId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat dokument.');
    const updatedCase = {
      ...activeCase,
      documents: (activeCase.documents || []).filter((d) => d.id !== docId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Participant handlers
  const handleAddParticipant = async (pData: Partial<CaseParticipant>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/participants`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(pData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat účastníka.');
    const result = await res.json();
    const newP = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      participants: [...(activeCase.participants || []), newP],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleUpdateParticipant = async (id: string, pData: Partial<CaseParticipant>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/participants/${id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(pData),
    });
    if (!res.ok) throw new Error('Nepodařilo se upravit účastníka.');
    const result = await res.json();
    const updatedP = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      participants: (activeCase.participants || []).map((p) => (p.id === id ? updatedP : p)),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteParticipant = async (id: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/participants/${id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat účastníka.');
    const updatedCase = {
      ...activeCase,
      participants: (activeCase.participants || []).filter((p) => p.id !== id),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Task & Deadline handlers
  const handleAddTask = async (tData: Partial<CaseTask>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/tasks`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(tData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat úkol.');
    const result = await res.json();
    const newT = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      tasks: [newT, ...(activeCase.tasks || [])],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleUpdateTask = async (taskId: string, tData: Partial<CaseTask>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/tasks/${taskId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(tData),
    });
    if (!res.ok) throw new Error('Nepodařilo se upravit úkol.');
    const result = await res.json();
    const updatedT = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      tasks: (activeCase.tasks || []).map((t) => (t.id === taskId ? updatedT : t)),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/tasks/${taskId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat úkol.');
    const updatedCase = {
      ...activeCase,
      tasks: (activeCase.tasks || []).filter((t) => t.id !== taskId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleAddDeadline = async (dlData: Partial<CaseDeadline>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/deadlines`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(dlData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat lhůtu.');
    const result = await res.json();
    const newDl = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      deadlines: [...(activeCase.deadlines || []), newDl],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleToggleDeadline = async (dlId: string) => {
    if (!activeCase) return;
    const target = (activeCase.deadlines || []).find((d) => d.id === dlId);
    if (!target) return;
    const res = await apiFetch(`/api/cases/deadlines/${dlId}/toggle`, {
      method: 'PATCH',
      headers: authHeaders,
      });
    if (!res.ok) throw new Error('Nepodařilo se změnit stav lhůty.');
    const result = await res.json();
    const updatedDl = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      deadlines: (activeCase.deadlines || []).map((d) => (d.id === dlId ? updatedDl : d)),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteDeadline = async (dlId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/deadlines/${dlId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat lhůtu.');
    const updatedCase = {
      ...activeCase,
      deadlines: (activeCase.deadlines || []).filter((d) => d.id !== dlId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Note handlers
  const handleAddNote = async (nData: Partial<CaseNote>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/notes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(nData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat poznámku.');
    const result = await res.json();
    const newN = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      notes: [newN, ...(activeCase.notes || [])],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleUpdateNote = async (noteId: string, nData: Partial<CaseNote>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/notes/${noteId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(nData),
    });
    if (!res.ok) throw new Error('Nepodařilo se upravit poznámku.');
    const result = await res.json();
    const updatedN = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      notes: (activeCase.notes || []).map((n) => (n.id === noteId ? updatedN : n)),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/notes/${noteId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se smazat poznámku.');
    const updatedCase = {
      ...activeCase,
      notes: (activeCase.notes || []).filter((n) => n.id !== noteId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Evidence handlers
  const handleAddEvidence = async (eviData: Partial<CaseEvidence>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/evidence`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(eviData),
    });
    if (!res.ok) throw new Error('Nepodařilo se zařadit důkaz.');
    const result = await res.json();
    const newEvi = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      evidence: [newEvi, ...(activeCase.evidence || [])],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  const handleDeleteEvidence = async (eviId: string) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/evidence/${eviId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    if (!res.ok) throw new Error('Nepodařilo se vyřadit důkaz.');
    const updatedCase = {
      ...activeCase,
      evidence: (activeCase.evidence || []).filter((ev) => ev.id !== eviId),
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  // Care arrangement handler (dříve prázdná funkce v UI)
  const handleAddCareArrangement = async (careData: Partial<CareArrangement>) => {
    if (!activeCase) return;
    const res = await apiFetch(`/api/cases/${activeCase.id}/care-arrangements`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(careData),
    });
    if (!res.ok) throw new Error('Nepodařilo se přidat režim péče.');
    const result = await res.json();
    const created = result.success ? result.data : result;
    const updatedCase = {
      ...activeCase,
      careArrangements: [...(activeCase.careArrangements || []), created],
    };
    setActiveCase(updatedCase);
    setCases((prev) => prev.map((c) => (c.id === updatedCase.id ? updatedCase : c)));
  };

  return {
    handleAddCareArrangement,
    handleAddChild,
    handleUpdateChild,
    handleDeleteChild,
    handleAddEvent,
    handleDeleteEvent,
    handleUploadDoc,
    handleDeleteDoc,
    handleAddParticipant,
    handleUpdateParticipant,
    handleDeleteParticipant,
    handleAddTask,
    handleUpdateTask,
    handleDeleteTask,
    handleAddDeadline,
    handleToggleDeadline,
    handleDeleteDeadline,
    handleAddNote,
    handleUpdateNote,
    handleDeleteNote,
    handleAddEvidence,
    handleDeleteEvidence,
  };
};
