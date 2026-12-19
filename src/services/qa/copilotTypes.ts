// Jediný zdroj typů kroků Admin Copilota (19. 12. 2026).
// Dřív byla stejná definice zkopírovaná v sedmi souborech a dispatcher
// neznal AI kroky, které plán generoval — krok AI_COUNCIL_ANALYSIS
// proto v produkci selhával jako „nepodporovaný“.

export const COPILOT_STEP_TYPES = [
  'RUN_AUDIT',
  'SOFIE_ANALYSIS',
  // Legacy aliasy starých plánů; nové plány generují SOFIE_ANALYSIS.
  'AI_COUNCIL_ANALYSIS',
  'RISK_ANALYSIS',
  'FIX_PROPOSAL',
  'EXPLICIT_PROVIDERS',
  'INFO_QUERY',
  'MUTATION_ACTION',
  'VERIFY_ACTION',
  'CRITICAL_REJECT',
] as const;

export type CopilotStepType = (typeof COPILOT_STEP_TYPES)[number];

/** Kroky, které vykonává společný handler auditu a AI analýzy. */
export const AI_ANALYSIS_STEP_TYPES: readonly CopilotStepType[] = [
  'SOFIE_ANALYSIS',
  'AI_COUNCIL_ANALYSIS',
  'RISK_ANALYSIS',
  'FIX_PROPOSAL',
  'EXPLICIT_PROVIDERS',
];

export function isAiAnalysisStep(stepType: string): boolean {
  return (AI_ANALYSIS_STEP_TYPES as readonly string[]).includes(stepType);
}

export interface CopilotStep {
  id: string;
  title: string;
  type: CopilotStepType;
  status: 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED';
  requiresConfirmation: boolean;
  explanation: string;
  payload?: any;
}

export interface CopilotPlan {
  queryType: string;
  title: string;
  explanation: string;
  steps: CopilotStep[];
  status: 'PENDING' | 'EXECUTING' | 'COMPLETED' | 'FAILED' | 'REQUIRES_CONFIRMATION';
}
