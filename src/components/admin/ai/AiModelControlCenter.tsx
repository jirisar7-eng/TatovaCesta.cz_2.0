import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { AiModelControlCenterProps } from './aiControlCenterTypes';
import { useAiModelControlCenter } from './useAiModelControlCenter';
import { AiControlHeader } from './AiControlHeader';
import { ProvidersTab } from './ProvidersTab';
import { ModelsTab } from './ModelsTab';
import { RoutingTab } from './RoutingTab';
import { PolicyTab } from './PolicyTab';
import { RolesTab } from './RolesTab';
import { CouncilTab } from './CouncilTab';
import { TelemetryTab } from './TelemetryTab';
import { AiControlModals } from './AiControlModals';

export type {
  ProviderData,
  ModelData,
  RoutingTopologyData,
  AiModelControlCenterProps,
  AiControlCenterTab,
} from './aiControlCenterTypes';
export { getTabFromPath } from './aiControlCenterTypes';

export const AiModelControlCenter: React.FC<AiModelControlCenterProps> = ({ currentPath, onNavigate }) => {
  const c = useAiModelControlCenter({ currentPath, onNavigate });

  if (c.loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4 bg-slate-900/40 rounded-2xl border border-slate-800">
        <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
        <p className="text-sm font-medium text-slate-300">Načítám AI Control Center & Registr modelů...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AiControlHeader c={c} />
      {c.activeTab === 'providers' && <ProvidersTab c={c} />}
      {c.activeTab === 'models' && <ModelsTab c={c} />}
      {c.activeTab === 'routing' && <RoutingTab c={c} />}
      {c.activeTab === 'policy' && <PolicyTab c={c} />}
      {c.activeTab === 'roles' && <RolesTab c={c} />}
      {c.activeTab === 'council' && <CouncilTab c={c} />}
      {c.activeTab === 'telemetry' && <TelemetryTab c={c} />}
      <AiControlModals c={c} />
    </div>
  );
};

export default AiModelControlCenter;
