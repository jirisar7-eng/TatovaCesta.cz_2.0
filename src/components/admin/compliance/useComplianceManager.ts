import React, { useEffect, useState } from 'react';
import { apiFetch } from '../../../utils/apiClient';
import { ComplianceDoc, LegalDocument, LegalDocumentVersion, ConsentRecord, LegalDocStatus } from '../../../types';

export function useComplianceManager() {
  const [activeTab, setActiveTab] = useState<'docs' | 'versions' | 'drafts' | 'consents' | 'audit' | 'settings'>('docs');
  const [docs, setDocs] = useState<ComplianceDoc[]>([]);
  const [selectedDocKey, setSelectedDocKey] = useState<string>('terms');
  const [selectedDocDetail, setSelectedDocDetail] = useState<LegalDocument | null>(null);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [consentFilterKey, setConsentFilterKey] = useState<string>('all');
  const [consentSearchUser, setConsentSearchUser] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Audit state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLogsLoading, setAuditLogsLoading] = useState<boolean>(false);
  const [auditLogsError, setAuditLogsError] = useState<string | null>(null);

  // Diff comparison states
  const [diffVerA, setDiffVerA] = useState<string>('');
  const [diffVerB, setDiffVerB] = useState<string>('');
  const [showDiffSection, setShowDiffSection] = useState<boolean>(false);

  // Modals state
  const [showNewDocModal, setShowNewDocModal] = useState<boolean>(false);
  const [newDocData, setNewDocData] = useState({
    key: '',
    title: '',
    type: 'TERMS',
    description: '',
    initialVersion: '1.0.0',
    initialContent: '',
  });

  const [showNewVersionModal, setShowNewVersionModal] = useState<boolean>(false);
  const [newVersionData, setNewVersionData] = useState({
    version: '',
    content: '',
    status: 'PUBLISHED' as LegalDocStatus,
    effectiveDate: new Date().toISOString().split('T')[0],
  });

  const [inspectVersion, setInspectVersion] = useState<LegalDocumentVersion | null>(null);
  const [preflightLoading, setPreflightLoading] = useState<boolean>(false);
  const [preflightResult, setPreflightResult] = useState<any>(null);
  const [showPublishConfirm, setShowPublishConfirm] = useState<boolean>(false);

  // Settings state
  const [complianceSettings, setComplianceSettings] = useState({
    requireConsentOnRegister: true,
    showCookieBanner: true,
    autoArchivePreviousVersions: true,
    allowUserRevokeConsent: false,
  });

  const fetchDocsSummary = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/compliance/docs');
      const data = await res.json();
      if (Array.isArray(data)) {
        setDocs(data);
      }
    } catch (err) {
      console.error('Error fetching compliance docs:', err);
    } finally {
      setLoading(false);
    }
  };


  const handlePreflight = async (versionId: string, docKey: string) => {
    try {
      setPreflightLoading(true);
      setMessage(null);
      setPreflightResult(null);
      // If it's a synthetic draft, prepare it first
      let activeVersionId = versionId;
      if (versionId.startsWith('draft-20-')) {
        const prepRes = await apiFetch(`/api/compliance/docs/${docKey}/prepare-draft`, { method: 'POST' });
        const prepData = await prepRes.json();
        if (!prepRes.ok) throw new Error(prepData.error || 'Nepodařilo se připravit DRAFT');
        activeVersionId = prepData.id;
        // Update inspectVersion to the real ID
        setInspectVersion(prev => prev ? { ...prev, id: activeVersionId } : null);
      }
      const res = await apiFetch(`/api/compliance/versions/${activeVersionId}/preflight`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při kontrole před publikací');
      setPreflightResult(data);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setPreflightLoading(false);
    }
  };

  const executePublish = async () => {
    if (!inspectVersion || !inspectVersion.id) return;
    try {
      setPreflightLoading(true);
      setMessage(null);
      const res = await apiFetch(`/api/compliance/versions/${inspectVersion.id}/publish`, { method: 'PUT' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při publikaci');
      setMessage({ type: 'success', text: `Verze ${data.version} byla publikována.` });
      setInspectVersion(null);
      setShowPublishConfirm(false);
      await fetchDocsSummary();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setPreflightLoading(false);
    }
  };

  const fetchDocDetail = async (key: string) => {
    try {
      setLoading(true);
      const res = await apiFetch(`/api/compliance/docs/${key}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedDocDetail(data);
      }
    } catch (err) {
      console.error('Error fetching doc detail:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchConsents = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/compliance/consent');
      if (res.ok) {
        const data = await res.json();
        setConsents(data);
      }
    } catch (err) {
      console.error('Error fetching consents:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async () => {
    setAuditLogsLoading(true);
    setAuditLogsError(null);
    try {
      const res = await apiFetch('/api/legal/admin/audit-logs');
      const data = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(data)) {
        throw new Error(data?.error || `Auditní záznamy nelze načíst (HTTP ${res.status}) — stav UNKNOWN.`);
      }
      setAuditLogs(data);
    } catch (err: any) {
      setAuditLogsError(err.message || 'Auditní záznamy nelze načíst — stav UNKNOWN.');
      setAuditLogs([]);
    } finally {
      setAuditLogsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocsSummary();
    fetchConsents();
  }, []);

  useEffect(() => {
    if (activeTab === 'audit') {
      fetchAuditLogs();
    }
  }, [activeTab]);

  useEffect(() => {
    if (selectedDocKey) {
      fetchDocDetail(selectedDocKey);
    }
  }, [selectedDocKey]);

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setMessage(null);
      const res = await apiFetch('/api/compliance/docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDocData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při vytváření dokumentu');

      setMessage({ type: 'success', text: `Dokument '${data.title}' [${data.key}] byl úspěšně vytvořen.` });
      setShowNewDocModal(false);
      setNewDocData({ key: '', title: '', type: 'TERMS', description: '', initialVersion: '1.0.0', initialContent: '' });
      await fetchDocsSummary();
      setSelectedDocKey(data.key);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleCreateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setMessage(null);
      const res = await apiFetch(`/api/compliance/docs/${selectedDocKey}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newVersionData),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při vytváření verze');

      setMessage({ type: 'success', text: `Nová verze v${data.version} byla úspěšně přidána.` });
      setShowNewVersionModal(false);
      await fetchDocsSummary();
      await fetchDocDetail(selectedDocKey);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handlePublishVersion = async (versionId: string) => {
    try {
      setMessage(null);
      const res = await apiFetch(`/api/compliance/versions/${versionId}/publish`, { method: 'PUT' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při publikaci verze');

      setMessage({ type: 'success', text: `Verze v${data.version} je nyní PUBLIKOVANÁ.` });
      await fetchDocsSummary();
      await fetchDocDetail(selectedDocKey);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleDeactivateVersion = async (versionId: string) => {
    try {
      setMessage(null);
      const res = await apiFetch(`/api/compliance/versions/${versionId}/deactivate`, { method: 'PUT' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Chyba při deaktivaci verze');

      setMessage({ type: 'success', text: `Verze v${data.version} byla archivována.` });
      await fetchDocsSummary();
      await fetchDocDetail(selectedDocKey);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const filteredConsents = consents.filter((c) => {
    const matchesKey = consentFilterKey === 'all' || c.docKey === consentFilterKey;
    const matchesUser =
      !consentSearchUser ||
      (c.userEmail && c.userEmail.toLowerCase().includes(consentSearchUser.toLowerCase())) ||
      c.userId.toLowerCase().includes(consentSearchUser.toLowerCase());
    return matchesKey && matchesUser;
  });

  return {
    activeTab, setActiveTab, docs, setDocs, selectedDocKey, setSelectedDocKey, selectedDocDetail, setSelectedDocDetail, consents, setConsents, consentFilterKey, setConsentFilterKey, consentSearchUser, setConsentSearchUser, loading, setLoading, message, setMessage, auditLogs, setAuditLogs, auditLogsLoading, auditLogsError, diffVerA, setDiffVerA, diffVerB, setDiffVerB, showDiffSection, setShowDiffSection, showNewDocModal, setShowNewDocModal, newDocData, setNewDocData, showNewVersionModal, setShowNewVersionModal, newVersionData, setNewVersionData, inspectVersion, setInspectVersion, preflightLoading, setPreflightLoading, preflightResult, setPreflightResult, showPublishConfirm, setShowPublishConfirm, complianceSettings, setComplianceSettings, fetchDocsSummary, handlePreflight, executePublish, fetchDocDetail, fetchConsents, fetchAuditLogs, handleCreateDoc, handleCreateVersion, handlePublishVersion, handleDeactivateVersion, filteredConsents,
  };
}

export type ComplianceState = ReturnType<typeof useComplianceManager>;
