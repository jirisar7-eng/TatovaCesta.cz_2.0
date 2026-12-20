import { apiFetch } from '../../../utils/apiClient';
import { dispatchAgent } from '../../../services/agent/agentDispatchClient';
import { useState, useEffect } from 'react';

export type QATab = 'dashboard' | 'runs' | 'findings' | 'registry' | 'sofie';

export const useQADashboard = (currentPath?: string, onNavigate?: (path: string) => void) => {
const getTabFromPath = (path?: string): QATab => {
  const p = path || (typeof window !== 'undefined' ? window.location.pathname + window.location.search + window.location.hash : '');
  // AI analýza a Sofie jsou jedna stránka; staré cesty /qa/ai a /qa/copilot jsou aliasy.
  if (p.includes('/qa/sofie') || p.includes('/qa/copilot') || p.includes('/qa/ai') || p.includes('/admin/copilot') || p.includes('tab=copilot') || p.includes('tab=ai') || p.includes('tab=sofie') || p.includes('#copilot')) return 'sofie';
  if (p.includes('/qa/runs') || p.includes('tab=runs') || p.includes('subtab=runs') || p.includes('sub=runs')) return 'runs';
  if (p.includes('/qa/findings') || p.includes('tab=findings') || p.includes('subtab=findings') || p.includes('sub=findings')) return 'findings';
  if (p.includes('/qa/registry') || p.includes('tab=registry') || p.includes('subtab=registry') || p.includes('sub=registry')) return 'registry';
  return 'dashboard';
};

const [activeTab, setActiveTab] = useState<QATab>(getTabFromPath(currentPath));
const [runs, setRuns] = useState<any[]>([]);
const [registryItems, setRegistryItems] = useState<any[]>([]);
const [latestRun, setLatestRun] = useState<any>(null);
const [loading, setLoading] = useState(true);
const [discovering, setDiscovering] = useState(false);
const [auditing, setAuditing] = useState(false);
const [isIncrementalAudit, setIsIncrementalAudit] = useState(false);
const [auditStep, setAuditStep] = useState<number>(0);
const [discoverResult, setDiscoverResult] = useState<any>(null);

const [severityFilter, setSeverityFilter] = useState<string>('ALL');
const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
const [searchTerm, setSearchTerm] = useState<string>('');

// Git Delta & AI Telemetry State
const [gitInfo, setGitInfo] = useState<{ currentCommitSha: string; previousCommitSha: string; changedFiles: string[] }>({
  currentCommitSha: 'UNKNOWN',
  previousCommitSha: 'UNKNOWN',
  changedFiles: []
});
const [aiStats, setAiStats] = useState<any>(null);
const [runningAI, setRunningAI] = useState(false);
const [aiMessage, setAiMessage] = useState<string | null>(null);

// Admin Copilot State
const [copilotMessage, setCopilotMessage] = useState<string>('');
const [copilotLoading, setCopilotLoading] = useState<boolean>(false);
const [copilotPlan, setCopilotPlan] = useState<any | null>(null);
const [copilotExecuting, setCopilotExecuting] = useState<boolean>(false);
const [copilotStepLogs, setCopilotStepLogs] = useState<any[]>([]);
const [copilotResults, setCopilotResults] = useState<any | null>(null);

// Comparison State
const [prevRunId, setPrevRunId] = useState<string>('');
const [currRunId, setCurrRunId] = useState<string>('');
const [comparisonResult, setComparisonResult] = useState<any>(null);
const [comparing, setComparing] = useState(false);

const fetchAiStats = async () => {
  try {
    const res = await apiFetch('/api/admin/qa/ai-stats', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}` }
    });
    const json = await res.json();
    if (json.success) {
      setAiStats(json.stats);
    }
  } catch (e) {
    console.error(e);
  }
};

const fetchRegistry = async () => {
  try {
    const res = await apiFetch('/api/admin/qa/registry', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}` }
    });
    const json = await res.json();
    if (json.success) {
      setRegistryItems(json.items || []);
      if (json.gitInfo) {
        setGitInfo(json.gitInfo);
      }
    }
  } catch (e) {
    console.error(e);
  }
};

const fetchRuns = async () => {
  try {
    const res = await apiFetch('/api/admin/qa/runs', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}` }
    });
    const json = await res.json();
    if (json.success) {
      setRuns(json.runs || []);
      const completedRuns = (json.runs || []).filter((r: any) => r.status === 'COMPLETED');
      if (completedRuns.length > 0) {
        setLatestRun(completedRuns[0]);
        if (completedRuns.length >= 2) {
          setPrevRunId(completedRuns[1].id);
          setCurrRunId(completedRuns[0].id);
        }
      } else {
        setLatestRun(null);
      }
    }
  } catch (e) {
    console.error(e);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  fetchRuns();
  fetchRegistry();
  fetchAiStats();
}, []);

useEffect(() => {
  setActiveTab(getTabFromPath(currentPath));
}, [currentPath]);

const handleRunAIAnalysis = async () => {
  setRunningAI(true);
  setAiMessage(null);
  try {
    const response = await dispatchAgent({
      agentId: 'DATA_ANALYST',
      capabilityId: 'report.generate'
    });

    if (response.decision === 'SUCCESS') {
      const data = response.data as any;
      setAiMessage(`AI Analýza dokončena! Provider: ${data?.providerUsed || 'Agent Orchestrator'}`);
      await fetchRuns();
      await fetchAiStats();
    } else if (response.decision === 'REQUIRE_HUMAN_APPROVAL') {
      setAiMessage(`Vyžadováno schválení člověkem. Lístek: ${response.ticketId || 'N/A'}`);
    } else if (response.decision === 'DENY') {
      setAiMessage(`Zamítnuto: ${response.error || 'Přístup odepřen.'}`);
    } else {
      setAiMessage(`AI Analýza chyba: ${response.error || 'Neznámá chyba'}`);
    }
  } catch (e: any) {
    setAiMessage(`Chyba AI Analýzy: ${e.message}`);
  } finally {
    setRunningAI(false);
  }
};

const handleTabChange = (tab: QATab) => {
  setActiveTab(tab);
  let targetPath = '/administrace/qa';
  if (tab === 'runs') targetPath = '/administrace/qa/runs';
  if (tab === 'findings') targetPath = '/administrace/qa/findings';
  if (tab === 'registry') targetPath = '/administrace/qa/registry';
  if (tab === 'sofie') targetPath = '/administrace/qa/sofie';

  if (onNavigate) {
    onNavigate(targetPath);
  } else {
    window.history.pushState({}, '', targetPath);
  }
};

const handleDiscover = async () => {
  setDiscovering(true);
  try {
    const res = await apiFetch('/api/admin/qa/discover', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}` }
    });
    const json = await res.json();
    if (json.success) {
      setDiscoverResult(json.result);
          fetchRegistry();
    }
  } catch (e) {
    console.error(e);
  } finally {
    setDiscovering(false);
  }
};

const handleRunQA = async (incremental = false) => {
  setAuditing(true);
  setIsIncrementalAudit(incremental);
  setAuditStep(1);

  const interval = setInterval(() => {
    setAuditStep(prev => (prev < 9 ? prev + 1 : prev));
  }, 500);

  try {
    const endpoint = incremental ? '/api/admin/qa/run-incremental-audit' : '/api/admin/qa/run-audit';
    const res = await apiFetch(endpoint, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}` }
    });
    const json = await res.json();
    clearInterval(interval);
    setAuditStep(10);
    if (json.success && json.result) {
      setLatestRun(json.result);
      await fetchRuns();
      await fetchRegistry();
    }
  } catch (e) {
    console.error(e);
    clearInterval(interval);
  } finally {
    setTimeout(() => {
      setAuditing(false);
      setAuditStep(0);
    }, 1000);
  }
};

const handleCompareRuns = async () => {
  if (!prevRunId || !currRunId) return;
  setComparing(true);
  try {
    const res = await apiFetch(`/api/admin/qa/runs/compare?prev=${prevRunId}&curr=${currRunId}`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}` }
    });
    const json = await res.json();
    if (json.success) {
      setComparisonResult(json.comparison);
    }
  } catch (e) {
    console.error(e);
  } finally {
    setComparing(false);
  }
};

const handleAskCopilot = async (customQuery?: string) => {
  const query = customQuery || copilotMessage;
  if (!query.trim()) return;

  setCopilotLoading(true);
  setCopilotPlan(null);
  setCopilotResults(null);
  setCopilotStepLogs([]);

  try {
    const res = await apiFetch('/api/admin/qa/copilot/plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}`
      },
      body: JSON.stringify({ message: query })
    });
    const json = await res.json();
    if (json.success && json.plan) {
      // Plán se jen ukáže; žádný krok se sám nespouští. Kroky provádí
      // administrátor po jednom tlačítkem na stránce Sofie.
      setCopilotPlan(json.plan);
    } else {
      const message = json.error || 'Nepodařilo se vytvořit plán.';
      setCopilotResults({ failed: true, message });
      setCopilotStepLogs([{ action: 'ERROR', details: message }]);
    }
  } catch (e: any) {
    console.error(e);
    setCopilotResults({ failed: true, message: e.message });
    setCopilotStepLogs([{ action: 'ERROR', details: e.message }]);
  } finally {
    setCopilotLoading(false);
  }
};

const executeStepByIndex = async (plan: any, index: number) => {
  if (!plan || index >= plan.steps.length) return;
  const step = plan.steps[index];

  setCopilotExecuting(true);

  // Update local plan step status to EXECUTING
  const updatedPlan = { ...plan };
  updatedPlan.steps = updatedPlan.steps.map((s: any, i: number) => 
    i === index ? { ...s, status: 'EXECUTING' } : s
  );
  setCopilotPlan(updatedPlan);

  try {
    const res = await apiFetch('/api/admin/qa/copilot/execute-step', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('tatovacesta_auth_token')}`
      },
      body: JSON.stringify({ stepType: step.type, payload: step.payload })
    });
    const json = await res.json();

    const nextPlan = { ...updatedPlan };
    if (json.success) {
      nextPlan.steps = nextPlan.steps.map((s: any, i: number) => 
        i === index ? { ...s, status: 'COMPLETED' } : s
      );

      if (json.auditLog) {
        setCopilotStepLogs(prev => [...prev, json.auditLog]);
      }

      // Výsledek se ukáže vždy — dřív se předání do fronty Sofie
      // zahazovalo a uživatel neviděl žádné potvrzení.
      if (json.result) {
        setCopilotResults(json.result);
      }

      // Refresh main data in background
      await fetchRuns();
      await fetchAiStats();

      // Další krok se sám nespouští; čeká na tlačítko administrátora.
      if (nextPlan.steps.every((s: any) => s.status === 'COMPLETED')) {
        nextPlan.status = 'COMPLETED';
      }
      setCopilotPlan(nextPlan);
      setCopilotExecuting(false);
    } else {
      nextPlan.steps = nextPlan.steps.map((s: any, i: number) => 
        i === index ? { ...s, status: 'FAILED' } : s
      );
      nextPlan.status = 'FAILED';
      setCopilotPlan(nextPlan);
      setCopilotExecuting(false);
      setCopilotResults({ failed: true, message: json.error || 'Krok se nepovedl.' });
      if (json.auditLog) {
        setCopilotStepLogs(prev => [...prev, json.auditLog]);
      }
    }
  } catch (e: any) {
    console.error(e);
    const nextPlan = { ...updatedPlan };
    nextPlan.steps = nextPlan.steps.map((s: any, i: number) =>
      i === index ? { ...s, status: 'FAILED' } : s
    );
    nextPlan.status = 'FAILED';
    setCopilotPlan(nextPlan);
    setCopilotExecuting(false);
    setCopilotResults({ failed: true, message: e.message });
    setCopilotStepLogs(prev => [...prev, { id: 'err', action: 'SYSTEM_ERROR', details: e.message, createdAt: new Date().toISOString() }]);
  }
};

const pipelineSteps = [
  '1. Discovery',
  '2. Static Audit',
  '3. API Audit',
  '4. Database Audit',
  '5. E2E',
  '6. Security',
  '7. Integration',
  '8. Invariants',
  '9. AI Analysis',
  '10. Final Report'
];


// Combine findings from latest run or all runs
const allFindings = latestRun?.findings || [];
const filteredFindings = allFindings.filter((f: any) => {
  const matchesSev = severityFilter === 'ALL' || f.severity === severityFilter || (severityFilter === 'P0' && f.severity === 'CRITICAL');
  const matchesCat = categoryFilter === 'ALL' || f.category === categoryFilter;
  const matchesSearch = !searchTerm || f.message.toLowerCase().includes(searchTerm.toLowerCase());
  return matchesSev && matchesCat && matchesSearch;
});

  return {
    activeTab, runs, registryItems,
    latestRun, loading, discovering, auditing,
    isIncrementalAudit, auditStep, discoverResult, severityFilter,
    setSeverityFilter, categoryFilter, setCategoryFilter, searchTerm,
    setSearchTerm, gitInfo,
    aiStats, runningAI, aiMessage, setAiMessage, copilotMessage,
    setCopilotMessage, copilotLoading, copilotPlan, copilotExecuting,
    copilotStepLogs, copilotResults, prevRunId, setPrevRunId,
    currRunId, setCurrRunId, comparisonResult, comparing,
    fetchAiStats, fetchRegistry, fetchRuns,
    handleRunAIAnalysis, handleTabChange, handleDiscover, handleRunQA,
    handleCompareRuns, handleAskCopilot, executeStepByIndex, pipelineSteps,
    allFindings, filteredFindings,
  };
};

export type QADashboardState = ReturnType<typeof useQADashboard>;
