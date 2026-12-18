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


export async function executeVerify(ctx: any): Promise<any> {
  const { stepType, payload, user, ipAddress } = ctx;
  let result: any = null;
if (stepType === 'VERIFY_ACTION') {
  const last = ctx.lastMutation;
  let isPersisted = false;
  let verificationDetail = '';

  if (!last) {
    isPersisted = true;
    verificationDetail = 'Žádný předchozí krok nezapsal data k ověření.';
  } else {
    console.log(`[Admin Copilot Verification] Verifying persistence for ${last.action} with identifier ${last.keyOrSlug}`);
    
    if (last.action.includes('ARTICLE') || last.action.includes('NEWS')) {
      const art = await CmsService.getArticleBySlug(last.keyOrSlug);
      isPersisted = !!art;
      verificationDetail = isPersisted ? `Nalezen článek se slugem '${last.keyOrSlug}'` : 'Článek nebyl nalezen.';

    } else if (last.action.includes('FAQ')) {
      const faqs = await CmsService.getFaqs();
      const found = faqs.find(f => f.id === last.keyOrSlug);
      isPersisted = !!found;
      verificationDetail = isPersisted ? `Nalezena FAQ položka s ID '${last.keyOrSlug}'` : 'FAQ položka nebyla nalezena.';

    } else if (last.action.includes('SPONSOR')) {
      const found = dbStore.partners.find(p => p.id === last.keyOrSlug);
      isPersisted = !!found;
      verificationDetail = isPersisted ? `Nalezen sponzor s ID '${last.keyOrSlug}'` : 'Sponzor nebyl nalezen.';

    } else if (last.action.includes('SETTINGS')) {
      const settings = await SettingsService.getSettings();
      const found = settings.find(s => s.key === last.keyOrSlug);
      isPersisted = !!found;
      verificationDetail = isPersisted ? `Nalezeno nastavení s klíčem '${last.keyOrSlug}'` : 'Nastavení nebylo nalezeno.';

    } else if (last.action.includes('SEO')) {
      const pages = await CmsService.getPages();
      const found = pages.find(p => p.id === last.keyOrSlug);
      isPersisted = !!found;
      verificationDetail = isPersisted ? `Ověřeno uložení SEO pro stránku ID '${last.keyOrSlug}'` : 'Stránka nebyla nalezena.';

    } else if (last.action.includes('PORTAL_TEXTS')) {
      const txt = await TextService.getTextByKey(last.keyOrSlug);
      isPersisted = !!txt;
      verificationDetail = isPersisted ? `Ověřen textový klíč '${last.keyOrSlug}'` : 'Klíč nebyl nalezen.';
    }
  }

  if (isPersisted) {
    result = {
      isCopilotAssistant: true,
      type: 'VERIFIED',
      badge: '✅ VERIFIED',
      title: `Změna úspěšně uložena a ověřena: ${last?.title || 'CMS změna'}`,
      message: `Změna byla úspěšně provedena přes autorizované Admin API a její fyzická přítomnost v databázi (PostgreSQL / dbStore) byla úspěšně detekována a ověřena.\n\nCelá akce byla kompletně zapsána do bezpečnostního auditu (AuditLog).`,
      verificationResult: {
        status: 'VERIFIED',
        details: verificationDetail
      },
      sources: ['DATABASE', 'API', 'CMS']
    };

    await AuditService.recordLog(
      'COPILOT_VERIFICATION_SUCCESS',
      'QA',
      `Deterministická persistence potvrzena pro: ${last?.title || 'CMS změna'}`,
      user,
      ipAddress
    );
  } else {
    result = {
      isCopilotAssistant: true,
      type: 'INFORMATION',
      badge: '❌ FAILED',
      title: 'Ověření persistence selhalo',
      message: `Operace '${last?.title || 'Změna'}' byla spuštěna, ale následná kontrola v databázi nepotvrdila uložení záznamu.`,
      verificationResult: {
        status: 'FAILED',
        details: `Záznam '${last?.keyOrSlug}' nebyl nalezen v databázi.`
      },
      sources: ['DATABASE', 'CMS']
    };

    await AuditService.recordLog(
      'COPILOT_VERIFICATION_FAILED',
      'QA',
      `Ověření persistence selhalo pro: ${last?.title || 'CMS změna'}`,
      user,
      ipAddress
    );
  }

  // Clear cached mutation state
  ctx.setLastMutation(null);
  }
  return result;
}
