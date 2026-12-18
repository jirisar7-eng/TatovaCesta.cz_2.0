// Fasáda po modularizaci (vlna P): implementace v verifiedInfo/, veřejné API beze změny.
import { SubjectVerifiedInfoServicePart3 } from './verifiedInfo/verifiedInfoPart3';
import { prisma, isPrismaAvailable } from '../db/prisma';
import { dbStore } from './dbStore';
import { AuditService } from './auditService';
import { VerifiedInfoValidator } from './verifiedInfoValidator';
import {
import { User } from '../types';

export class SubjectVerifiedInfoService extends SubjectVerifiedInfoServicePart3 {}
