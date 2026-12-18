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

export interface CopilotStep {
  id: string;
  title: string;
  type: 'RUN_AUDIT' | 'AI_COUNCIL_ANALYSIS' | 'RISK_ANALYSIS' | 'FIX_PROPOSAL' | 'EXPLICIT_PROVIDERS' | 'INFO_QUERY' | 'MUTATION_ACTION' | 'VERIFY_ACTION' | 'CRITICAL_REJECT';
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

import { generatePlanImpl } from '../adminCopilotPlan';

import { AdminCopilotServiceCore } from './adminCopilotCore';

import { executeInfoQuery } from './copilotInfoQuery';
import { executeMutation } from './copilotMutation';
import { executeVerify } from './copilotVerify';
import { executeRunAudit } from './copilotRunAudit';

export class AdminCopilotServicePart1 extends AdminCopilotServiceCore {
  public static async executeStep(
    stepType: string,
    payload: any,
    user: User,
    ipAddress = '127.0.0.1'
  ): Promise<{ success: boolean; result: any; auditLog: any }> {
    console.log(`[Admin Copilot] Executing step: ${stepType} for user ${user.email}`);

    // Audit administrative action start
    await AuditService.recordLog(
      'COPILOT_EXECUTE_STEP_START',
      'QA',
      `Uživatel ${user.email} zahájil krok copilota: ${stepType}`,
      user,
      ipAddress
    );

    let result: any = null;
    const ctx = { stepType, payload, user, ipAddress, callGemini: (p: string, m?: string) => this.callGemini(p, m), lastMutation: this.lastMutation, setLastMutation: (v: any) => { this.lastMutation = v; } };

    try {
      // --- CRITICAL REJECT ACTION ---
      if (stepType === 'CRITICAL_REJECT') {
        result = {
          isCopilotAssistant: true,
          type: 'CRITICAL_ACTION',
          badge: '🔴 CRITICAL ACTION',
          title: 'Operace zablokována - Vyžadována Critical Action Gate',
          message: 'Lituji, ale požadovaná operace (např. obcházení RBAC, změna MFA, přímý zápis do databáze, konfigurace tajemství nebo správa DNS) je klasifikována jako kritická bezpečnostní změna. \n\nZ bezpečnostních důvodů (Security First) nemá Admin Copilot oprávnění tyto změny provádět přímo. Tyto akce musí být provedeny oprávněným administrátorem přes k tomu určené zabezpečené rozhraní portálu s vícefaktorovým ověřením (MFA) a podléhají schválení v rámci Critical Action Gate.',
          sources: ['CONFIG', 'SECURITY']
        };

        await AuditService.recordLog(
          'COPILOT_CRITICAL_BLOCKED',
          'QA',
          `Zablokována kritická bezpečnostní operace pro uživatele ${user.email}`,
          user,
          ipAddress
        );

      // --- INFORMATION QUERY ACTION ---
      } else if (stepType === 'INFO_QUERY') {
        result = await executeInfoQuery(ctx);
      } else if (stepType === 'MUTATION_ACTION') {
        result = await executeMutation(ctx);
      } else if (stepType === 'VERIFY_ACTION') {
        result = await executeVerify(ctx);
      } else if (stepType === 'RUN_AUDIT') {
        result = await executeRunAudit(ctx);
      } else {
        throw new Error(`Nepodporovaný typ kroku copilota: ${stepType}`);
      }

      const endLog = await AuditService.recordLog(
        'COPILOT_EXECUTE_STEP_SUCCESS',
        'QA',
        `Úspěšně dokončen krok copilota: ${stepType}`,
        user,
        ipAddress
      );

      return { success: true, result, auditLog: endLog };
    } catch (error: any) {
      console.error(`[Admin Copilot] Error executing step ${stepType}:`, error);
      const errLog = await AuditService.recordLog(
        'COPILOT_EXECUTE_STEP_FAILED',
        'QA',
        `Krok copilota ${stepType} selhal: ${error.message}`,
        user,
        ipAddress
      );

      return { success: false, result: null, auditLog: errLog };
    }
  }
}
