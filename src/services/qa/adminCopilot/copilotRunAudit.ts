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
import { isAiAnalysisStep } from '../copilotTypes';
import { buildQaRunAnalysisInput, latestCompletedRun } from '../qaRunContext';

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
    `Proveden kompletní QA audit systému (Run ID: ${result.runId}). Verdikt: ${result.verdict}. Celkové skóre: ${result.scores?.overall ?? '—'}${result.scores?.overall === null || result.scores?.overall === undefined ? '' : '%'}`,
    user,
    ipAddress
  );

// --- AI COUNCIL CONCENSUS / RISK / FIX FLOWS ---
} else if (isAiAnalysisStep(stepType)) {
  // Sofie nahrazuje Copilota i AI Council: analýza se zařadí do fronty
  // Sofie, žádný cizí model se za ni nevydává a odpověď není okamžitá.
  const runs = await qaAuditEngine.getRuns();
  const latestRun = latestCompletedRun(runs);
  if (!latestRun) {
    throw new Error('Nelze předat analýzu Sofii, protože nebyl nalezen žádný předchozí běh QA auditu. Nejdřív spusťte QA audit.');
  }
  const input = buildQaRunAnalysisInput(latestRun);
  const topFindings = (input.findings || []).slice(0, 10)
    .map((f: any) => `- [${f.severity || '?'}] ${String(f.title || f.message || f.finding || '').slice(0, 140)}`)
    .join('\n');
  const adminPrompt = typeof payload?.prompt === 'string' ? payload.prompt.trim().slice(0, 800) : '';
  const question = [
    'Admin QA analýza pro Sofii (administrace Táta má právo).',
    adminPrompt ? `Zadání administrátora: ${adminPrompt}` : '',
    `Poslední QA běh ${latestRun.id}, commit ${input.commitSha}, prostředí ${input.environment}.`,
    `Počty: pass ${input.counts.pass}, fail ${input.counts.fail}, P0 ${input.counts.p0}, P1 ${input.counts.p1}, P2 ${input.counts.p2}, P3 ${input.counts.p3}. Celkové skóre ${input.scores.overall ?? '—'}.`,
    topFindings ? `Nejzávažnější nálezy:\n${topFindings}` : 'Běh neuvádí žádné nálezy.',
    'Prosím analyzuj příčiny selhání, největší riziko a navrhni konkrétní opravy. Rozliš ověřené od neověřeného.',
  ].filter(Boolean).join('\n').slice(0, 2000);
  const { enqueueQuestion } = await import('../../sofieChatQueue');
  const queued = await enqueueQuestion(question, '/administrace/qa/sofie', user?.id || null);
  result = {
    queuedForSofie: true,
    questionId: queued.id,
    pollToken: queued.pollToken,
    status: queued.status,
    qaRunId: latestRun.id,
    message: 'Analýza je zařazená ve frontě Sofie. Odpověď obvykle během minut až desítek minut, ne okamžitě; když Sofie právě neběží, dotaz počká ve frontě.',
  };
  await AuditService.recordLog(
    'SOFIE_QA_ANALYSIS_QUEUED',
    'QA',
    `Analýza QA běhu ${latestRun.id} předaná do fronty Sofie (dotaz ${queued.id}).`,
    user,
    ipAddress
  );
  }
  return result;
}
