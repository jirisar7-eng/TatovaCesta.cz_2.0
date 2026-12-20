export interface ProviderData {
  id: string;
  key: string;
  name: string;
  status: 'ACTIVE' | 'INACTIVE' | 'DEGRADED' | 'DEPRECATED';
  enabled: boolean;
  adapterKey: string;
  baseUrl?: string;
  documentationUrl?: string;
  termsUrl?: string;
  privacyUrl?: string;
  totalModels: number;
  activeModels: number;
  stats: {
    requestCount: number;
    successCount: number;
    failureCount: number;
    errorRate: number;
    avgLatencyMs: number | null;
    p95LatencyMs: number | null;
    totalTokens: number | null;
    estimatedCostUsd: number | null;
    telemetryStatus: string;
  };
  updatedAt: string;
}

export interface ModelData {
  id: string;
  providerId: string;
  providerKey: string;
  providerName: string;
  providerEnabled: boolean;
  providerStatus: string;
  key: string;
  displayName: string;
  modelName: string;
  status: string;
  enabled: boolean;
  lifecycleStatus: string;
  capabilities: string[];
  contextWindow: number;
  maxOutputTokens?: number;
  supportsTools: boolean;
  supportsStructuredOutput: boolean;
  supportsVision: boolean;
  supportsAudio?: boolean;
  supportsVideo?: boolean;
  supportsReasoning?: boolean;
  routingPriority: number;
  fallbackPriority: number;
  timeoutMs: number;
  maxRetries: number;
  freeTier: boolean;
  inputPricePer1M: number | null;
  outputPricePer1M: number | null;
  currency: string;
  zeroDataRetention: boolean;
  legalDataAllowed: boolean;
  role?: string;
  effectivePolicy?: any;
  notes?: string;
  updatedAt: string;
  stats: {
    requestCount: number;
    fallbackCount: number;
    avgLatencyMs: number | null;
    estimatedCostUsd: number | null;
  };
}

export interface RoutingTopologyData {
  requestParameters: {
    sensitiveData?: boolean;
    freeOnly?: boolean;
    capabilitiesRequired?: string[];
    preferredProviderKey?: string;
  };
  primary: { providerKey: string; modelName: string } | null;
  fallbacks: Array<{ providerKey: string; modelName: string }>;
  rejectedChain: Array<{
    id: string;
    key: string;
    providerKey: string;
    providerName: string;
    modelName: string;
    displayName: string;
    routingPriority: number;
    fallbackPriority: number;
    reason: string;
  }>;
}

export interface AiModelControlCenterProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
}

export type AiControlCenterTab = 'providers' | 'models' | 'routing' | 'policy' | 'roles' | 'council' | 'telemetry';

export const getTabFromPath = (path?: string): AiControlCenterTab => {
  const p = path || (typeof window !== 'undefined' ? window.location.pathname + window.location.search + window.location.hash : '');
  if (p.includes('/ai-control-center/models') || p.includes('/admin/ai-control-center/models') || p.includes('tab=models') || p.includes('subtab=models') || p.includes('sub=models') || p.includes('#models')) {
    return 'models';
  }
  if (p.includes('/ai-control-center/providers') || p.includes('/admin/ai-control-center/providers') || p.includes('tab=providers') || p.includes('subtab=providers') || p.includes('sub=providers') || p.includes('#providers')) {
    return 'providers';
  }
  if (p.includes('/ai-control-center/routing') || p.includes('/admin/ai-control-center/routing') || p.includes('tab=routing') || p.includes('subtab=routing') || p.includes('sub=routing') || p.includes('#routing')) {
    return 'routing';
  }
  if (p.includes('/ai-control-center/policy') || p.includes('/admin/ai-control-center/policy') || p.includes('tab=policy') || p.includes('subtab=policy') || p.includes('sub=policy') || p.includes('#policy')) {
    return 'policy';
  }
  if (p.includes('/ai-control-center/roles') || p.includes('/admin/ai-control-center/roles') || p.includes('tab=roles') || p.includes('subtab=roles') || p.includes('sub=roles') || p.includes('#roles')) {
    return 'roles';
  }
  if (p.includes('/ai-control-center/council') || p.includes('/admin/ai-control-center/council') || p.includes('tab=council') || p.includes('subtab=council') || p.includes('sub=council') || p.includes('#council')) {
    return 'council';
  }
  if (p.includes('/ai-control-center/telemetry') || p.includes('/admin/ai-control-center/telemetry') || p.includes('tab=telemetry') || p.includes('subtab=telemetry') || p.includes('sub=telemetry') || p.includes('#telemetry')) {
    return 'telemetry';
  }
  return 'providers';
};
