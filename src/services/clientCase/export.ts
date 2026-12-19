import { prisma, isPrismaAvailable, markPrismaUnavailable, isFallbackAllowed } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { AuditService } from '../auditService';
import { CarePlanService } from '../care/carePlanService';
import { CareOccurrenceEngine } from '../care/careOccurrenceEngine';
import { DeterministicJudgmentParser } from '../deterministicJudgmentParser';
import { redactJudgmentDownload } from '../scanGate';
import {
  User, ClientCase, CaseParticipant, CaseChild, CaseEvent, CaseDeadline,
  CaseTask, CaseNote, CaseDocument, CaseEvidence, CaseCommunication,
  CareArrangement, CaseTimelineItem,
} from '../../types';

export const getPrismaClient = () => prisma;

import { CaseCore } from './core';

export class ExportCase extends CaseCore {
  // ----------------------------------------------------
  public static async generateCaseExport(caseId: string, requestingUser: User): Promise<any> {
    const prisma = getPrismaClient();

    const fullCase = await this.getCaseById(caseId, requestingUser);
    if (!fullCase) throw new Error('Případ nenalezen.');

    await AuditService.recordLog(
      'CASE_EXPORTED',
      'ClientCase',
      `Export spisu ID: ${caseId} (${fullCase.title})`,
      requestingUser
    );

    return {
      metadata: {
        exportDate: new Date().toISOString(),
        exportedBy: requestingUser.name,
        system: 'Synthesis OS / Táta má právo (tatovacesta.cz)',
        version: '1.0',
        confidentialityNotice: 'DŮVĚRNÉ - Osobní spis klienta',
      },
      case: fullCase,
    };
  }

  // ----------------------------------------------------
  // CENTRAL JUDGMENT API
  // ----------------------------------------------------
  public static async getJudgmentsByCaseId(caseId: string, requestingUser: User) {
    await this.authorizeCaseAccess(caseId, requestingUser);
    const prisma = getPrismaClient();

    if (!prisma) {
      return [];
    }

    const judgments = await prisma.judgment.findMany({
      where: { caseId },
      include: {
        document: true,
        sentences: { orderBy: { sentenceIndex: 'asc' } },
        facts: { orderBy: { createdAt: 'asc' } },
        financialObligations: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Audit 01, 6. kolo: fileUrl/s3 cesta jen kdyz CLEAN nese rozsudek
    // i dokument; jinak scanGate download cestu odstrani.
    return judgments.map((j: any) => redactJudgmentDownload(j));
  }

  public static async updateLegalFact(
    caseId: string,
    factId: string,
    requestingUser: User,
    newValue: string,
    reason: string
  ) {
    await this.authorizeCaseAccess(caseId, requestingUser);
    const prisma = getPrismaClient();

    if (!prisma) throw new Error('Databáze není dostupná.');

    const fact = await prisma.judgmentLegalFact.findUnique({
      where: { id: factId }
    });

    if (!fact || fact.caseId !== caseId) {
      throw new Error('Právní skutočnost nebyla nalezena.');
    }

    const updatedFact = await prisma.judgmentLegalFact.update({
      where: { id: factId },
      data: {
        factValue: newValue,
        isOverriddenByUser: true,
        userOverrideReason: reason || 'Uživatelská úprava faktického stavu po rozsudku',
        userOverrideDate: new Date(),
        verificationStatus: 'USER_EDITED',
        updatedAt: new Date()
      }
    });

    await AuditService.recordLog(
      'LEGAL_FACT_OVERRIDDEN',
      'ClientCase',
      `Uživatel upravil právní fakt [${fact.factKey}] z '${fact.factValue}' na '${newValue}'. Důvod: ${reason}`,
      requestingUser
    );

    return updatedFact;
}
}
