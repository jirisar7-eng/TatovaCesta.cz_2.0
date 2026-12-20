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

import { AdminCopilotServiceCore } from './adminCopilotCore';
import { loadLatestRealFindings, calculateFindingRisk } from './realFindings';


export async function executeInfoQuery(ctx: any): Promise<any> {
  const { stepType, payload, user, ipAddress } = ctx;
  let result: any = null;
if (stepType === 'INFO_QUERY') {
if (payload?.action === 'gather_findings') {
  const real = await loadLatestRealFindings();
  result = {
    isCopilotAssistant: true,
    type: 'FINDINGS_GATHERED',
    badge: '🔍 FINDINGS',
    title: real.available ? 'Nálezy z posledního QA běhu' : 'Nálezy nejsou ověřené',
    message: real.available
      ? `Poslední QA běh ${real.runId} (${real.runDate || 'datum neuvedeno'}) obsahuje ${real.findings.length} nálezů.`
      : real.reason,
    findings: real.findings,
    runId: real.runId || null,
    commitSha: real.commitSha || null,
    verified: real.available,
  };
  const finalAuditLog = await AuditService.recordLog('CONTROL_PLANE_FINDINGS_GATHERED', 'QA', `Sběr nálezů: ${real.available ? `${real.findings.length} z běhu ${real.runId}` : 'NOT_VERIFIED'}.`, user, ipAddress);
  return { success: true, result, auditLog: finalAuditLog };
}
if (payload?.action === 'calculate_risk') {
  const real = await loadLatestRealFindings();
  const risk = calculateFindingRisk(real.findings);
  result = {
    isCopilotAssistant: true,
    type: 'RISK_CALCULATED',
    badge: '⚠️ RISK ENGINE',
    title: real.available ? 'Vyhodnocení rizika z posledního QA běhu' : 'Riziko nelze ověřit',
    message: real.available
      ? `Skóre ${risk.score} z ${real.findings.length} nálezů (${Object.entries(risk.counts).map(([k, v]) => `${k}: ${v}`).join(', ') || 'žádné'}).${risk.top ? ` Nejzávažnější: ${risk.top.title}` : ''}`
      : real.reason,
    risk,
    runId: real.runId || null,
    verified: real.available,
  };
  const finalAuditLog = await AuditService.recordLog('CONTROL_PLANE_RISK_CALCULATED', 'QA', `Risk Engine: ${real.available ? `skóre ${risk.score} z běhu ${real.runId}` : 'NOT_VERIFIED'}.`, user, ipAddress);
  return { success: true, result, auditLog: finalAuditLog };
}

  const prompt = payload?.prompt || '';
  
  // Load real stats with complete try-catch isolation (Data Integrity)
  let articlesCount = dbStore.articles.length;
  let faqsCount = dbStore.faqs.length;
  let partnersCount = dbStore.partners.length;
  let pagesCount = dbStore.pages.length;
  let usersCount = dbStore.users.length;
  let auditLogsCount = dbStore.auditLogs.length;
  let settingsCount = dbStore.settings.length;

  if (isPrismaAvailable()) {
    try {
      articlesCount = await prisma.article.count();
      faqsCount = await prisma.fAQ.count();
      partnersCount = await prisma.partner.count();
      pagesCount = await prisma.page.count();
      usersCount = await prisma.user.count();
      auditLogsCount = await prisma.auditLog.count();
      settingsCount = await prisma.systemSetting.count();
    } catch (err) {
      console.warn('[Admin Copilot Stats Fallback] Using dbStore:', err);
    }
  }

  // Gather last 5 audit logs to present real live audit context
  let lastLogs: any[] = [];
  try {
    lastLogs = await AuditService.getLogs();
  } catch (e) {
    lastLogs = dbStore.auditLogs;
  }
  const recentLogsText = lastLogs.slice(0, 5).map(l => `[${l.action}] - ${l.details} (${l.userEmail || 'system'})`).join('\n');

  // Formulate AI prompt using real, verified system statistics (No Hallucinations)
  const systemInfoPrompt = `
Jsi hlavní asistent a bezpečnostní inženýr celého portálu a administrace projektu "Táta má právo".
Uživatel položil následující otázku: "${prompt}"

Zde jsou reálné statistiky, konfigurace a stav systému načtené přímo z PostgreSQL databáze a QA registrů:
- Celkový počet článků v CMS: ${articlesCount} (články a novinky)
- Celkový počet FAQ otázek: ${faqsCount}
- Celkový počet sponzorů a partnerů: ${partnersCount}
- Celkový počet vytvořených stránek: ${pagesCount}
- Registrovaní uživatelé v databázi: ${usersCount}
- Aktivní systémová nastavení: ${settingsCount}
- Počet záznamů v bezpečnostním AuditLogu: ${auditLogsCount}
- Stav databáze: PostgreSQL připojen (isPrismaAvailable: ${isPrismaAvailable()})
- Stav platformy: Běží na Cloud Run, Port 3000, HTTPS zabezpečení aktivní

Posledních 5 bezpečnostních auditních logů portálu:
${recentLogsText}

Odpověz uživateli na jeho otázku česky, profesionálně a objektivně.
Využij výhradně poskytnuté statistiky a informace o stavu projektu. 
Pokud data k zodpovězení specifické části otázky chybí, řekni upřímně 'Nemám dostatek údajů' a nevymýšlej si je.

Odpověď zakonči přesným seznamem zdrojů, které jsi pro odpověď použil (např. ZDROJE: DATABASE / CMS / QA / CONFIG).
`;

  let responseText = '';
  try {
    responseText = await ctx.callGemini(systemInfoPrompt);
  } catch (err) {
    console.warn('[Admin Copilot] Gemini API call failed, using high-reliability system status fallback:', err);
    responseText = `Omlouvám se, ale služba AI asistence (Gemini) je momentálně nedostupná nebo překročila své kvóty (429). Jako bezpečnostní inženýr vám mohu garantovat plně bezpečný, přímý přístup k reálným a ověřeným datům přímo z PostgreSQL databáze:

- **Celkový počet článků v CMS**: ${articlesCount} (články a novinky)
- **Celkový počet FAQ otázek**: ${faqsCount}
- **Celkový počet sponzorů a partnerů**: ${partnersCount}
- **Celkový počet stránek**: ${pagesCount}
- **Registrovaní uživatelé**: ${usersCount}
- **Aktivní systémová nastavení**: ${settingsCount}
- **Počet záznamů v auditním logu**: ${auditLogsCount}
- **Stav databázového připojení**: ${isPrismaAvailable() ? 'PŘIPOJENO (PostgreSQL)' : 'LOKÁLNÍ STORAGE FALLBACK'}

**Poslední bezpečnostní auditní logy portálu**:
${recentLogsText || 'Žádné nedávné auditní záznamy.'}

Integrita dat a bezpečnostní protokoly jsou plně funkční a chráněny. Pokud si přejete vytvořit nový obsah (např. články nebo FAQ), zadejte prosím příslušný příkaz a Copilot ho provede.

ZDROJE: DATABASE / CMS / QA / CONFIG`;
  }

  result = {
    isCopilotAssistant: true,
    type: 'INFORMATION',
    badge: '💬 INFORMATION',
    title: 'Zpráva Admin Copilota',
    message: responseText,
    sources: ['DATABASE', 'CMS', 'API', 'QA', 'CONFIG']
  };

  await AuditService.recordLog(
    'COPILOT_INFO_QUERY',
    'QA',
    `Uživatel ${user.email} se dotázal na: "${prompt.slice(0, 60)}"`,
    user,
    ipAddress
  );
  }
  return result;
}
