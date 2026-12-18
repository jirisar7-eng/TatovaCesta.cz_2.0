// Fasáda po modularizaci (vlna P): implementace v infrastructure/, veřejné API beze změny.
import { InfrastructureAuditServicePart3 } from './infrastructure/infrastructurePart3';
export type { InfrastructureAuditResult } from './infrastructure/infrastructureCore';

export class InfrastructureAuditService extends InfrastructureAuditServicePart3 {}
