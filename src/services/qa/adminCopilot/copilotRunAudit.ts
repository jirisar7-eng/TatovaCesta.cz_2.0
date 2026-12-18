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


export async function executeRunAudit(ctx: any): Promise<any> {
  const { stepType, payload, user, ipAddress } = ctx;
  let result: any = null;
if (stepType === 'RUN_AUDIT') {
  console.log('[Admin Copilot] Triggering QA Audit Engine run...');
  result = await qaAuditEngine.runAudit(undefined, { isIncremental: false });

  await AuditService.recordLog(
    'COPILOT_ADMIN_ACTION',
    'QA',
    `Úspěšně proveden kompletní QA audit systému (Run ID: ${result.id}). Celkové skóre: ${result.overallScore}%`,
    user,
    ipAddress
  );

// --- AI COUNCIL CONCENSUS / RISK / FIX FLOWS ---
} else if (
  stepType === 'AI_COUNCIL_ANALYSIS' ||
  stepType === 'RISK_ANALYSIS' ||
  stepType === 'FIX_PROPOSAL' ||
  stepType === 'EXPLICIT_PROVIDERS'
) {
  const runs = await qaAuditEngine.getRuns();
  const latestRun = runs[0];
  if (!latestRun) {
    throw new Error('Nelze provést AI analýzu, protože nebyl nalezen žádný předchozí běh QA auditu.');
  }

  const statsCounts = (latestRun as any)?.stats?.counts || (latestRun as any)?.counts || {};
  const statsScores = (latestRun as any)?.stats?.scores || (latestRun as any)?.scores || {};

  const contextPayload: AIAnalysisContext = {
    commitSha: latestRun.commitSha || 'main-HEAD',
    branch: latestRun.branch || 'main',
    environment: latestRun.environment || 'production',
    qaRunId: latestRun.id,
    forceExecute: true,
    testResults: {
      metrics: {
        pages: latestRun.pagesScanned || 10,
        routes: 15,
        components: 25,
        buttons: latestRun.buttonsScanned || 40,
        links: latestRun.linksScanned || 50,
        forms: latestRun.formsScanned || 8,
        apiEndpoints: latestRun.apiEndpointsScanned || 20,
        prismaModels: latestRun.prismaModelsScanned || 12,
        e2eTests: latestRun.e2eTestsScanned || 15
      },
      scores: {
        functional: statsScores.functional ?? latestRun.functionalScore ?? 100,
        security: statsScores.security ?? latestRun.securityScore ?? 100,
        api: statsScores.api ?? latestRun.apiScore ?? 100,
        persistence: statsScores.persistence ?? latestRun.persistenceScore ?? 100,
        e2e: statsScores.e2e ?? latestRun.e2eScore ?? 100,
        overall: statsScores.overall ?? latestRun.overallScore ?? 100
      },
      counts: {
        pass: statsCounts.pass ?? latestRun.passCount ?? 0,
        fail: statsCounts.fail ?? latestRun.failCount ?? 0,
        partial: statsCounts.partial ?? 0,
        notTested: statsCounts.notTested ?? 0,
        p0: statsCounts.p0 ?? latestRun.p0Count ?? 0,
        p1: statsCounts.p1 ?? latestRun.p1Count ?? 0,
        p2: statsCounts.p2 ?? latestRun.p2Count ?? 0,
        p3: statsCounts.p3 ?? latestRun.p3Count ?? 0,
        discovered: statsCounts.discovered,
        tested: statsCounts.tested,
        verifiedSkipped: statsCounts.verifiedSkipped
      },
      findings: latestRun.findings || []
    }
  };

  const preferredProviders = payload?.preferredProviders || ['gemini', 'grok'];
  console.log(`[Admin Copilot] Triggering AI Council analysis with preferred providers: ${preferredProviders.join(', ')}...`);

  const analysisReport = await synthesisMultiAIOrchestrator.analyze(contextPayload, {
    mode: 'council',
    preferredProviders,
    forceExecute: true,
    qaRunId: latestRun.id
  });

  const { prisma: localPrisma } = await import('../../../db/prisma');
  if (isPrismaAvailable()) {
    try {
      await localPrisma.qARun.update({
        where: { id: latestRun.id },
        data: {
          aiReportJson: JSON.stringify(analysisReport),
          verdict: analysisReport.aiVerdict
        }
      });
    } catch (e) {
      console.warn('[Admin Copilot] Could not update QARun aiReportJson in DB:', e);
    }
  }

  result = analysisReport;

  await AuditService.recordLog(
    'AI_COUNCIL_ANALYSIS',
    'QA',
    `AI Council provedl nezávislou analýzu s modely [${preferredProviders.join(', ')}] pro Run ID: ${latestRun.id}. Verdikt: ${analysisReport.aiVerdict}`,
    user,
    ipAddress
  );
  }
  return result;
}
