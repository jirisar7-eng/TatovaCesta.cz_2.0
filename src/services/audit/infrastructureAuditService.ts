// Fasáda po modularizaci (vlna P): implementace v infrastructure/, veřejné API beze změny.
import { InfrastructureAuditServicePart3 } from './infrastructure/infrastructurePart3';
export { InfrastructureAuditResult } from './infrastructure/infrastructureCore';
import http from 'http';
import https from 'https';
import os from 'os';
import { URL } from 'url';
import { HeadBucketCommand, S3Client } from '@aws-sdk/client-s3';
import { isPrismaAvailable, prisma } from '../../db/prisma';
import { MinioStorageService } from '../minioStorageService';
import { checkMailcowHealth } from '../mailcowService';
import { sanitizeText, sanitizeInputData } from '../qa/ai/sanitizer';
import {
import { AuditRegistryEngine } from './auditRegistryEngine';

export class InfrastructureAuditService extends InfrastructureAuditServicePart3 {}
