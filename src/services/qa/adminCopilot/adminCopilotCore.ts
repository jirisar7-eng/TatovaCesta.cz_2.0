import { ControlPlaneService } from '../../controlPlaneService';
import { qaAuditEngine } from '../qaAuditEngine';
import { synthesisMultiAIOrchestrator } from '../ai/synthesisMultiAIOrchestrator';
import { AIAnalysisContext } from '../ai/types';
import { AuditService } from '../../auditService';
import { User } from '../../../types';
import { GoogleGenAI } from '@google/genai';
import { CmsService } from '../../cmsService';
import { TextService } from '../../textService';
import { SettingsService } from '../../settingsService';
import { isPrismaAvailable, prisma } from '../../../db/prisma';
import { dbStore } from '../../dbStore';

import type { CopilotPlan, CopilotStep } from '../copilotTypes';
export type { CopilotPlan, CopilotStep } from '../copilotTypes';

import { generatePlanImpl } from '../adminCopilotPlan';

export class AdminCopilotServiceCore {
  // Temporary server-side storage to verify persistence between stepper steps
  static lastMutation: { action: string; keyOrSlug: string; title: string; type: string } | null = null;

  /**
   * Safe utility to communicate with Gemini API
   */
  protected static async callGemini(prompt: string, responseMimeType?: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY_2;
    if (!apiKey) {
      throw new Error('AI_AUTH_ERROR: GEMINI_API_KEY není na serveru nakonfigurován.');
    }
    // Registr jako brána i pro Gemini: bez aktivního modelu v registru
    // se nevolá žádný natvrdo zapsaný model.
    const { aiModelRegistry } = await import('../../ai/aiModelRegistry');
    const route = await aiModelRegistry.getRoute({
      preferredProviderKey: 'gemini',
      sensitiveData: true,
    });
    if (!route || route.providerKey !== 'gemini') {
      throw new Error(
        'AI_PROVIDER_UNAVAILABLE: Registr AI modelů nepovolil žádný Gemini model pro tento dotaz (model je vypnutý, nebo mu politika citlivá data zakazuje).'
      );
    }
    const ai = new GoogleGenAI({ apiKey });
    try {
      const response = await ai.models.generateContent({
        model: route.modelName,
        contents: prompt,
        config: responseMimeType ? { responseMimeType } : undefined
      });
      return response.text || '';
    } catch (err: any) {
      console.error('[Admin Copilot] Gemini API call error:', err);
      throw new Error(`Chyba AI asistence (Gemini): ${err.message}`);
    }
  }

  /**
   * Interprets the user's natural language request and generates a safe plan.
   */
  public static generatePlan(message: string): CopilotPlan {
    return generatePlanImpl(message);
  }

}
