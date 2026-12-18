import { prisma, isPrismaAvailable } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { AuditService } from '../auditService';
import { VerifiedInfoValidator } from '../verifiedInfoValidator';
import {
  CreateSourceProposalInput,
  ReviewSourceProposalInput,
  SubjectInformationSourceDto,
  SubjectVerificationStatus,
  SubjectVerifiedProfileDto,
  UpdateVerifiedProfileInput,
  WeeklyOpeningHours,
} from '../../types/verifiedSubjectInfo';
import { User } from '../../types';

import { SubjectVerifiedInfoServiceCore } from './verifiedInfoCore';

export class SubjectVerifiedInfoServicePart1 extends SubjectVerifiedInfoServiceCore {
  /**
   * Submit a new information source proposal.
   * STRICT SECURITY: Forced PENDING_REVIEW status, SSRF verification, sanitization, audit log.
   */
  public static async submitSourceProposal(
    input: CreateSourceProposalInput,
    submitter?: User | null
  ): Promise<SubjectInformationSourceDto> {
    if (!input.subjektId) {
      throw new Error('ID subjektu je povinné');
    }

    // SSRF URL validation
    const urlValidation = VerifiedInfoValidator.validateSourceUrl(input.sourceUrl);
    if (!urlValidation.valid || !urlValidation.normalizedUrl) {
      throw new Error(urlValidation.error || 'Neplatná URL adresa zdroje');
    }

    // Field key validation
    const keyValidation = VerifiedInfoValidator.validateFieldKey(input.fieldKey);
    if (!keyValidation.valid) {
      throw new Error(keyValidation.error || 'Neplatný klíč pole');
    }

    // If openingHours, validate weekly structure
    let extractedValue = input.extractedValue;
    if (input.fieldKey === 'openingHours') {
      try {
        const parsed = typeof extractedValue === 'string' ? JSON.parse(extractedValue) : extractedValue;
        const hoursRes = VerifiedInfoValidator.validateWeeklyOpeningHours(parsed);
        if (!hoursRes.valid || !hoursRes.normalized) {
          throw new Error(hoursRes.error || 'Nevalidní formát úředních hodin');
        }
        extractedValue = JSON.stringify(hoursRes.normalized);
      } catch (e: any) {
        throw new Error(e.message || 'Chyba validace formátu úředních hodin');
      }
    } else {
      extractedValue = VerifiedInfoValidator.sanitizeText(extractedValue, 5000);
    }

    const sanitizedSnippet = VerifiedInfoValidator.sanitizeText(input.evidenceSnippet, 2000);
    const sourceLevel = input.sourceLevel || 'P4_USER_COMMUNITY_PROPOSAL';
    const extractionMethod = input.extractionMethod || (submitter ? 'COMMUNITY_PROPOSAL' : 'MANUAL');

    // Verify Subject exists
    let existingSubjekt: any = null;
    if (isPrismaAvailable()) {
      try {
        existingSubjekt = await prisma.subjekt.findUnique({
          where: { id: input.subjektId },
          select: { id: true, name: true },
        });
      } catch (err) {
        console.warn('[VerifiedInfoService] Fallback check subjekt in dbStore:', err);
      }
    }

    if (!existingSubjekt) {
      existingSubjekt = dbStore.subjekty.find((s) => s.id === input.subjektId);
    }

    if (!existingSubjekt) {
      throw new Error(`Subjekt s ID ${input.subjektId} nebyl nalezen`);
    }

    // Database or Memory persistence
    let createdSourceDto: SubjectInformationSourceDto;

    if (isPrismaAvailable()) {
      try {
        const created = await prisma.subjectInformationSource.create({
          data: {
            subjektId: input.subjektId,
            sourceLevel,
            sourceUrl: urlValidation.normalizedUrl,
            fieldKey: input.fieldKey.trim(),
            extractedValue,
            evidenceSnippet: sanitizedSnippet || null,
            extractionMethod,
            confidence: input.confidence != null ? Number(input.confidence) : null,
            status: 'PENDING_REVIEW', // STRICT ENFORCEMENT
            createdById: submitter?.id || null,
          },
        });

        createdSourceDto = this.mapPrismaSourceToDto(created);
      } catch (err) {
        console.warn('[VerifiedInfoService] Prisma submitSourceProposal fallback:', err);
        createdSourceDto = this.submitSourceProposalMemory(
          input.subjektId,
          urlValidation.normalizedUrl,
          input.fieldKey.trim(),
          extractedValue,
          sanitizedSnippet,
          sourceLevel,
          extractionMethod,
          input.confidence,
          submitter
        );
      }
    } else {
      createdSourceDto = this.submitSourceProposalMemory(
        input.subjektId,
        urlValidation.normalizedUrl,
        input.fieldKey.trim(),
        extractedValue,
        sanitizedSnippet,
        sourceLevel,
        extractionMethod,
        input.confidence,
        submitter
      );
    }

    // Record audit log
    await AuditService.recordLog(
      'PROPOSE_SUBJECT_SOURCE',
      'SUBJEKT_VERIFIED_INFO',
      JSON.stringify({
        sourceId: createdSourceDto.id,
        subjektId: input.subjektId,
        subjektName: existingSubjekt.name,
        fieldKey: input.fieldKey,
        sourceUrl: urlValidation.normalizedUrl,
        sourceLevel,
      }),
      submitter
    );

    return createdSourceDto;
  }

  protected static submitSourceProposalMemory(
    subjektId: string,
    sourceUrl: string,
    fieldKey: string,
    extractedValue: string,
    evidenceSnippet: string,
    sourceLevel: any,
    extractionMethod: string,
    confidence?: number,
    submitter?: User | null
  ): SubjectInformationSourceDto {
    const newSource: SubjectInformationSourceDto = {
      id: 'src-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      subjektId,
      sourceLevel,
      sourceUrl,
      fieldKey,
      extractedValue,
      evidenceSnippet: evidenceSnippet || null,
      extractionMethod,
      confidence: confidence != null ? confidence : null,
      status: 'PENDING_REVIEW',
      createdById: submitter?.id || null,
      fetchedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbStore.subjectInformationSources.unshift(newSource);
    return newSource;
  }

}
