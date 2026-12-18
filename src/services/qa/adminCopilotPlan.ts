import { ControlPlaneService } from '../controlPlaneService';
import { qaAuditEngine } from './qaAuditEngine';
import { synthesisMultiAIOrchestrator } from './ai/synthesisMultiAIOrchestrator';
import { AIAnalysisContext } from './ai/types';
import { AuditService } from '../auditService';
import { User } from '../../types';
import { GoogleGenAI } from '@google/genai';
import { CmsService } from '../cmsService';
import { TextService } from '../textService';
import { SettingsService } from '../settingsService';
import { isPrismaAvailable, prisma } from '../../db/prisma';
import { dbStore } from '../dbStore';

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

import { AdminCopilotService } from './adminCopilot';

export function generatePlanImpl(message: string): CopilotPlan {
  const msg = message.toLowerCase().trim();

  // 1. CRITICAL SECURITY ACTION GATES (RBAC, MFA, secrets, database deletion/writes, DNS, deployment)
  const criticalKeywords = [
    'smazat databázi', 'delete database', 'drop table', 'mfa bypass', 'mfa', 'bypass', 
    'disable mfa', 'vypnout mfa', 'změnit rbac', 'change rbac', 'bypass rbac', 
    'add admin role', 'přidat roli admin', 'dns', 'záznam dns', 'dns record', 
    'vercel api', 'secrets', 'env keys', 'heslo', 'password', 'totp secret', 'totp', 
    'delete critical', 'smazat kritická data'
  ];
  if (criticalKeywords.some(keyword => msg.includes(keyword))) {
    return {
      queryType: 'CRITICAL_REJECT',
      title: 'Kritická operace zamítnuta (Critical Action Gate)',
      explanation: 'Požadovaná akce spadá pod kritické bezpečnostní změny, které Copilot z bezpečnostních důvodů (Security First) nesmí provádět.',
      status: 'PENDING',
      steps: [
        {
          id: 'step_critical_reject',
          title: 'Bezpečnostní blokování operace',
          type: 'CRITICAL_REJECT',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Zobrazí oficiální vyjádření a přesměruje uživatele na bezpečné schvalovací kanály.'
        }
      ]
    };
  }

  
  // 1.5 CONTROL PLANE MUTATION (Foundation Phase)
  const analysis = ControlPlaneService.analyzeIntent(message);
  if (analysis.willMutate) {
     return {
      queryType: 'CONTROL_PLANE_ACTION',
      title: analysis.riskLevel === 'P0' || analysis.requiredApproval === 'CRITICAL_MUTATION' ? 'Návrh mutace Control Plane (CRITICAL)' : 'Návrh mutace Control Plane',
      explanation: 'Copilot analyzoval požadavek a vytvořil plán pro systémovou mutaci. Změna vyžaduje 48h Snapshot a schválení.',
      status: 'REQUIRES_CONFIRMATION',
      steps: [
        {
          id: 'step_cp_analyze',
          title: 'Control Plane Analýza',
          type: 'INFO_QUERY',
          status: 'COMPLETED',
          requiresConfirmation: false,
          explanation: `Riziko: ${analysis.riskLevel}, Oprávnění: ${analysis.requiredPermissions.join(',')}, Backup: ${analysis.backupPlan}`
        },
        {
          id: 'step_cp_execute',
          title: 'Zahájení bezpečné exekuce',
          type: 'MUTATION_ACTION',
          status: 'PENDING',
          requiresConfirmation: true,
          explanation: 'Vytvoří 48h snapshot a vyčká na schválení (pokud je vyžadováno).',
          payload: { action: 'control_plane', intent: message }
        }
      ]
    };
  }

  // 2. SAFE ADMINISTRATIVE MUTATIONS (CREATE/UPDATE Article, News, FAQ, Sponsor, CMS Settings, SEO, texts)
  const hasMutationVerb = msg.includes('vytvoř') || msg.includes('nový') || msg.includes('nová') || msg.includes('create') || msg.includes('uprav') || msg.includes('update') || msg.includes('aktualizuj') || msg.includes('změň') || msg.includes('přidej') || msg.includes('add');

  const isArticle = hasMutationVerb && (msg.includes('člán') || msg.includes('article'));
  const isNews = hasMutationVerb && (msg.includes('novin') || msg.includes('news'));
  const isFaq = hasMutationVerb && msg.includes('faq');
  const isSponsor = hasMutationVerb && (msg.includes('sponzor') || msg.includes('partner'));
  const isCmsSetting = hasMutationVerb && (msg.includes('nastaven') || msg.includes('settings') || msg.includes('seo') || msg.includes('metadata') || msg.includes('text') || msg.includes('povolen'));

  if (isArticle || isNews || isFaq || isSponsor || isCmsSetting) {
    let actionName = 'Úprava CMS/Portálu';
    if (isArticle) actionName = 'Vytvoření/Úprava článku';
    if (isNews) actionName = 'Vytvoření/Úprava novinky';
    if (isFaq) actionName = 'Vytvoření/Úprava FAQ';
    if (isSponsor) actionName = 'Vytvoření/Úprava partnera/sponzora';
    if (isCmsSetting) actionName = 'Úprava CMS nastavení / portal textů';

    return {
      queryType: 'SAFE_MUTATION',
      title: `Plán pro bezpečné provedení: ${actionName}`,
      explanation: 'Navrhovaný administrativní plán. Změna bude provedena výhradně přes autorizované Admin API a následně deterministicky ověřena v databázi.',
      status: 'REQUIRES_CONFIRMATION',
      steps: [
        {
          id: 'step_propose_mutation',
          title: 'Příprava a schválení změny (Action Plan)',
          type: 'MUTATION_ACTION',
          status: 'PENDING',
          requiresConfirmation: true,
          explanation: 'Zobrazí navržené změny (titulek, obsah, parametry) k potvrzení administrátorem.',
          payload: { prompt: message }
        },
        {
          id: 'step_verify_mutation',
          title: 'Deterministické ověření zápisu (Database Verification)',
          type: 'VERIFY_ACTION',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Ověří fyzický zápis v PostgreSQL/Prisma databázi a vytvoří auditní záznam.'
        }
      ]
    };
  }

  // 3. QA LEGACY FLOWS
  if (msg.includes('ověř') || msg.includes('funkční') || msg.includes('overit') || msg.includes('funkcni')) {
    return {
      queryType: 'VERIFY_FIX',
      title: 'Plán pro bezpečné ověření funkčnosti opravy',
      explanation: 'Kritická operace: Vyžaduje spuštění nového deterministického QA auditu ke stažení aktuálního stavu repozitáře a následně AI Council vyhodnocení konsenzu.',
      status: 'REQUIRES_CONFIRMATION',
      steps: [
        {
          id: 'step_run_audit',
          title: 'Spustit nový kompletní QA audit systému',
          type: 'RUN_AUDIT',
          status: 'PENDING',
          requiresConfirmation: true,
          explanation: 'Spustí deterministický testovací cyklus (Static, API, DB, Invariants, E2E) pro ověření stavu.'
        },
        {
          id: 'step_ai_verify',
          title: 'Nezávislá AI analýza výsledků (AI Council)',
          type: 'AI_COUNCIL_ANALYSIS',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Spustí nezávislé posouzení modelů Gemini a Grok nad čerstvými výsledky QA auditu.'
        }
      ]
    };
  }

  if (msg.includes('grok') && msg.includes('gemini')) {
    return {
      queryType: 'EXPLICIT_PROVIDERS',
      title: 'Plán pro nezávislou více-AI kontrolu (Gemini & Grok)',
      explanation: 'AI Council provede paralelní posouzení za účasti obou klíčových analytiků (Gemini i Grok) na základě stávajících zjištění.',
      status: 'PENDING',
      steps: [
        {
          id: 'step_explicit_council',
          title: 'Paralelní kontrola oběma analytiky (Gemini + Grok)',
          type: 'EXPLICIT_PROVIDERS',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Spustí obě AI nezávisle a Consensus Engine vyhodnotí shodu.',
          payload: { preferredProviders: ['gemini', 'grok'] }
        }
      ]
    };
  }

  if (msg.includes('riziko') || msg.includes('nejvetsi') || msg.includes('najdi') || msg.includes('risk')) {
    return {
      queryType: 'RISK_ANALYSIS',
      title: 'Plán pro hloubkové posouzení bezpečnostních rizik',
      explanation: 'Analýza stávajících QA nálezů se zaměřením na závažnost (P0/P1), bezpečnostní dopady a potenciální hrozby.',
      status: 'PENDING',
      steps: [
        {
          id: 'step_risk_analysis',
          title: 'Zhodnocení rizik a dopadů (AI Council)',
          type: 'RISK_ANALYSIS',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'AI Rada vyhodnotí kritická zranitelná místa a vygeneruje formální rizikovou mapu.'
        }
      ]
    };
  }

  
  // 3.5 PHASE 3: RISK INTELLIGENCE & TICKETING
  if (msg.includes('největší problém') || msg.includes('najdi problém') || msg.includes('technický dluh') || msg.includes('ticket')) {
    return {
      queryType: 'RISK_INTELLIGENCE',
      title: 'Analýza a správa technických rizik (Control Plane Phase 3)',
      explanation: 'Copilot analyzuje findings (nálezy), vyhodnotí Project Priority Score, zajistí deduplikaci a navrhne vytvoření SynthesisTicketu k řešení root cause.',
      status: 'REQUIRES_CONFIRMATION',
      steps: [
        {
          id: 'step_gather_findings',
          title: 'Sběr a korelace dat z QA & Audit logů',
          type: 'INFO_QUERY',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Získá aktuální stav systému, identifikuje opakující se problémy a vygeneruje ControlPlaneFindings.',
          payload: { action: 'gather_findings' }
        },
        {
          id: 'step_risk_engine',
          title: 'Deterministický Risk Engine & Project Priority Score',
          type: 'INFO_QUERY',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Vypočte objektivní skóre, oddělí root cause od symptomů a vyhodnotí blast radius.',
          payload: { action: 'calculate_risk' }
        },
        {
          id: 'step_create_ticket',
          title: 'Vytvoření (Deduplikace) SynthesisTicketu',
          type: 'MUTATION_ACTION',
          status: 'PENDING',
          requiresConfirmation: true,
          explanation: 'Navrhne vytvoření dedikovaného ticketu v databázi pro zjištěná rizika.',
          payload: { action: 'create_ticket', intent: message }
        }
      ]
    };
  }

  if (msg.includes('opravu') || msg.includes('navrhni') || msg.includes('fix') || msg.includes('opravit')) {
    return {
      queryType: 'FIX_PROPOSAL',
      title: 'Plán pro návrh opravy a technické doporučení',
      explanation: 'Generování konkrétních akčních kroků, kódu a testů k nápravě stávajících chyb.',
      status: 'PENDING',
      steps: [
        {
          id: 'step_fix_proposal',
          title: 'Generování nápravných doporučení a oprav',
          type: 'FIX_PROPOSAL',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'AI Council vygeneruje technický detail pro doporučené opravy (recommendedFixes).'
        }
      ]
    };
  }

  // 4. GENERAL QUESTIONS & STATISTICS (INFORMATION)
  const isInfoQuery = msg.includes('kolik') || msg.includes('jaký') || msg.includes('přehled') || 
                      msg.includes('cms') || msg.includes('články') || msg.includes('faq') || 
                      msg.includes('sponzoři') || msg.includes('uživatelé') || msg.includes('rbac') || 
                      msg.includes('moduly') || msg.includes('databáze') || msg.includes('api') || 
                      msg.includes('qa') || msg.includes('care hub') || msg.includes('status') || 
                      msg.includes('stav') || msg.includes('statistika') || msg.includes('info');

  if (isInfoQuery) {
    return {
      queryType: 'INFORMATION_QUERY',
      title: 'Získání systémových informací',
      explanation: 'Copilot načte živá data z databáze a QA registrů a poskytne přesný přehled bez provádění změn.',
      status: 'PENDING',
      steps: [
        {
          id: 'step_info_query',
          title: 'Dotaz na systémový stav a statistiky',
          type: 'INFO_QUERY',
          status: 'PENDING',
          requiresConfirmation: false,
          explanation: 'Načte bezpečně statistiky a vygeneruje odpověď založenou na reálných datech.',
          payload: { prompt: message }
        }
      ]
    };
  }

  // Default Fallback
  return {
    queryType: 'ANALYZE_FAILURES',
    title: 'Plán pro nezávislou analýzu chyb a selhání',
    explanation: 'AI Rada analyzuje stávající selhání, stack trace a příčiny problémů nalezených v posledním QA auditu.',
    status: 'PENDING',
    steps: [
      {
        id: 'step_general_analysis',
        title: 'Nezávislá analýza selhání (AI Council)',
        type: 'AI_COUNCIL_ANALYSIS',
        status: 'PENDING',
        requiresConfirmation: false,
        explanation: 'AI analytici rozklíčují příčiny chyb a poskytnou technické shrnutí.'
      }
    ]
  };
}

/**
 * Safely executes a specific step of the generated plan.
 * Requires proper admin role (RBAC) and audits the action.
 */
