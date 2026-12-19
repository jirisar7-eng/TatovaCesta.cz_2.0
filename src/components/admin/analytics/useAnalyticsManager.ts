import { apiFetch } from '../../../utils/apiClient';
import { dispatchAgent } from '../../../services/agent/agentDispatchClient';
import { useEffect, useState, type FormEvent } from 'react';
import {
  AdminAnalyticsStats,
  AnalyticsTimeRange,
  UserJourneyStats,
  FunnelStats,
  SearchIntelligenceStats,
  FeatureAnalyticsDeepStat,
  UserAnalyticsHistory,
  AnalyticsAiInsightsData,
  DetailedAnalyticsStats,
} from '../../../types';

export const useAnalyticsManager = () => {
  const [activeTab, setActiveTab] = useState<
    'detailed' | 'overview' | 'journey' | 'funnels' | 'search' | 'zero_results' | 'features' | 'user_history' | 'ai_insights' | 'simulation'
  >('detailed');

  const [timeRange, setTimeRange] = useState<AnalyticsTimeRange>('30d');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Core Overview Stats
  const [overviewData, setOverviewData] = useState<AdminAnalyticsStats | null>(null);

  // Analytics 2.0 Sub-datasets
  const [journeyData, setJourneyData] = useState<UserJourneyStats | null>(null);
  const [funnelData, setFunnelData] = useState<FunnelStats | null>(null);
  const [selectedFunnelId, setSelectedFunnelId] = useState<string>('generator_podani');
  const [searchData, setSearchData] = useState<SearchIntelligenceStats | null>(null);
  const [featureData, setFeatureData] = useState<FeatureAnalyticsDeepStat[]>([]);
  const [aiInsights, setAiInsights] = useState<AnalyticsAiInsightsData | null>(null);
  const [detailedData, setDetailedData] = useState<DetailedAnalyticsStats | null>(null);

  // User Timeline search state
  const [searchUserId, setSearchUserId] = useState<string>('');
  const [userHistoryData, setUserHistoryData] = useState<UserAnalyticsHistory | null>(null);
  const [userHistoryLoading, setUserHistoryLoading] = useState<boolean>(false);
  const [userHistoryError, setUserHistoryError] = useState<string | null>(null);

  // Simulation settings form state
  const [formSettings, setFormSettings] = useState({
    publicStatsEnabled: true,
    simulatedActivityEnabled: false,
    simulationMultiplier: 1.0,
    simulationMin: 0,
    simulationMax: 5,
    simulationTimeWindow: 15,
  });

  const fetchOverviewStats = async () => {
    try {
      setLoading(true);
      const response = await dispatchAgent<AdminAnalyticsStats>({
        agentId: 'DATA_ANALYST',
        capabilityId: 'analytics.read',
        payload: { timeRange: '30d' },
      });

      if (response.decision === 'SUCCESS' && response.data) {
        const json: AdminAnalyticsStats = response.data;
        setOverviewData(json);
        if (json.settings) {
          setFormSettings({
            publicStatsEnabled: json.settings.publicStatsEnabled,
            simulatedActivityEnabled: json.settings.simulatedActivityEnabled,
            simulationMultiplier: json.settings.simulationMultiplier,
            simulationMin: json.settings.simulationMin,
            simulationMax: json.settings.simulationMax,
            simulationTimeWindow: json.settings.simulationTimeWindow,
          });
        }
      } else if (response.decision === 'DENY') {
        setErrorMessage('Přístup k analytice byl zamítnut (nedostatečná oprávnění).');
      } else {
        setErrorMessage(response.error || 'Chyba při načítání základních analytických dat.');
      }
    } catch {
      setErrorMessage('Nepodařilo se připojit k analytickému backendu.');
    } finally {
      setLoading(false);
    }
  };

  const fetchDetailedStats = async () => {
    try { const res = await apiFetch(`/api/analytics/admin/detailed?timeRange=${timeRange}`); if (res.ok) setDetailedData(await res.json()); }
    catch { console.warn('Failed to load detailed analytics'); }
  };

  const fetchJourneyStats = async () => {
    try {
      const res = await apiFetch(`/api/analytics/admin/journey?timeRange=${timeRange}`);
      if (res.ok) {
        const json: UserJourneyStats = await res.json();
        setJourneyData(json);
      }
    } catch {
      console.warn('Failed to load user journey data');
    }
  };

  const fetchFunnelStats = async (fid = selectedFunnelId) => {
    try {
      const res = await apiFetch(`/api/analytics/admin/funnels?funnelId=${fid}&timeRange=${timeRange}`);
      if (res.ok) {
        const json: FunnelStats = await res.json();
        setFunnelData(json);
      }
    } catch {
      console.warn('Failed to load funnel data');
    }
  };

  const fetchSearchStats = async () => {
    try {
      const res = await apiFetch(`/api/analytics/admin/search-intelligence?timeRange=${timeRange}`);
      if (res.ok) {
        const json: SearchIntelligenceStats = await res.json();
        setSearchData(json);
      }
    } catch {
      console.warn('Failed to load search stats');
    }
  };

  const fetchFeatureStats = async () => {
    try {
      const res = await apiFetch(`/api/analytics/admin/features?timeRange=${timeRange}`);
      if (res.ok) {
        const json: FeatureAnalyticsDeepStat[] = await res.json();
        setFeatureData(json);
      }
    } catch {
      console.warn('Failed to load feature stats');
    }
  };

  const fetchAiInsights = async () => {
    try {
      const response = await dispatchAgent<AnalyticsAiInsightsData>({
        agentId: 'DATA_ANALYST',
        capabilityId: 'metrics.query',
        payload: { timeRange },
      });

      if (response.decision === 'SUCCESS' && response.data) {
        setAiInsights(response.data);
      } else {
        console.warn('Failed to load AI insights data via agent dispatch:', response.error);
      }
    } catch {
      console.warn('Failed to load AI insights data');
    }
  };

  // Load all analytics modules on mount and timeRange change
  useEffect(() => {
    fetchOverviewStats();
    fetchDetailedStats();
    fetchJourneyStats();
    fetchFunnelStats();
    fetchSearchStats();
    fetchFeatureStats();
    fetchAiInsights();
  }, [timeRange]);

  const handleSearchUserHistory = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!searchUserId.trim()) {
      setUserHistoryError('Zadejte prosím platné ID uživatele.');
      return;
    }

    try {
      setUserHistoryLoading(true);
      setUserHistoryError(null);
      const res = await apiFetch(`/api/analytics/admin/users/${encodeURIComponent(searchUserId.trim())}/history?timeRange=${timeRange}`);
      if (res.ok) {
        const json: UserAnalyticsHistory = await res.json();
        setUserHistoryData(json);
      } else {
        const err = await res.json().catch(() => ({}));
        setUserHistoryError(err.error || 'Uživatel nenalezen nebo pro něj neexistují žádné analytické záznamy.');
        setUserHistoryData(null);
      }
    } catch {
      setUserHistoryError('Chyba při komunikaci se serverem při vyhledávání historie.');
      setUserHistoryData(null);
    } finally {
      setUserHistoryLoading(false);
    }
  };

  const handleSaveSettings = async (override?: Partial<typeof formSettings>) => {
    try {
      setSaving(true);
      setSuccessMessage(null);
      setErrorMessage(null);

      const payload = override ? { ...formSettings, ...override } : formSettings;

      const res = await apiFetch('/api/analytics/admin-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSuccessMessage('Nastavení analytiky a simulace bylo úspěšně uloženo.');
        if (override) {
          setFormSettings((prev) => ({ ...prev, ...override }));
        }
        fetchOverviewStats();
      } else {
        const err = await res.json();
        setErrorMessage(err.error || 'Uložení nastavení selhalo.');
      }
    } catch {
      setErrorMessage('Chyba při komunikaci se serverem při ukládání nastavení.');
    } finally {
      setSaving(false);
      setTimeout(() => setSuccessMessage(null), 4000);
    }
  };

  const handleDisableSimulationImmediate = () => {
    handleSaveSettings({ simulatedActivityEnabled: false });
  };

  const real = overviewData?.real;
  const sim = overviewData?.simulation;
  const pub = overviewData?.publicDisplay;

  return {
    activeTab,
    setActiveTab,
    timeRange,
    setTimeRange,
    loading,
    saving,
    successMessage,
    errorMessage,
    overviewData,
    journeyData,
    funnelData,
    selectedFunnelId,
    setSelectedFunnelId,
    searchData,
    featureData,
    aiInsights,
    detailedData,
    searchUserId,
    setSearchUserId,
    userHistoryData,
    userHistoryLoading,
    userHistoryError,
    formSettings,
    setFormSettings,
    real,
    sim,
    pub,
    fetchOverviewStats,
    fetchDetailedStats,
    fetchJourneyStats,
    fetchFunnelStats,
    fetchSearchStats,
    fetchFeatureStats,
    fetchAiInsights,
    handleSearchUserHistory,
    handleSaveSettings,
    handleDisableSimulationImmediate,
  };
};

export type AnalyticsState = ReturnType<typeof useAnalyticsManager>;
