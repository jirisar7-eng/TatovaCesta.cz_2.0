import { User } from '../../../types';
import { ControlPlaneCapability } from '../../../types/controlPlane';
import { OrionPermissionResolver } from '../orionPermissionResolver';
import { aiPolicyEngine } from '../../ai/aiPolicyEngine';
import { AuditService } from '../../auditService';
import { OrionTraceStore } from '../../audit/orionTraceStore';

export type OrionRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' | 'P0' | 'P1' | 'P2' | 'P3';

export interface OrionCapabilityDefinition {
  capabilityId: ControlPlaneCapability;
  name: string;
  description: string;
  requiredPermission: string;
  riskLevel: OrionRiskLevel;
  requiresHumanApproval: boolean;
  isReadOnly: boolean;
  canMutate: boolean;
  policyEngineCheck: boolean;
  auditRequired: boolean;
  traceRequired: boolean;
}

export interface OrionActionExecutionRequest {
  user: User | undefined;
  capabilityId: ControlPlaneCapability;
  targetResource?: string;
  parameters?: Record<string, any>;
  correlationId?: string;
  ipAddress?: string;
}

export interface OrionActionExecutionResult {
  decision: 'ALLOW' | 'DENY' | 'HUMAN_APPROVAL_REQUIRED';
  capabilityId: ControlPlaneCapability;
  definition?: OrionCapabilityDefinition;
  reason: string;
  riskLevel: OrionRiskLevel;
  requiresHumanApproval: boolean;
  auditRecorded: boolean;
  traceId?: string;
  executionResult?: any;
}
