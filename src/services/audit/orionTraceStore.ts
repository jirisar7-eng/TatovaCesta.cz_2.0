import { OrionTraceRecord, OrionTraceStep, OrionTraceStepId, OrionTraceStepStatus } from './orionTraceTypes';
import { User } from '../../types';
import { sanitizeText } from '../qa/ai/sanitizer';

export class OrionTraceStore {
  private static activeTrace: OrionTraceRecord | null = null;
  private static recentTraces: OrionTraceRecord[] = [];
  private static readonly MAX_RECENT = 20;

  /**
   * Resets in-memory active trace and history (used for unit testing).
   */
  public static reset(): void {
    this.activeTrace = null;
    this.recentTraces = [];
  }

  /**
   * Initializes a default initial trace sequence with 10 standard steps.
   */
  public static createInitialSteps(): OrionTraceStep[] {
    return [
      {
        id: 'USER',
        title: '1. Uživatel & Oprávnění',
        subtitle: 'Ověření autentizace a uživatelské role',
        status: 'WAITING',
      },
      {
        id: 'CONTEXT',
        title: '2. Sběr Kontextu',
        subtitle: 'Načtení registrů, zdraví projektů a parametrů',
        status: 'WAITING',
      },
      {
        id: 'SOURCES',
        title: '3. Zdroje & Dokumentace',
        subtitle: 'Kontrola docs/audit a databázové vyhledávací cache',
        status: 'WAITING',
      },
      {
        id: 'SANITIZER',
        title: '4. 0-PII Sanitizátor',
        subtitle: 'Maskování citlivých údajů a redakce klíčů',
        status: 'WAITING',
      },
      {
        id: 'PERMISSION_INTERSECTION',
        title: '5. Capability Intersection',
        subtitle: 'Striktní výpočet User ∩ Sofie opravení',
        status: 'WAITING',
      },
      {
        id: 'AI_PROVIDER',
        title: '6. AI Provider Selection',
        subtitle: 'Multi-provider cascade (Gemini / Grok / Groq)',
        status: 'WAITING',
      },
      {
        id: 'EVIDENCE',
        title: '7. Vyhodnocení Evidenci',
        subtitle: 'Kategorizace závažností P0–P3 a verifikace nálezů',
        status: 'WAITING',
      },
      {
        id: 'RECOMMENDATION',
        title: '8. AI_RECOMMENDATION',
        subtitle: 'Generování a Zod validace výstupu analýzy',
        status: 'WAITING',
      },
      {
        id: 'CONTROL_PLANE_DRAFT',
        title: '9. Control Plane Návrh',
        subtitle: 'Vytvoření akce v režimu DRAFT / PLAN_CREATED',
        status: 'WAITING',
      },
      {
        id: 'HUMAN_APPROVAL_GATE',
        title: '10. Human Approval Gate',
        subtitle: 'Požadavek na manuální schválení SUPER_ADMINem',
        status: 'WAITING',
      },
    ];
  }

  /**
   * Starts tracking a new active trace.
   */
  public static startTrace(user: User, scope: string = 'REGISTRY'): OrionTraceRecord {
    const traceId = `trace-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const newTrace: OrionTraceRecord = {
      id: traceId,
      agentId: 'agent-orion-qa-v1',
      trustLevel: 'AI_RECOMMENDATION',
      timestamp: new Date().toISOString(),
      actor: {
        email: sanitizeText(user.email || 'unknown'),
        role: user.role || 'ADMIN',
      },
      scope: sanitizeText(scope),
      status: 'ACTIVE',
      currentStepId: 'USER',
      totalLatencyMs: 0,
      // Provider, telemetrie i capability se doplní až ze skutečného běhu;
      // předem se nic nevymýšlí (žádná falešná data).
      provider: { primary: 'NOT_VERIFIED', active: 'NOT_VERIFIED', fallbackUsed: false, model: 'NOT_VERIFIED' },
      telemetry: { promptTokens: null, completionTokens: null, totalTokens: null, estimatedCostUsd: null },
      effectiveCapabilities: [],
      sanitized: false,
      steps: this.createInitialSteps(),
    };

    // Set first step as active
    newTrace.steps[0].status = 'ACTIVE';

    this.activeTrace = newTrace;
    return newTrace;
  }

  /**
   * Helper to sanitize details object against secrets and PII.
   */
  private static sanitizeDetails(details: Record<string, any>): Record<string, any> {
    const sanitized: Record<string, any> = {};
    for (const [key, val] of Object.entries(details)) {
      const lowerKey = key.toLowerCase();
      if (lowerKey.includes('secret') || lowerKey.includes('password') || lowerKey.includes('passkey')) {
        sanitized[key] = '[REDACTED_PASSWORD]';
      } else if (lowerKey.includes('prompt') || lowerKey.includes('systeminstruction')) {
        sanitized[key] = '[REDACTED_PROMPT]';
      } else if (lowerKey.includes('token') || lowerKey.includes('jwt') || lowerKey.includes('key')) {
        sanitized[key] = '[REDACTED_KEY]';
      } else if (typeof val === 'string') {
        sanitized[key] = sanitizeText(val);
      } else {
        sanitized[key] = val;
      }
    }
    return sanitized;
  }

  /**
   * Updates a step state inside the active trace.
   */
  public static updateStep(
    stepId: OrionTraceStepId,
    status: OrionTraceStepStatus,
    latencyMs?: number,
    details?: Record<string, any>,
    error?: string,
    evidenceRef?: string
  ): OrionTraceRecord | null {
    if (!this.activeTrace) return null;

    const sanitizedDetails = details ? this.sanitizeDetails(details) : undefined;

    this.activeTrace.steps = this.activeTrace.steps.map(step => {
      if (step.id === stepId) {
        return {
          ...step,
          status,
          latencyMs: latencyMs ?? step.latencyMs,
          details: sanitizedDetails ? { ...step.details, ...sanitizedDetails } : step.details,
          error: error ? sanitizeText(error) : step.error,
          evidenceRef: evidenceRef ? sanitizeText(evidenceRef) : step.evidenceRef,
        };
      }
      return step;
    });

    this.activeTrace.currentStepId = stepId;

    if (status === 'ACTIVE') {
      // Set previous steps to COMPLETED if they were ACTIVE
      this.activeTrace.steps.forEach(step => {
        if (step.id !== stepId && step.status === 'ACTIVE') {
          step.status = 'COMPLETED';
        }
      });
    }

    return this.activeTrace;
  }

  /**
   * Completes the active trace and moves it to recent history.
   */
  public static completeTrace(
    summary?: string,
    proposedActionId?: string,
    status: 'COMPLETED' | 'FAILED' = 'COMPLETED'
  ): OrionTraceRecord | null {
    if (!this.activeTrace) return null;

    this.activeTrace.status = status;
    this.activeTrace.recommendationSummary = summary ? sanitizeText(summary) : undefined;
    this.activeTrace.proposedActionId = proposedActionId ? sanitizeText(proposedActionId) : undefined;

    // Kroky bez doloženého dokončení se nesmí tvářit jako dokončené a po
    // uzavření trace nesmí žádný zůstat ACTIVE: WAITING i nedoložený ACTIVE
    // jsou BLOCKED, při selhání trace je rozběhnutý krok FAILED.
    this.activeTrace.steps = this.activeTrace.steps.map(step => {
      if (step.status === 'WAITING') return { ...step, status: 'BLOCKED' as const };
      if (step.status === 'ACTIVE') {
        return { ...step, status: status === 'FAILED' ? 'FAILED' as const : 'BLOCKED' as const };
      }
      return step;
    });

    const finishedTrace = { ...this.activeTrace };
    this.recentTraces.unshift(finishedTrace);
    if (this.recentTraces.length > this.MAX_RECENT) {
      this.recentTraces.pop();
    }

    this.activeTrace = null;
    return finishedTrace;
  }

  /**
   * Returns current active trace or latest completed trace.
   */
  public static getActiveOrLatestTrace(): OrionTraceRecord | null {
    if (this.activeTrace) {
      return this.activeTrace;
    }

    if (this.recentTraces.length > 0) {
      return this.recentTraces[0];
    }

    // Žádný běh zatím neproběhl: pravdivě null, žádný vymyšlený trace.
    return null;
  }

  /**
   * Returns trace by ID.
   */
  public static getTraceById(id: string): OrionTraceRecord | null {
    if (this.activeTrace && this.activeTrace.id === id) {
      return this.activeTrace;
    }
    return this.recentTraces.find(t => t.id === id) || null;
  }

  /**
   * Returns all recent traces.
   */
  public static getRecentTraces(): OrionTraceRecord[] {
    return [...this.recentTraces];
  }

}
