import { User } from '../../types';
import { ControlPlaneCapability } from '../../types/controlPlane';
import { OrionPermissionResolver } from './orionPermissionResolver';
import { aiPolicyEngine } from '../ai/aiPolicyEngine';
import { AuditService } from '../auditService';
import { OrionTraceStore } from '../audit/orionTraceStore';
import { ORION_CATALOG_PART1 } from './catalog/catalogPart1';
import { ORION_CATALOG_PART2 } from './catalog/catalogPart2';
import { ORION_CATALOG_PART3 } from './catalog/catalogPart3';
import { OrionCapabilityDefinition, OrionActionExecutionRequest, OrionActionExecutionResult } from './catalog/orionTypes';
export type { OrionRiskLevel, OrionCapabilityDefinition, OrionActionExecutionRequest, OrionActionExecutionResult } from './catalog/orionTypes';

export const ORION_ACTION_CATALOG = {
  ...ORION_CATALOG_PART1,
  ...ORION_CATALOG_PART2,
  ...ORION_CATALOG_PART3,
} as Record<ControlPlaneCapability, OrionCapabilityDefinition>;

export class OrionActionCatalog {
  /**
   * Retrieves a capability definition by ID.
   */
  public static getCapabilityDefinition(
    capabilityId: ControlPlaneCapability | string
  ): OrionCapabilityDefinition | undefined {
    if (!capabilityId) return undefined;
    return ORION_ACTION_CATALOG[capabilityId as ControlPlaneCapability];
  }

  /**
   * Returns all capability definitions from the catalog.
   */
  public static getAllDefinitions(): OrionCapabilityDefinition[] {
    return Object.values(ORION_ACTION_CATALOG);
  }

  /**
   * Filters and returns capabilities available to a user based on Effective Permissions & Policy Engine.
   */
  public static getCapabilitiesForUser(
    user: User | undefined
  ): OrionCapabilityDefinition[] {
    const resolved = OrionPermissionResolver.resolveEffectivePermissions(user);
    if (resolved.isAnonymous || !resolved.orionEffectiveCapabilities) {
      return [];
    }

    return resolved.orionEffectiveCapabilities
      .map(cap => ORION_ACTION_CATALOG[cap])
      .filter((def): def is OrionCapabilityDefinition => def !== undefined);
  }

  /**
   * Authorization Bridge & Action Execution Engine.
   * Performs server-side re-authorization, Policy Engine verification,
   * risk evaluation, Human-in-the-Loop check, Audit logging, and Trace recording.
   * 
   * ZERO-TRUST GUARANTEE:
   * Re-evaluates effective permissions from authentic server user object.
   * NO bypasses for SUPER_ADMIN or client payloads.
   */
  public static async authorizeAndBridgeAction(
    request: OrionActionExecutionRequest
  ): Promise<OrionActionExecutionResult> {
    const correlationId = request.correlationId || `orion-act-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const ipAddress = request.ipAddress || '127.0.0.1';
    const { user, capabilityId, targetResource } = request;

    let auditRecorded = false;
    let traceId: string | undefined;

    // 1. RE-AUTHORIZATION STEP (Zero-Trust)
    const resolvedPermissions = OrionPermissionResolver.resolveEffectivePermissions(user);

    if (resolvedPermissions.isAnonymous || !user) {
      await AuditService.recordLog(
        'ORION_ACTION_UNAUTHORIZED',
        'ORION_CATALOG',
        `Zamítnut pokus o akci '${capabilityId}' neautentizovaným uživatelem (CorrelationId: ${correlationId})`,
        undefined,
        ipAddress
      );
      return {
        decision: 'DENY',
        capabilityId,
        reason: `FAIL CLOSED: Neautentizovaný uživatel nemůže provádět akce s capability '${capabilityId}'.`,
        riskLevel: 'P0',
        requiresHumanApproval: false,
        auditRecorded: true,
      };
    }

    const definition = this.getCapabilityDefinition(capabilityId);
    if (!definition) {
      await AuditService.recordLog(
        'ORION_ACTION_UNAUTHORIZED',
        'ORION_CATALOG',
        `Zamítnuta neznámá capability '${capabilityId}' pro uživatele ${user.email}`,
        user,
        ipAddress
      );
      return {
        decision: 'DENY',
        capabilityId,
        reason: `FAIL CLOSED: Capability '${capabilityId}' není registrována v Orion Action Catalogu.`,
        riskLevel: 'P0',
        requiresHumanApproval: false,
        auditRecorded: true,
      };
    }

    // 2. CHECK EFFECTIVE PERMISSION ENTITLEMENT
    const isEntitled = resolvedPermissions.orionEffectiveCapabilities.includes(capabilityId);
    if (!isEntitled) {
      await AuditService.recordLog(
        'ORION_ACTION_UNAUTHORIZED',
        'ORION_CATALOG',
        `Uživatel ${user.email} (${user.role}) nemá efektivní oprávnění pro capability '${capabilityId}'`,
        user,
        ipAddress
      );
      return {
        decision: 'DENY',
        capabilityId,
        definition,
        reason: `FAIL CLOSED: Uživatel '${user.email}' nemá efektivní capability '${capabilityId}'.`,
        riskLevel: definition.riskLevel,
        requiresHumanApproval: definition.requiresHumanApproval,
        auditRecorded: true,
      };
    }

    // 3. POLICY ENGINE EVALUATION
    const policyAllowed = aiPolicyEngine.evaluatePolicy(user, capabilityId);
    if (!policyAllowed) {
      await AuditService.recordLog(
        'ORION_POLICY_VIOLATION',
        'AI_POLICY_ENGINE',
        `Policy Engine zamítl akční požadavek '${capabilityId}' pro uživatele ${user.email}`,
        user,
        ipAddress
      );
      return {
        decision: 'DENY',
        capabilityId,
        definition,
        reason: `BLOCKED BY POLICY ENGINE: Capability '${capabilityId}' je zakázána bezpečnostní konfigurací AI Policy Engine.`,
        riskLevel: definition.riskLevel,
        requiresHumanApproval: definition.requiresHumanApproval,
        auditRecorded: true,
      };
    }

    // 4. TRACE INITIALIZATION
    if (definition.traceRequired) {
      try {
        const trace = OrionTraceStore.startTrace(user, capabilityId);
        traceId = trace.id;
      } catch {
        // Trace error fallback
      }
    }

    // 5. HUMAN-IN-THE-LOOP & RISK EVALUATION
    // Even SUPER_ADMIN is subject to HITL for mutating / high / critical / P0 / P1 risk actions!
    const isHighRiskOrMutating =
      definition.requiresHumanApproval ||
      definition.canMutate ||
      definition.riskLevel === 'HIGH' ||
      definition.riskLevel === 'CRITICAL' ||
      definition.riskLevel === 'P0' ||
      definition.riskLevel === 'P1';

    if (isHighRiskOrMutating) {
      await AuditService.recordLog(
        'ORION_HUMAN_APPROVAL_PROPOSED',
        'ORION_CATALOG',
        `Akce '${capabilityId}' (Riziko: ${definition.riskLevel}) vyžaduje lidské schválení (User: ${user.email}, Role: ${user.role})`,
        user,
        ipAddress
      );
      auditRecorded = true;

      return {
        decision: 'HUMAN_APPROVAL_REQUIRED',
        capabilityId,
        definition,
        reason: `HUMAN APPROVAL REQUIRED: Akce '${capabilityId}' má úroveň rizika '${definition.riskLevel}' a vyžaduje lidské schválení.`,
        riskLevel: definition.riskLevel,
        requiresHumanApproval: true,
        auditRecorded,
        traceId,
      };
    }

    // 6. READ-ONLY / SAFE ACTION EXECUTION
    await AuditService.recordLog(
      'ORION_ACTION_EXECUTED',
      'ORION_CATALOG',
      `Akce '${capabilityId}' autorizována a schválena pro uživatele ${user.email}`,
      user,
      ipAddress
    );
    auditRecorded = true;

    if (traceId) {
      try {
        OrionTraceStore.completeTrace(`Action ${capabilityId} authorized`, undefined, 'COMPLETED');
      } catch {
        // Trace completion fallback
      }
    }

    return {
      decision: 'ALLOW',
      capabilityId,
      definition,
      reason: `Akce '${capabilityId}' byla úspěšně autorizována.`,
      riskLevel: definition.riskLevel,
      requiresHumanApproval: false,
      auditRecorded,
      traceId,
    };
  }
}
