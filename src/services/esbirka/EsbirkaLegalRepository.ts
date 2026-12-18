// Fasáda po modularizaci (vlna P): implementace v repository/, veřejné API beze změny.
import { EsbirkaLegalRepositoryPart3 } from './repository/repositoryPart3';
export type { LegalActVersionRecord, PersistSyncAuditParams, LegalActRecord } from './repository/repositoryCore';
import crypto from 'crypto';
import { prisma, isPrismaAvailable } from '../../db/prisma';
import { NormalizedLegalAct, NormalizedLegalSection, NormalizedLegalVersion, VersionValidityInfo, VersionValidityStatus } from './validationTypes';
import { SyncAuditStatusType, ActChangeType } from './syncTypes';
import { ExistingActSnapshot } from './EsbirkaChangeDetector';
import { EsbirkaNormalizer } from './EsbirkaNormalizer';
import { EsbirkaApiError } from './errors';

export class EsbirkaLegalRepository extends EsbirkaLegalRepositoryPart3 {}
