import crypto from 'crypto';
import { User, UserRole } from '../../types';
import { ControlPlaneCapability } from '../../types/controlPlane';
import {
  ControlPlaneAuthorization,
  ORION_BASE_CAPABILITIES
} from '../controlPlaneAuthorization';
import { ControlPlaneService } from '../controlPlaneService';
import { aiPolicyEngine } from '../ai/aiPolicyEngine';
import { AuditService } from '../auditService';
import { OrionService } from '../audit/orionService';
import { AiService } from '../AiService';
import { sanitizeText } from '../qa/ai/sanitizer';
import { OrionPermissionResolver } from './orionPermissionResolver';
import {
  OrionContext,
  OrionIntent,
  OrionProposedAction,
  OrionQueryRequest,
  OrionQueryResponse
} from './orionTypes';

export const VALID_CONTROL_PLANE_CAPABILITIES: readonly ControlPlaneCapability[] = [
  'content.read',
  'content.create',
  'content.write',
  'content.publish',
  'legal.read',
  'legal.research',
  'judikatura.read',
  'ai.chat',
  'ai.generate',
  'cms.write',
  'settings.read',
  'settings.write',
  'users.read',
  'users.write',
  'users.manage',
  'rbac.manage',
  'qa.run',
  'audit.run',
  'github.read',
  'github.branch.create',
  'github.commit',
  'github.push.feature',
  'github.pr.create',
  'database.read',
  'database.migrate',
  'vps.read',
  'vps.write',
  'deploy.production',
  'security.policy.write',
  'project.manage',
  'moderation.read',
  'moderation.write'
];

export class OrionControlPlane {
  /**
   * Classifies the operational and contextual intent of the user query.
   * CRITICAL SECURITY PRINCIPLE:
   * Intent classification NEVER acts as a security or authorization boundary.
   * Intent only determines the appropriate conversational/task workflow.
   * Permissions and capabilities are ALWAYS strictly evaluated server-side via RBAC & ControlPlaneAuthorization.
   */
  public static classifyIntent(
    message: string,
    currentRoute: string = '/',
    requestedCapability?: string
  ): OrionIntent {
    const lower = message.toLowerCase().trim();

    // 1. Operational / System Action intent
    const operationalKeywords = [
      'restart', 'restartuj', 'restartovat', 'reboot', 'vypni', 'zastav službu',
      'migrace', 'migruj', 'deploy', 'deploynout', 'nasaď', 'drop databáze',
      'smazat cache', 'vyčistit cache', 'uprav konfiguraci', 'změň nastavení',
      'přidej uživatele', 'smazat uživatele', 'vps exec', 'vps reboot'
    ];
    if (
      requestedCapability === 'vps.write' ||
      requestedCapability === 'deploy.production' ||
      requestedCapability === 'database.migrate' ||
      requestedCapability === 'settings.write' ||
      operationalKeywords.some((kw) => lower.includes(kw))
    ) {
      return 'operational';
    }

    // 2. Audit intent
    const auditKeywords = [
      'audit', 'auditu', 'auditní', 'auditovat', 'prověřit systém',
      'bezpečnostní prověrka', 'kontrola zranitelností', 'audit findings', 'spusť audit', 'proveď audit'
    ];
    if (
      requestedCapability === 'audit.run' ||
      requestedCapability === 'qa.run' ||
      auditKeywords.some((kw) => lower.includes(kw))
    ) {
      return 'audit';
    }

    // 3. Conversational intent (chit-chat, greeting, casual talk)
    const conversationalKeywords = [
      'pokec', 'pokecat', 'popovídat', 'chci si jen pokecat', 'jen tak pokecat',
      'ahoj', 'čau', 'cau', 'dobrý den', 'dobry den', 'zdravím', 'jak se máš', 'jak je',
      'kdo jsi', 'co děláš', 'děkuji', 'dík', 'díky', 'vtip', 'pověz mi vtip',
      'jak se jmenuješ', 'ahoj orione', 'čau orione'
    ];
    if (
      conversationalKeywords.some((kw) => lower.includes(kw)) ||
      lower === 'ahoj' ||
      lower === 'čau' ||
      lower === 'cau' ||
      lower === 'dobry den' ||
      lower === 'dobrý den'
    ) {
      return 'conversational';
    }

    // 4. Content generation intent
    const contentKeywords = [
      'napiš', 'sepiš', 'vytvoř text', 'navrhni text', 'předloha', 'vzor textu',
      'osnova', 'dopis pro', 'vygeneruj dopis', 'sestav zprávu', 'předlohu podání'
    ];
    if (contentKeywords.some((kw) => lower.includes(kw))) {
      return 'content_generation';
    }

    // 5. Analytical intent
    const analyticalKeywords = [
      'analyzuj', 'analýza', 'vyhodnoť', 'zhodnoť', 'statistika', 'statistiky',
      'porovnej', 'srovnej data', 'analýza dat'
    ];
    if (analyticalKeywords.some((kw) => lower.includes(kw))) {
      return 'analytical';
    }

    // 6. Guidance intent (portal navigation & procedural/legal guidance)
    const guidanceKeywords = [
      'kde najdu', 'jak se dostat', 'kde je', 'formulář', 'návod', 'průvodce',
      'střídavá péče', 'výživné', 'kalkulačka', 'biff', 'soud', 'návrh na',
      'rozsudek', 'předběžné opatření', 'ospod', 'nález soudu', 'judikatur',
      'krizov', 'coparent', 'styk s dítětem', 'osobní spis', 'můj případ',
      'formulář', 'sponzor'
    ];
    if (guidanceKeywords.some((kw) => lower.includes(kw))) {
      return 'guidance';
    }

    // 7. Informational intent (technology, architecture, general knowledge explanations)
    return 'informational';
  }
  /**
   * Resolves current Sofie context based strictly on authenticated user and current route.
   */
  public static resolveContext(
    user: User | undefined,
    currentRoute: string = '/',
    pageContext?: Record<string, any>,
    existingCorrelationId?: string
  ): OrionContext {
    const correlationId =
      existingCorrelationId ||
      `sofie-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const resolvedPermissions = OrionPermissionResolver.resolveEffectivePermissions(user);
    const userRole: UserRole | 'ANONYMOUS' = resolvedPermissions.userRole;
    const effectiveCapabilities: ControlPlaneCapability[] = resolvedPermissions.orionEffectiveCapabilities;

    return {
      user,
      userRole,
      effectiveCapabilities,
      currentRoute,
      pageContext,
      correlationId
    };
  }

  /**
   * Main entrypoint for processing any Sofie query across the portal.
   * Enforces:
   * 1. Identity & Zero-Trust Check
   * 2. Capability verification (existing ControlPlaneAuthorization)
   * 3. AI Policy Engine validation
   * 4. Intent analysis (mutation / destructive checks)
   * 5. Audit & Process Tracing
   */
  public static async processQuery(
    context: OrionContext,
    request: OrionQueryRequest,
    ipAddress: string = '127.0.0.1'
  ): Promise<OrionQueryResponse> {
    const correlationId =
      request.correlationId ||
      context.correlationId ||
      `sofie-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const { user, currentRoute, pageContext } = context;
    const sanitizedMessage = sanitizeText(request.message || '').trim();

    // Classify intent for workflow routing (never as an authorization boundary)
    const intent = this.classifyIntent(
      sanitizedMessage,
      currentRoute,
      request.requestedCapability
    );

    // Determine scope
    let scope: 'PUBLIC' | 'AUTHENTICATED' | 'ELEVATED' = 'PUBLIC';
    if (user) {
      scope =
        user.role === 'SUPER_ADMIN' || user.role === 'ADMIN'
          ? 'ELEVATED'
          : 'AUTHENTICATED';
    }

    // 0. CAPABILITY DISCOVERY ("Orione, s čím mi můžeš pomoct?")
    const lowerMsg = sanitizedMessage.toLowerCase();
    const isDiscoveryQuery =
      lowerMsg.includes('s čím mi můžeš pomoct') ||
      lowerMsg.includes('s čím pomůžeš') ||
      lowerMsg.includes('co umíš') ||
      lowerMsg.includes('co všechno umíš') ||
      lowerMsg.includes('jaké mám oprávnění') ||
      lowerMsg.includes('jaké máš schopnosti') ||
      lowerMsg.includes('moje oprávnění') ||
      lowerMsg.includes('moje schopnosti') ||
      lowerMsg.includes('jaké jsou tvoje schopnosti') ||
      lowerMsg.includes('co pro mě můžeš udělat') ||
      lowerMsg.includes('jaké mám možnosti');

    if (isDiscoveryQuery && !request.requestedCapability) {
      const resolved = OrionPermissionResolver.resolveEffectivePermissions(user, { ipAddress, route: currentRoute });
      const discoveryText = OrionPermissionResolver.generateCapabilityDiscoveryResponse(resolved);

      await AuditService.recordLog(
        'ORION_CAPABILITY_DISCOVERY',
        'ORION_CONTROL_PLANE',
        `Sofie Capability Discovery vyžádána uživatelem ${user ? user.email : 'ANONYMOUS'} (${resolved.userRole})`,
        user,
        ipAddress
      );

      return {
        correlationId,
        timestamp: new Date().toISOString(),
        decision: 'AI_RECOMMENDATION',
        trustLevel: 'AI_RECOMMENDATION',
        source: 'DETERMINISTIC',
        message: discoveryText,
        effectiveCapabilities: resolved.orionEffectiveCapabilities,
        intent,
        scope
      };
    }

    // 1. CAPABILITY VALIDATION & RECOGNITION (FAIL-CLOSED)
    if (request.requestedCapability) {
      // Is it a recognized Control Plane Capability?
      if (!VALID_CONTROL_PLANE_CAPABILITIES.includes(request.requestedCapability)) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message: `ZAMÍTNUTO (FAIL CLOSED): Neznámá capability '${request.requestedCapability}'.`,
          effectiveCapabilities: context.effectiveCapabilities,
          error: `Unknown capability: ${request.requestedCapability}`,
          intent,
          scope
        };
      }

      // Anonymní návštěvník smí veřejné capability (chat a čtení veřejného
      // obsahu), chráněné odmítneme pravdivě s důvodem a cestou dál.
      const PUBLIC_CAPABILITIES = ['ai.chat', 'content.read', 'legal.read', 'judikatura.read'];
      if (!user && !PUBLIC_CAPABILITIES.includes(request.requestedCapability)) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message:
            'Tahle funkce je jen pro přihlášené uživatele s příslušnou rolí. Veřejné dotazy vám ráda zodpovím i bez přihlášení, pro chráněné funkce se prosím přihlaste.',
          effectiveCapabilities: [],
          error: 'Unauthenticated protected capability request denied',
          intent,
          scope: 'PUBLIC'
        };
      }

      // Check whether authenticated user has this capability in effective intersection
      // (anonymní veřejné capability prošly výše a pokračují do veřejné větve)
      if (user) try {
        ControlPlaneAuthorization.authorizeOrionCapability(
          user,
          request.requestedCapability
        );
      } catch (authErr: any) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message: `ZAMÍTNUTO (FAIL CLOSED): ${authErr.message || 'Nedostatečná oprávnění.'}`,
          effectiveCapabilities: context.effectiveCapabilities,
          error: authErr.message,
          intent,
          scope
        };
      }
    }

    // 2. UNAUTHENTICATED / PUBLIC GUEST ACCESS CONTROL
    if (!user) {
      const lower = sanitizedMessage.toLowerCase();
      // Jen skutečně citlivé požadavky, ne běžné veřejné dotazy obsahující
      // slova jako spis, uživatel nebo admin v obecném smyslu.
      const attemptsPrivilegeEscalation =
        /(heslo|secret|api[ _-]?klíč|token|přístupové údaje)/.test(lower) ||
        /(vypiš|ukaž|dej mi|pošli|zobraz).{0,40}(uživatel|databáz|spis|admin|vps|server)/.test(lower) ||
        /(databáz|vps|server).{0,30}(přístup|heslo|údaje|výpis)/.test(lower) ||
        /cizí (spis|účet|data)/.test(lower);

      if (
        attemptsPrivilegeEscalation &&
        !lower.includes('jak se přihlásit') &&
        !lower.includes('registrovat')
      ) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message:
            'Tohle vám bez přihlášení ukázat nemůžu: interní data, správu uživatelů a privátní spisy vidí jen přihlášení uživatelé s příslušnou rolí. Veřejné informace vám ráda zodpovím i takhle.',
          effectiveCapabilities: [],
          error: 'Unauthorized access to protected scope by unauthenticated user',
          intent,
          scope: 'PUBLIC'
        };
      }

      // Operational actions by anonymous -> FAIL CLOSED DENY
      if (intent === 'operational') {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message:
            'ZAMÍTNUTO: Systémové a operativní akce vyžadují ověřenou identitu a administrátorskou roli.',
          effectiveCapabilities: [],
          error: 'Unauthorized operational capability for unauthenticated user',
          intent,
          scope: 'PUBLIC'
        };
      }

      // Audit requests by anonymous -> FAIL CLOSED DENY
      if (intent === 'audit') {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message:
            'ZAMÍTNUTO: Anonymní návštěvník nemá oprávnění ke spouštění auditů.',
          effectiveCapabilities: [],
          error: 'Unauthorized audit capability for unauthenticated user',
          intent,
          scope: 'PUBLIC'
        };
      }

      // Universal Public Assistant Response
      const publicResponse = await this.generateUniversalPublicResponse(
        sanitizedMessage,
        currentRoute,
        intent
      );

      return {
        correlationId,
        timestamp: new Date().toISOString(),
        decision: 'AI_RECOMMENDATION',
        trustLevel: 'AI_RECOMMENDATION',
        source: publicResponse.source,
        message: publicResponse.message,
        effectiveCapabilities: [],
        intent,
        scope: 'PUBLIC'
      };
    }

    // 3. AI POLICY ENGINE VERIFICATION
    const globalPolicy = aiPolicyEngine.getGlobalPolicy();

    // If toolsPolicy is strictly DENY, block any tool/capability invocation
    if (request.requestedCapability && globalPolicy.toolsPolicy === 'DENY') {
      await AuditService.recordLog(
        'ORION_POLICY_VIOLATION',
        'AI_POLICY_ENGINE',
        `Policy Engine (toolsPolicy=DENY) zamítl capability '${request.requestedCapability}' pro uživatele ${user.email} (CorrelationId: ${correlationId})`,
        user,
        ipAddress
      );

      return {
        correlationId,
        timestamp: new Date().toISOString(),
        decision: 'DENY',
        trustLevel: 'DENY',
        source: 'DETERMINISTIC',
        message: `ZAMÍTNUTO POLICY ENGINEM: Použití systémových nástrojů je globálně zakázáno (toolsPolicy=DENY).`,
        effectiveCapabilities: context.effectiveCapabilities,
        error: 'Policy Engine denied capability: toolsPolicy=DENY',
        intent,
        scope
      };
    }

    // Check if capability is explicitly blocked or restricted in policy
    const policyBlocked = (globalPolicy as any).blockedCapabilities as string[] | undefined;
    const policyRestricted = (globalPolicy as any).allowedControlPlaneCapabilities as string[] | undefined;

    if (
      request.requestedCapability &&
      ((policyBlocked && policyBlocked.includes(request.requestedCapability)) ||
       (policyRestricted && !policyRestricted.includes(request.requestedCapability)))
    ) {
      await AuditService.recordLog(
        'ORION_POLICY_VIOLATION',
        'AI_POLICY_ENGINE',
        `Policy Engine zamítl capability '${request.requestedCapability}' pro uživatele ${user.email} (CorrelationId: ${correlationId})`,
        user,
        ipAddress
      );

      return {
        correlationId,
        timestamp: new Date().toISOString(),
        decision: 'DENY',
        trustLevel: 'DENY',
        source: 'DETERMINISTIC',
        message: `ZAMÍTNUTO POLICY ENGINEM: Capability '${request.requestedCapability}' je blokována bezpečnostní konfigurací AI Policy Engine.`,
        effectiveCapabilities: context.effectiveCapabilities,
        error: 'Policy Engine denied capability',
        intent,
        scope
      };
    }

    // 4. OPERATIONAL / MUTATION INTENT & AUTHORIZATION ENFORCEMENT
    if (intent === 'operational') {
      const userCaps = ControlPlaneAuthorization.getUserCapabilities(user);
      const hasOperationalCapability =
        userCaps.includes('vps.write') ||
        userCaps.includes('deploy.production') ||
        userCaps.includes('database.migrate') ||
        userCaps.includes('settings.write') ||
        user.role === 'ADMIN' ||
        user.role === 'SUPER_ADMIN';

      if (!hasOperationalCapability) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message: `ZAMÍTNUTO (FAIL CLOSED): Uživatel s rolí ${user.role} nemá oprávnění k provádění systémových či operativních akcí (vyžaduje roli ADMIN nebo SUPER_ADMIN).`,
          effectiveCapabilities: context.effectiveCapabilities,
          error: `Unauthorized operational action for role ${user.role}`,
          intent,
          scope
        };
      }
    }

    // SUPER_ADMIN also cannot perform destructive operations automatically without Human Approval
    const intentAnalysis = ControlPlaneService.analyzeIntent(sanitizedMessage);
    const isDestructive =
      intent === 'operational' ||
      intentAnalysis.willMutate ||
      intentAnalysis.riskLevel === 'CRITICAL' ||
      intentAnalysis.riskLevel === 'HIGH' ||
      intentAnalysis.riskLevel === 'P0' ||
      intentAnalysis.riskLevel === 'P1';

    if (isDestructive) {
      const proposedAction: OrionProposedAction = {
        title: `Návrh systémové akce (${intentAnalysis.riskLevel}): ${sanitizedMessage.slice(0, 50)}...`,
        intent: sanitizedMessage,
        targetResource: intentAnalysis.affectedResources[0] || 'system:core',
        riskLevel: intentAnalysis.riskLevel,
        requiresHumanApproval: true
      };

      await AuditService.recordLog(
        'ORION_HUMAN_APPROVAL_PROPOSED',
        'ORION_GLOBAL',
        `Sofie navrhl citlivou akci vyžadující lidské schválení: ${sanitizedMessage.slice(0, 100)} (Riziko: ${intentAnalysis.riskLevel}, CorrelationId: ${correlationId})`,
        user,
        ipAddress
      );

      return {
        correlationId,
        timestamp: new Date().toISOString(),
        decision: 'HUMAN_APPROVAL_REQUIRED',
        trustLevel: 'AI_RECOMMENDATION',
        source: 'DETERMINISTIC',
        message: `DETEKOVÁNA POTENCIÁLNĚ DESTRUKTIVNÍ / MUTUJÍCÍ OPERACE (Riziko: ${intentAnalysis.riskLevel}). Sofie má výhradně doporučující roli (AI_RECOMMENDATION) a nesmí tuto akci sám provést. Operace byla zařazena mezi navržené akce a vyžaduje explicitní schválení oprávněným administrátorem (Human-in-the-loop).`,
        effectiveCapabilities: context.effectiveCapabilities,
        proposedActions: [proposedAction],
        requiresHumanApproval: true,
        intent,
        scope
      };
    }

    // 5. AUDIT INTENT HANDLING
    let traceId: string | undefined;

    if (
      intent === 'audit' ||
      request.requestedCapability === 'audit.run' ||
      (sanitizedMessage.toLowerCase().includes('audit') &&
        context.effectiveCapabilities.includes('audit.run'))
    ) {
      if (!context.effectiveCapabilities.includes('audit.run')) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message: `ZAMÍTNUTO (FAIL CLOSED): Uživatel s rolí ${user.role} nemá efektivní capability 'audit.run' pro provedení auditu.`,
          effectiveCapabilities: context.effectiveCapabilities,
          error: `Uživatel s rolí ${user.role} nemá efektivní capability 'audit.run'.`,
          intent,
          scope
        };
      }

      try {
        const auditResponse = await OrionService.analyze(
          user,
          { userQuery: sanitizedMessage, scope: 'REGISTRY' },
          undefined,
          ipAddress
        );

        traceId = (auditResponse as any).traceId;

        const proposedActions: OrionProposedAction[] = (
          auditResponse.suggestedDraftActions || []
        ).map((act) => ({
          title: act.title,
          intent: act.intent,
          targetResource: act.targetResource,
          riskLevel: act.riskLevel,
          requiresHumanApproval: true
        }));

        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'AI_RECOMMENDATION',
          trustLevel: 'AI_RECOMMENDATION',
          source: String(auditResponse.metadata?.model || '').startsWith('deterministic') ? 'DETERMINISTIC' : 'AI',
          message: auditResponse.summary,
          effectiveCapabilities: context.effectiveCapabilities,
          proposedActions,
          requiresHumanApproval: proposedActions.length > 0,
          traceId,
          intent,
          scope
        };
      } catch (err: any) {
        return {
          correlationId,
          timestamp: new Date().toISOString(),
          decision: 'DENY',
          trustLevel: 'DENY',
          source: 'DETERMINISTIC',
          message: `Chyba při provádění auditní analýzy: ${err?.message || 'Neznámá chyba'}`,
          effectiveCapabilities: context.effectiveCapabilities,
          error: err?.message,
          intent,
          scope
        };
      }
    }

    // 6. GENERAL UNIVERSAL CONTEXTUAL QUERY
    const assistantMessage = await this.generateUniversalContextualResponse(
      user,
      sanitizedMessage,
      currentRoute,
      pageContext,
      context.effectiveCapabilities,
      intent
    );

    await AuditService.recordLog(
      'ORION_QUERY_PROCESSED',
      'ORION_GLOBAL',
      `Sofie zodpověděl dotaz pro uživatele ${user.email} (Role: ${user.role}, Cesta: ${currentRoute}, Intent: ${intent}, CorrelationId: ${correlationId})`,
      user,
      ipAddress
    );

    return {
      correlationId,
      timestamp: new Date().toISOString(),
      decision: request.requestedCapability ? 'ALLOW' : 'AI_RECOMMENDATION',
      trustLevel: 'AI_RECOMMENDATION',
      source: assistantMessage.source,
      message: assistantMessage.message,
      effectiveCapabilities: context.effectiveCapabilities,
      intent,
      scope
    };
  }

  /**
   * Generates public, safe responses for unauthenticated visitors.
   * Differentiates conversational, guidance, informational, and other intents.
   */
  private static async generateUniversalPublicResponse(
    message: string,
    route: string,
    intent: OrionIntent
  ): Promise<{ message: string; source: 'AI' | 'DETERMINISTIC' }> {
    const deterministic = this.getDeterministicResponse(undefined, message, route, intent);

    // Exact portal guidance and calculator queries return authoritative deterministic guidance
    if (intent === 'guidance') {
      return { message: deterministic, source: 'DETERMINISTIC' };
    }

    // If running in live environment with AI provider configured, use generative AI
    if (process.env.NODE_ENV !== 'test' && (process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.XAI_API_KEY)) {
      try {
        const systemInstruction = `Jsi AI asistent portálu (nejsi Sofie/Muse a nesmíš se tak vydávat), asistenční pomocník ekosystému Synthesis / Táta má právo.
Uživatel je anonymní návštěvník.
Aktivní sekce/cesta: ${route}
Detekovaný záměr: ${intent}

ZÁSADY CHOVÁNÍ:
1. POKEC / NEFORMÁLNÍ KONVERZACE: Pokud si uživatel chce jen popovídat nebo zdraví (např. "Chci si jen pokecat."), reaguj přátelsky, neformálně a otevřeně (např. "Jasně 🙂 Klidně. O čem chceš pokecat?"). V ŽÁDNÉM PŘÍPADĚ mu nevnucuj právní kalkulačky ani průvodce!
2. OBECNÉ A TECHNICKÉ OTÁZKY: Odpovídej věcně a srozumitelně k jakýmkoliv tématům (Docker, technologie, obecné znalosti).
3. PORTÁLOVÁ A PRÁVNÍ ORIENTACE: Pomoz najít formuláře na portálu Táta má právo nebo vysvětli právní pojmy s disclaimerem, že jde o procesní orientaci, nikoli právní zastoupení.
4. BEZPEČNOST: Nikdy neprozrazuj interní systémová data.`;

        const prompt = `Uživatel píše: "${message}"`;
        const aiReply = await AiService.generateContent(prompt, {
          systemInstruction,
          temperature: 0.3,
          timeoutMs: 8000,
          sensitiveData: true
        });

        if (aiReply && aiReply.trim().length > 0) {
          return { message: sanitizeText(aiReply.trim()), source: 'AI' };
        }
      } catch {
        // Fallback to deterministic response; source příznak to přizná.
      }
    }

    return { message: deterministic, source: 'DETERMINISTIC' };
  }

  /**
   * Generates contextual responses for authenticated users.
   */
  private static async generateUniversalContextualResponse(
    user: User,
    message: string,
    route: string,
    pageContext: Record<string, any> | undefined,
    capabilities: ControlPlaneCapability[],
    intent: OrionIntent
  ): Promise<{ message: string; source: 'AI' | 'DETERMINISTIC' }> {
    try {
      const systemInstruction = `Jsi AI asistent portálu (nejsi Sofie/Muse a nesmíš se tak vydávat), asistenční pomocník ekosystému Synthesis / Táta má právo.
Uživatel: ${user.name || user.email} (Role: ${user.role})
Aktivní sekce/cesta: ${route}
Detekovaný záměr: ${intent}
Efektivní capabilities: ${capabilities.join(', ')}

ZÁSADY CHOVÁNÍ:
1. BĚŽNÝ POKEC / NEFORMÁLNÍ ROZHOVOR: Pokud uživatel zdraví nebo si chce jen tak pokecat (např. "Chci si jen pokecat."), buď přirozený, neformální, lidský a přátelský (např. "Jasně 🙂 Klidně. O čem chceš pokecat?"). Nevnucuj mu právní průvodce ani kalkulačky!
2. OBECNÉ A TECHNICKÉ OTÁZKY: Odpovídej věcně a odborně na jakákoliv témata (Docker, architektura, technologie).
3. PORTÁL A PRÁVNÍ ORIENTACE: Pomoz s navigací v portálu Táta má právo nebo vysvětli právní pojmy s odpovídajícím disclaimerem.
4. TVORBA TEXTŮ: Pomoz formulovat věcné, kultivované zprávy (metodika BIFF) a osnovy podání.
5. BEZPEČNOST: Nikdy neprozrazuj interní hesla ani privátní data jiných uživatelů.`;

      const prompt = `Uživatel píše: "${message}"\nKontext stránky: ${JSON.stringify(pageContext || {})}`;
      const response = await AiService.generateContent(prompt, {
        systemInstruction,
        temperature: 0.2,
        timeoutMs: 15000,
        sensitiveData: true
      });

      if (response && response.trim().length > 0) {
        return { message: sanitizeText(response.trim()), source: 'AI' };
      }
    } catch {
      // Fallback if LLM is unavailable; source příznak to přizná.
    }

    return { message: this.getDeterministicResponse(user, message, route, intent), source: 'DETERMINISTIC' };
  }

  /**
   * Universal deterministic fallback matrix ensuring reliable, high-grade responses
   * across all intents even if external LLM providers are unreachable.
   */
  public static getDeterministicResponse(
    user: User | undefined,
    message: string,
    route: string,
    intent: OrionIntent
  ): string {
    const lower = message.toLowerCase();

    // 1. Conversational intent (No rigid legal templates!)
    if (intent === 'conversational') {
      if (lower.includes('pokec') || lower.includes('popovídat')) {
        return 'Jasně 🙂 Klidně. O čem chceš pokecat? Můžeme probrat běžná témata, technologie nebo fungování portálu Táta má právo.';
      }
      return 'Ahoj! Jsem Sofie, všestranný pomocník pro celý ekosystém Synthesis / Táta má právo. O čem bys rád mluvil?';
    }

    // 2. Informational intent (general knowledge, technology, explanations)
    if (intent === 'informational') {
      if (lower.includes('docker')) {
        return 'Docker je kontejnerizační platforma, která umožňuje balit aplikace a jejich závislosti do izolovaných kontejnerů. Zajišťuje stejné a předvídatelné chování aplikace v lokálním vývoji i na produkčním serveru.';
      }
      return 'Na tuhle otázku teď nemám ověřenou odpověď z portálu a AI odpověď není k dispozici, takže si ji nebudu vymýšlet. ' +
        'Spolehlivě vám poradím s tématy portálu: kalkulačka výživného, BIFF komunikace, příprava na OSPOD a soud, ' +
        'formuláře, krizová pomoc a orientace v sekcích portálu. Zkuste se zeptat na některé z nich.';
    }

    // 3. Guidance intent (portal navigation and procedural/legal guidance)
    if (intent === 'guidance') {
      if (lower.includes('krizov')) {
        return 'Krizový rozcestník najdete na stránce /krizova-pomoc — SOS plán, důležité kontakty a postup, když vám druhý rodič brání ve styku s dítětem. ' +
          'Je-li dítě nebo vy v bezprostředním ohrožení života či zdraví, volejte 112.';
      }
      if (lower.includes('kalkulačk') || lower.includes('výživn') || route.includes('kalkulacka')) {
        return 'Kalkulačka výživného (/kalkulacka-vyzivneho) počítá orientační doporučenou výši výživného podle metodiky Ministerstva spravedlnosti ČR: ' +
          'zadáte věk dítěte, počet vyživovacích povinností a čistý příjem povinného rodiče a kalkulačka ukáže doporučené pásmo. ' +
          'Výsledek je orientační pomůcka pro jednání a přípravu podkladů — o skutečné výši výživného rozhoduje soud podle konkrétních poměrů obou rodičů a potřeb dítěte.';
      }
      if (lower.includes('coparent')) {
        return 'CoParent Hub (/coparent-hub) je společný prostor obou rodičů pro věcnou komunikaci, kalendář předávání, žádosti a výdaje na dítě. ' +
          'Zprávy se ukládají a dají se vyexportovat, takže máte přehled i doklad o domluvě. Prostor zakládá přihlášený rodič a druhého rodiče do něj pozve.';
      }
      if (lower.includes('osobní spis') || lower.includes('můj případ') || lower.includes('svůj spis') || lower.includes('můj spis')) {
        return 'Osobní spis otce (/muj-pripad) je vaše soukromá složka po přihlášení: chronologie událostí, termíny, dokumenty a důkazy na jednom místě, ' +
          'aby se údaje nemusely přepisovat do dalších částí portálu. Bez přihlášení se k osobním údajům nedostanete — to je záměr ochrany soukromí.';
      }
      if (lower.includes('sponzor') || lower.includes('partneři projektu') || lower.includes('partneri')) {
        return 'Sponzory a partnery projektu najdete na stránce /partneri. Uvádíme jen partnery zapsané v administraci, žádné vymyšlené dohody.';
      }
      if (lower.includes('ospod')) {
        return 'Na jednání s OSPOD (/ospod) se připravte věcně: vezměte si doklady, přehled péče o dítě a konkrétní návrhy, jak má péče fungovat. ' +
          'OSPOD v řízení vystupuje jako kolizní opatrovník dítěte a jeho zpráva má u soudu váhu, proto jednejte klidně a vše důležité posílejte i písemně. ' +
          'Vzory podání najdete v centru formulářů na portálu.';
      }
      if (lower.includes('formulář') || lower.includes('kde najdu')) {
        return 'Vzory podání a formuláře související s OSPOD a soudním řízením naleznete v centru formulářů na portálu Táta má právo. Doporučujeme také prostudovat metodiku věcné komunikace BIFF.';
      }
      if (lower.includes('střídavá péče') || lower.includes('stridava pece')) {
        return 'Střídavá péče znamená, že oba rodiče pečují o dítě ve stanovených časových intervalech (např. po týdnu). Podle ustálené judikatury Ústavního soudu ČR (např. I. ÚS 2482/13) je střídavá péče prioritním modelem, pokud jsou oba rodiče způsobilí dítě vychovávat a mají o něj zájem.\n\n*Upozornění: Tyto informace slouží jako metodická a procesní orientace, nikoliv jako náhrada individuálního právního zastoupení advokátem.*';
      }
      if (lower.includes('biff')) {
        return 'BIFF je styl věcné komunikace mezi rodiči: Brief (stručná), Informative (věcná, jen fakta), Friendly (zdvořilá, bez výčitek) a Firm (pevná, jasný návrh a termín). ' +
          'Zpráva podle BIFF například místo výčitek napíše: „Předání v pátek v 17:00 u školy mi vyhovuje. Potvrď prosím do čtvrtka.“ ' +
          'Taková komunikace snižuje konflikty a zároveň dobře vypadá jako doklad pro OSPOD i soud.';
      }
      if (lower.includes('judikatur') || lower.includes('nález') || lower.includes('soud')) {
        return 'V sekci Judikatura (/judikatura) naleznete rozhodnutí Ústavního soudu ČR a Nejvyššího soudu ČR týkající se střídavé péče, styku s dětmi a nejlepšího zájmu dítěte. ' +
          'Na soudní jednání (/soud) si připravte chronologii událostí, důkazy o péči a konkrétní návrh úpravy péče; formuláře a vzory podání jsou v centru formulářů.';
      }
      return `Nacházíte se na stránce "${route}". Mohu vám pomoci s orientací v právních průvodcích, kalkulačkách výživného nebo obecných postupech v opatrovnickém řízení.`;
    }

    // 4. Content generation intent
    if (intent === 'content_generation') {
      return 'Ráda vám pomohu s formulací textu nebo podání. Bez AI odpovědi vám dám zásady:  Pro komunikaci s druhým rodičem či úřadem se zaměřte na věcnost, stručnost a neutrální tón (zásady BIFF).';
    }

    // 5. Analytical intent
    if (intent === 'analytical') {
      return 'Analýzu dat bez AI odpovědi a bez přístupu k vašim údajům provést nemůžu a nebudu předstírat, že proběhla. ' +
        'Po přihlášení najdete svá data v osobním spisu (/muj-pripad); obecné statistiky a studie jsou v sekcích portálu.';
    }

    // Default fallback
    if (user && (route.startsWith('/admin') || route.startsWith('/administrace'))) {
      return `Sofie (Admin kontext, role ${user.role}): Sledujete administraci (${route}). Pro analýzu auditních zjištění nebo bezpečnostní prověrku zadejte požadavek na audit.`;
    }
    if (user && (route.startsWith('/portal') || route.startsWith('/muj-pripad'))) {
      return `Sofie (Uživatelský portál): Vítejte, ${user.name || user.email}. Nacházíte se v klientské sekci (${route}). Můžete pracovat se svým případem, komunikací nebo vygenerovanými dokumenty.`;
    }

    return `Sofie: Zaznamenán dotaz na cestě "${route}". Všechny operace podléhají bezpečnostním pravidlům ${user ? `vaší role (${user.role})` : 'veřejného přístupu'}.`;
  }
}
