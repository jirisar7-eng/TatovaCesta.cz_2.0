import { useState, useEffect, useMemo } from 'react';
import { apiFetch, safeJsonResponse } from '../../../utils/apiClient';
import { AiModelControlCenterProps, AiControlCenterTab, ModelData, ProviderData, RoutingTopologyData, getTabFromPath } from './aiControlCenterTypes';

export const useAiModelControlCenter = ({ currentPath, onNavigate }: AiModelControlCenterProps) => {
  const [activeTab, setActiveTab] = useState<AiControlCenterTab>(() => getTabFromPath(currentPath));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(getTabFromPath(currentPath));
  }, [currentPath]);

  const handleTabChange = (tab: AiControlCenterTab) => {
    setActiveTab(tab);
    const targetPath = tab === 'providers'
      ? '/administrace/ai-control-center'
      : `/administrace/ai-control-center/${tab}`;

    if (onNavigate) {
      onNavigate(targetPath);
    } else if (typeof window !== 'undefined') {
      window.history.pushState({}, '', targetPath);
      window.dispatchEvent(new Event('popstate'));
    }
  };

  const [providers, setProviders] = useState<ProviderData[]>([]);
  const [models, setModels] = useState<ModelData[]>([]);
  const [routingTopology, setRoutingTopology] = useState<RoutingTopologyData | null>(null);
  const [stats, setStats] = useState<any>(null);

  // Policy & Council State
  const [globalPolicy, setGlobalPolicy] = useState<any>(null);
  const [modelOverrides, setModelOverrides] = useState<Record<string, any>>({});
  const [editingRoleModel, setEditingRoleModel] = useState<ModelData | null>(null);
  const [roleForm, setRoleForm] = useState<{
    role: string;
    delegationEnabled: boolean;
    maxDelegationDepth: number;
    maxWorkersPerTask: number;
    sensitiveDataPolicy: string;
  }>({
    role: 'WORKER',
    delegationEnabled: true,
    maxDelegationDepth: 3,
    maxWorkersPerTask: 5,
    sensitiveDataPolicy: 'ALLOW_SECURE'
  });

  // Council Simulator State
  const [councilSim, setCouncilSim] = useState<{
    orchestratorModelKey: string;
    mode: 'SEQUENTIAL' | 'PARALLEL' | 'EVALUATION' | 'SYNTHESIS';
    taskTitle: string;
    taskDescriptionSummary: string;
    sensitiveData: boolean;
    freeOnly: boolean;
  }>({
    orchestratorModelKey: 'gemini-1.5-pro',
    mode: 'SEQUENTIAL',
    taskTitle: 'Rozbor právního podání a návrh strategie',
    taskDescriptionSummary: 'Srovnání judikátů a generování argumentů pro opatrovnické řízení.',
    sensitiveData: false,
    freeOnly: false
  });
  const [councilResult, setCouncilResult] = useState<any>(null);
  const [councilSimulating, setCouncilSimulating] = useState(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProviderFilter, setSelectedProviderFilter] = useState('ALL');
  const [selectedLifecycleFilter, setSelectedLifecycleFilter] = useState('ALL');
  const [legalDataFilter, setLegalDataFilter] = useState<'ALL' | 'ALLOWED' | 'FORBIDDEN'>('ALL');

  // Simulator state
  const [simSensitiveData, setSimSensitiveData] = useState(false);
  const [simFreeOnly, setSimFreeOnly] = useState(false);
  const [simPreferredProvider, setSimPreferredProvider] = useState('');

  // Confirmation Modal State
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant: 'danger' | 'warning';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    variant: 'warning',
    onConfirm: () => {},
  });

  // Edit Model Modal State
  const [editingModel, setEditingModel] = useState<ModelData | null>(null);
  const [editForm, setEditForm] = useState<{
    displayName: string;
    routingPriority: number;
    fallbackPriority: number;
    legalDataAllowed: boolean;
    zeroDataRetention: boolean;
    lifecycleStatus: string;
    inputPricePer1M: number | string;
    outputPricePer1M: number | string;
    notes: string;
  }>({
    displayName: '',
    routingPriority: 10,
    fallbackPriority: 10,
    legalDataAllowed: false,
    zeroDataRetention: false,
    lifecycleStatus: 'PAID',
    inputPricePer1M: '',
    outputPricePer1M: '',
    notes: '',
  });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch('/api/admin/ai/overview');
      const res = await safeJsonResponse<any>(response);
      if (res && res.success && res.data) {
        setProviders(res.data.providers || []);
        setModels(res.data.models || []);
        setRoutingTopology(res.data.routingTopology || null);
        setStats(res.data.stats || null);
        setGlobalPolicy(res.data.globalPolicy || null);
        setModelOverrides(res.data.modelOverrides || {});
      } else {
        setError(res?.error || 'Nepodařilo se načíst přehled AI registrů.');
      }
    } catch (err: any) {
      setError(err.message || 'Chyba při komunikaci se serverem.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefreshCatalog = async () => {
    setRefreshing(true);
    setSuccessMsg(null);
    try {
      const response = await apiFetch('/api/admin/ai/refresh', { method: 'POST' });
      const res = await safeJsonResponse<any>(response);
      if (res && res.success) {
        setSuccessMsg('Katalog AI modelů byl úspěšně synchronizován a obnoven.');
        await fetchData();
      } else {
        setError(res?.error || 'Chyba při synchronizaci katalogu.');
      }
    } catch (err: any) {
      setError(err.message || 'Chyba při synchronizaci.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDiscoverCatalog = async (providerKey?: string) => {
    setRefreshing(true);
    setSuccessMsg(null);
    try {
      const response = await apiFetch('/api/admin/ai/models/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerKey })
      });
      const res = await safeJsonResponse<any>(response);
      if (res && res.success && res.data) {
        const newCount = res.data.newModelsCreatedCount || 0;
        const updatedCount = res.data.updatedModelsCount || 0;
        setSuccessMsg(`Dynamické zjišťování dokonceno. Objeveno nových modelů: ${newCount} (výchozí stav: VYPNUTO/non-routable), ověřeno: ${updatedCount}.`);
        await fetchData();
      } else {
        setError(res?.error || 'Chyba při zjišťování dynamického katalogu.');
      }
    } catch (err: any) {
      setError(err.message || 'Chyba při spouštění katalogové discovery.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRunHealthCheck = async (providerKey?: string) => {
    setRefreshing(true);
    setSuccessMsg(null);
    try {
      const response = await apiFetch('/api/admin/ai/health-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerKey }),
      });
      const res = await safeJsonResponse<any>(response);
      if (res && res.success && Array.isArray(res.data)) {
        const okCount = res.data.filter((r: any) => r.status === 'OK').length;
        setSuccessMsg(`Health-check dokončen. Ok: ${okCount}/${res.data.length}`);
        await fetchData();
      } else {
        setError(res?.error || 'Health-check selhal.');
      }
    } catch (err: any) {
      setError(err.message || 'Chyba při spouštění health-check.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleProvider = (provider: ProviderData) => {
    const newEnabled = !provider.enabled;
    const title = newEnabled ? `Povolit providera ${provider.name}` : `VYPNUTÍ providera ${provider.name}`;
    const message = newEnabled
      ? `Opravdu chcete povolit AI providera ${provider.name}? Všechny jeho aktivní modely budou k dispozici pro směrování.`
      : `POZOR: Vypnutím providera ${provider.name} deaktivujete VŠECHNY jeho registrované modely (${provider.totalModels}) v živém směrování orchestrátoru!`;

    setModalConfig({
      isOpen: true,
      title,
      message,
      variant: newEnabled ? 'warning' : 'danger',
      onConfirm: async () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          const response = await apiFetch(`/api/admin/ai/providers/${provider.key}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: newEnabled }),
          });
          const res = await safeJsonResponse<any>(response);
          if (res && res.success) {
            setSuccessMsg(`Stav providera ${provider.name} byl změněn na ${newEnabled ? 'Aktivní' : 'Vypnutý'}.`);
            await fetchData();
          } else {
            setError(res?.error || 'Změna stavu providera selhala.');
          }
        } catch (err: any) {
          setError(err.message);
        }
      },
    });
  };

  const handleToggleModel = (model: ModelData) => {
    const newEnabled = !model.enabled;
    const isPrimaryCandidate = model.routingPriority >= 20;

    const title = newEnabled ? `Povolit model ${model.displayName}` : `VYPNUTÍ modelu ${model.displayName}`;
    const message = newEnabled
      ? `Chcete aktivovat model ${model.displayName} pro produkční směrování?`
      : isPrimaryCandidate
      ? `VAROVÁNÍ: Tento model (${model.displayName}) má vysoké routing priority skóre (${model.routingPriority}). Jeho vypnutím dojde k automatickému přepnutí na fallback modely.`
      : `Opravdu chcete zakázat model ${model.displayName}?`;

    setModalConfig({
      isOpen: true,
      title,
      message,
      variant: isPrimaryCandidate && !newEnabled ? 'danger' : 'warning',
      onConfirm: async () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        try {
          const response = await apiFetch(`/api/admin/ai/models/${model.id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ enabled: newEnabled }),
          });
          const res = await safeJsonResponse<any>(response);
          if (res && res.success) {
            setSuccessMsg(`Model ${model.displayName} byl ${newEnabled ? 'povolen' : 'zakázán'}.`);
            await fetchData();
          } else {
            setError(res?.error || 'Změna stavu modelu selhala.');
          }
        } catch (err: any) {
          setError(err.message);
        }
      },
    });
  };

  const openEditModel = (model: ModelData) => {
    setEditingModel(model);
    setEditForm({
      displayName: model.displayName,
      routingPriority: model.routingPriority,
      fallbackPriority: model.fallbackPriority,
      legalDataAllowed: model.legalDataAllowed,
      zeroDataRetention: model.zeroDataRetention,
      lifecycleStatus: model.lifecycleStatus,
      inputPricePer1M: model.inputPricePer1M ?? '',
      outputPricePer1M: model.outputPricePer1M ?? '',
      notes: model.notes || '',
    });
  };

  const handleSaveModelConfig = async () => {
    if (!editingModel) return;

    try {
      const payload = {
        displayName: editForm.displayName,
        routingPriority: Number(editForm.routingPriority),
        fallbackPriority: Number(editForm.fallbackPriority),
        legalDataAllowed: editForm.legalDataAllowed,
        zeroDataRetention: editForm.zeroDataRetention,
        lifecycleStatus: editForm.lifecycleStatus,
        inputPricePer1M: editForm.inputPricePer1M === '' ? null : Number(editForm.inputPricePer1M),
        outputPricePer1M: editForm.outputPricePer1M === '' ? null : Number(editForm.outputPricePer1M),
        notes: editForm.notes,
      };

      const response = await apiFetch(`/api/admin/ai/models/${editingModel.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const res = await safeJsonResponse<any>(response);

      if (res && res.success) {
        setSuccessMsg(`Konfigurace modelu ${editingModel.displayName} byla úspěšně uložena.`);
        setEditingModel(null);
        await fetchData();
      } else {
        setError(res?.error || 'Uložení modelu selhalo.');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveGlobalPolicy = async (policyUpdates: any) => {
    try {
      const response = await apiFetch('/api/admin/ai/policy', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policyUpdates),
      });
      const res = await safeJsonResponse<any>(response);
      if (res && res.success) {
        setSuccessMsg('Globální AI politika byla úspěšně aktualizována.');
        setGlobalPolicy(res.data);
      } else {
        setError(res?.error || 'Aktualizace globální politiky selhala.');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleSaveRoleOverride = async () => {
    if (!editingRoleModel) return;
    try {
      const response = await apiFetch(`/api/admin/ai/policy/models/${editingRoleModel.key}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(roleForm),
      });
      const res = await safeJsonResponse<any>(response);
      if (res && res.success) {
        setSuccessMsg(`Role a politika modelu ${editingRoleModel.displayName} byly uloženy.`);
        setEditingRoleModel(null);
        await fetchData();
      } else {
        setError(res?.error || 'Uložení role selhalo.');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleRunCouncilSimulation = async () => {
    setCouncilSimulating(true);
    setCouncilResult(null);
    setError(null);
    try {
      const response = await apiFetch('/api/admin/ai/council/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(councilSim),
      });
      const res = await safeJsonResponse<any>(response);
      if (res && res.success && res.data) {
        setCouncilResult(res.data);
        setSuccessMsg(`Simulace AI Council dokončena. Stav plánu: ${res.data.status}`);
      } else {
        setError(res?.error || 'Simulace Council selhala.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCouncilSimulating(false);
    }
  };

  const fetchSimulatedRouting = async () => {
    try {
      const params = new URLSearchParams();
      if (simSensitiveData) params.append('sensitiveData', 'true');
      if (simFreeOnly) params.append('freeOnly', 'true');
      if (simPreferredProvider) params.append('preferredProviderKey', simPreferredProvider);

      const response = await apiFetch(`/api/admin/ai/routing?${params.toString()}`);
      const res = await safeJsonResponse<any>(response);
      if (res && res.success && res.data) {
        setRoutingTopology(res.data);
      }
    } catch (err) {
      console.error('Simulation error', err);
    }
  };

  useEffect(() => {
    if (activeTab === 'routing') {
      fetchSimulatedRouting();
    }
  }, [simSensitiveData, simFreeOnly, simPreferredProvider, activeTab]);

  const filteredModels = useMemo(() => {
    return models.filter((m) => {
      const matchesSearch =
        m.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.modelName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.key.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesProvider = selectedProviderFilter === 'ALL' || m.providerKey === selectedProviderFilter;
      const matchesLifecycle = selectedLifecycleFilter === 'ALL' || m.lifecycleStatus === selectedLifecycleFilter;
      const matchesLegal =
        legalDataFilter === 'ALL' ||
        (legalDataFilter === 'ALLOWED' && m.legalDataAllowed) ||
        (legalDataFilter === 'FORBIDDEN' && !m.legalDataAllowed);

      return matchesSearch && matchesProvider && matchesLifecycle && matchesLegal;
    });
  }, [models, searchQuery, selectedProviderFilter, selectedLifecycleFilter, legalDataFilter]);

  return {
    activeTab, handleTabChange, loading, refreshing, error, setError,
    successMsg, setSuccessMsg, providers, models, routingTopology, stats,
    globalPolicy, modelOverrides, editingRoleModel, setEditingRoleModel, roleForm, setRoleForm,
    councilSim, setCouncilSim, councilResult, councilSimulating, searchQuery, setSearchQuery,
    selectedProviderFilter, setSelectedProviderFilter, selectedLifecycleFilter, setSelectedLifecycleFilter, legalDataFilter, setLegalDataFilter,
    simSensitiveData, setSimSensitiveData, simFreeOnly, setSimFreeOnly, simPreferredProvider, setSimPreferredProvider,
    modalConfig, setModalConfig, editingModel, setEditingModel, editForm, setEditForm,
    filteredModels, handleRefreshCatalog, handleDiscoverCatalog, handleRunHealthCheck, handleToggleProvider, handleToggleModel,
    openEditModel, handleSaveModelConfig, handleSaveGlobalPolicy, handleSaveRoleOverride, handleRunCouncilSimulation,
  };
};

export type AiControlCenterState = ReturnType<typeof useAiModelControlCenter>;
