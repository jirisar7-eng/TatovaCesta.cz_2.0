import { moneyDecimal } from '../money';
import { prisma, isPrismaAvailable, markPrismaUnavailable, isFallbackAllowed } from '../../db/prisma';
import { dbStore } from '../dbStore';
import { AuditService } from '../auditService';
import { CarePlanService } from '../care/carePlanService';
import { CareOccurrenceEngine } from '../care/careOccurrenceEngine';
import { DeterministicJudgmentParser } from '../deterministicJudgmentParser';
import { custodyLabel, scheduleLabel } from '../coparent/agreementText';
import { cleanChildName, displayChildName } from '../coparent/childName';
import { applyJudgmentSetupToSpace } from '../coparent/judgmentSetup';
import { sortSpacesForUser } from '../coparent/dbHelpers';
import { verifiedJudgmentScanStatus } from '../scanGate';
import {
  User, ClientCase, CaseParticipant, CaseChild, CaseEvent, CaseDeadline,
  CaseTask, CaseNote, CaseDocument, CaseEvidence, CaseCommunication,
  CareArrangement, CaseTimelineItem,
} from '../../types';

export const getPrismaClient = () => prisma;

import { CaseCore } from './core';

export class JudgmentCase extends CaseCore {
  // ----------------------------------------------------
  public static validateExtractedJudgmentData(extractedData: any): void {
    if (!extractedData || typeof extractedData !== 'object') {
      throw new Error("Neplatná data rozsudku: Chybí objekt s daty.");
    }

    // 1. Validate child name if present
    if (extractedData.childName) {
      const name = typeof extractedData.childName === 'string' ? extractedData.childName.trim() : (extractedData.childName?.value || '').trim();
      if (name && name.length < 2) {
        throw new Error("Jméno dítěte musí mít alespoň 2 znaky.");
      }
    }

    // 2. Validate child birth date if present
    if (extractedData.childBirthDate) {
      const bdStr = typeof extractedData.childBirthDate === 'string' ? extractedData.childBirthDate : extractedData.childBirthDate?.value;
      if (bdStr) {
        const bd = new Date(bdStr);
        if (isNaN(bd.getTime())) {
          throw new Error("Datum narození dítěte není v platném formátu.");
        }
        if (bd > new Date()) {
          throw new Error("Datum narození dítěte nemůže být v budoucnosti.");
        }
        if (bd.getFullYear() < 1900) {
          throw new Error("Datum narození dítěte je neplatné.");
        }
      }
    }

    // 3. Validate times if present
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (extractedData.handoverTime && typeof extractedData.handoverTime === 'string' && !timeRegex.test(extractedData.handoverTime)) {
      throw new Error("Čas předání není v platném formátu HH:MM.");
    }
    if (extractedData.handoverStartTime && typeof extractedData.handoverStartTime === 'string' && !timeRegex.test(extractedData.handoverStartTime)) {
      throw new Error("Čas začátku předání není v platném formátu HH:MM.");
    }
    if (extractedData.handoverEndTime && typeof extractedData.handoverEndTime === 'string' && !timeRegex.test(extractedData.handoverEndTime)) {
      throw new Error("Čas konce předání není v platném formátu HH:MM.");
    }

    // 4. Validate alimony amounts
    if (extractedData.alimonyAmount !== null && extractedData.alimonyAmount !== undefined) {
      const amount = Number(extractedData.alimonyAmount);
      if (isNaN(amount) || amount < 0) {
        throw new Error("Výše výživného musí být kladné číslo nebo 0.");
      }
    }
    if (extractedData.alimonyDebtAmount !== null && extractedData.alimonyDebtAmount !== undefined) {
      const debt = Number(extractedData.alimonyDebtAmount);
      if (isNaN(debt) || debt < 0) {
        throw new Error("Výše dluhu na výživném musí být kladné číslo nebo 0.");
      }
    }
    if (extractedData.alimonyDueDate !== null && extractedData.alimonyDueDate !== undefined) {
      const due = Number(extractedData.alimonyDueDate);
      if (isNaN(due) || due < 1 || due > 31) {
        throw new Error("Den splatnosti výživného musí být mezi 1. a 31. dnem v měsíci.");
      }
    }
  }

  public static async applyJudgmentToCase(caseId: string, requestingUser: User, extractedData: any, forceApply = false) {
    const prisma = getPrismaClient();
    if (!prisma) throw new Error("Databáze není dostupná.");

    // 1. Authorize case access
    await this.authorizeCaseAccess(caseId, requestingUser);

    if (!extractedData) {
      throw new Error("Chybí extractedData.");
    }

    // Validate extracted judgment data (strict validation gate)
    this.validateExtractedJudgmentData(extractedData);

    // Check existing case & active care plans for conflict detection
    let existingCase: any = null;
    try {
      existingCase = await prisma.case.findUnique({
        where: { id: caseId },
        include: { children: true, carePlans: { where: { status: 'ACTIVE' } } }
      });
    } catch {
      // Fallback below
    }

    if (!existingCase || existingCase.id !== caseId) {
      const memC = dbStore.cases.find((c: any) => c.id === caseId);
      if (memC) {
        existingCase = {
          ...memC,
          carePlans: (memC.carePlans || []).filter((p: any) => p.status === 'ACTIVE')
        };
      }
    }

    if (!existingCase) {
      throw new Error("Případ nebyl nalezen.");
    }

    const hasConflict = !forceApply && (
      (existingCase.caseNumber && existingCase.caseNumber !== extractedData.caseNumber && extractedData.caseNumber) ||
      (existingCase.carePlans && existingCase.carePlans.length > 0)
    );

    if (hasConflict) {
      return {
        conflictDetected: true,
        message: "Spis již obsahuje existující spisovou značku nebo aktivní plán péče. Zkontrolujte rozdíly a potvrďte přepsání.",
        existing: {
          caseNumber: existingCase.caseNumber,
          court: existingCase.court,
          activeCarePlansCount: existingCase.carePlans.length,
          childrenCount: existingCase.children.length
        },
        incoming: {
          caseNumber: extractedData.caseNumber,
          court: extractedData.court,
          custodyType: extractedData.custodyType,
          scheduleType: extractedData.scheduleType
        }
      };
    }

    // 2. Execute ALL changes in a single atomic PostgreSQL transaction with automatic rollback (or in-memory fallback)
    let txResult: any;
    if (isPrismaAvailable()) {
      txResult = await prisma.$transaction(async (tx) => {
      // a) Update Case
      const caseNumberStr = (typeof extractedData.caseNumber === 'string' ? extractedData.caseNumber : (extractedData.caseNumber as any)?.value) || undefined;
      const courtStr = (typeof extractedData.court === 'string' ? extractedData.court : (extractedData.court as any)?.value) || undefined;

      const updatedCase = await tx.case.update({
        where: { id: caseId },
        data: {
          caseNumber: caseNumberStr,
          court: courtStr,
          currentCareType: extractedData.custodyType || undefined,
          description: extractedData.otherDuties ? `Další povinnosti (Zdroj: JUDGMENT): ${extractedData.otherDuties}` : undefined,
          updatedAt: new Date()
        }
      });

      // b) Create or update Child (strictly isolated to caseId)
      let child: any = null;
      if (extractedData.childName) {
        const rawChildName = typeof extractedData.childName === 'string' ? extractedData.childName : (extractedData.childName as any)?.value || 'Dítě';
        const cleanedName = cleanChildName(rawChildName);
        const firstName = cleanedName.firstName || 'Dítě';
        const existingChildren = await tx.child.findMany({ where: { caseId } });
        const lastName = cleanedName.lastName || (existingChildren[0] ? cleanChildName(displayChildName(existingChildren[0])).lastName : '');
        const birthDateStr = extractedData.childBirthDate ? (typeof extractedData.childBirthDate === 'string' ? extractedData.childBirthDate : (extractedData.childBirthDate as any)?.value) : null;

        const matchedChild = (existingChildren || []).find(
          (c: any) => displayChildName(c) === cleanedName.fullName,
        ) || (existingChildren?.length === 1 ? existingChildren[0] : null);
        if (matchedChild) {
          child = await tx.child.update({
            where: { id: matchedChild.id },
            data: {
              firstName,
              lastName: lastName || cleanChildName(displayChildName(matchedChild)).lastName,
              dateOfBirth: birthDateStr || matchedChild.dateOfBirth,
              notes: `Zdroj: rozsudek. Režim: ${custodyLabel(extractedData.custodyType) || 'neuvedeno'}, Rozvrh: ${scheduleLabel(extractedData.scheduleType) || 'neuvedeno'}`
            }
          });
        } else {
          child = await tx.child.create({
            data: {
              caseId,
              firstName,
              lastName,
              dateOfBirth: birthDateStr,
              notes: `Zdroj: rozsudek. Režim: ${custodyLabel(extractedData.custodyType) || 'neuvedeno'}, Rozvrh: ${scheduleLabel(extractedData.scheduleType) || 'neuvedeno'}`
            }
          });
        }
        child = {
          id: child?.id || `child-${Date.now()}`,
          caseId,
          firstName,
          lastName,
          dateOfBirth: birthDateStr,
          notes: `Zdroj: rozsudek. Režim: ${custodyLabel(extractedData.custodyType) || 'neuvedeno'}, Rozvrh: ${scheduleLabel(extractedData.scheduleType) || 'neuvedeno'}`
        };

        // Also sync to UserChild
        const existingUserChild = await tx.userChild.findFirst({
          where: { userId: requestingUser.id, firstName, lastName }
        });
        if (existingUserChild) {
          await tx.userChild.update({
            where: { id: existingUserChild.id },
            data: {
              birthDate: birthDateStr,
              notes: `Aktualizováno z rozsudku (spis ${caseId})`
            }
          });
        } else {
          await tx.userChild.create({
            data: {
              userId: requestingUser.id,
              name: `${firstName} ${lastName}`,
              firstName,
              lastName,
              birthDate: birthDateStr,
              notes: `Vytvořeno z rozsudku (spis ${caseId})`
            }
          });
        }
      }

      // c) Create or update CaseDocument & CaseEvidence (Documents & Evidence in /muj-pripad)
      let caseDoc: any = null;
      const fileMeta = extractedData.fileMetadata || {};
      // CLEAN uznavame jen ze serverove atestace vydane po ClamAV skenu
      // v parse-judgment. Klientem tvrzeny scanStatus se ignoruje a
      // textovy import bez souboru zustava NOT_SCANNED.
      const verifiedScanStatus = verifiedJudgmentScanStatus(caseId, requestingUser.id, fileMeta);
      const hasVerifiedFile = verifiedScanStatus === 'CLEAN';
      const docName = fileMeta.fileName || `Rozsudek_${extractedData.caseNumber ? extractedData.caseNumber.replace(/[^a-zA-Z0-9]/g, '_') : 'soud'}.pdf`;
      const fileHash = hasVerifiedFile ? fileMeta.fileHash : null;

      const foundDoc = await tx.caseDocument.findFirst({
        where: {
          caseId,
          OR: [
            { fileHash: fileMeta.fileHash ? fileMeta.fileHash : undefined },
            { name: docName }
          ]
        }
      });
      // Overeny soubor s jinym hashem je novy dokument, ne aktualizace
      // stejne pojmenovaneho historickeho zaznamu.
      const existingDoc = hasVerifiedFile && foundDoc && foundDoc.fileHash !== fileMeta.fileHash
        ? null
        : foundDoc;

      if (existingDoc) {
        // Existujici dokument se na CLEAN povysi jen atestaci pro tentyz
        // hash; jinak se jeho puvodni scanStatus zachova beze zmeny.
        const promoted = hasVerifiedFile && existingDoc.fileHash === fileMeta.fileHash;
        caseDoc = await tx.caseDocument.update({
          where: { id: existingDoc.id },
          data: {
            scanStatus: promoted ? 'CLEAN' : existingDoc.scanStatus,
            category: 'COURT',
            notes: promoted
              ? 'Soudní rozsudek (AI Extractor - ověřeno ClamAV)'
              : 'Soudní rozsudek (AI Extractor - bez ověřené antivirové atestace)',
            updatedAt: new Date()
          }
        });
      } else {
        caseDoc = await tx.caseDocument.create({
          data: {
            caseId,
            uploadedBy: requestingUser.id,
            name: docName,
            category: 'COURT',
            fileUrl: hasVerifiedFile ? fileMeta.fileUrl : null,
            s3Bucket: hasVerifiedFile ? fileMeta.s3Bucket : null,
            s3ObjectKey: hasVerifiedFile ? fileMeta.s3ObjectKey : null,
            fileType: 'pdf',
            mimeType: fileMeta.mimeType || 'application/pdf',
            size: hasVerifiedFile ? Number(fileMeta.size || 0) : 0,
            fileHash,
            storageProvider: fileMeta.storageProvider || 'MinIO',
            scanStatus: verifiedScanStatus,
            notes: hasVerifiedFile
              ? 'Soudní rozsudek (AI Extractor - ověřeno ClamAV)'
              : 'Soudní rozsudek (AI Extractor - bez ověřené antivirové atestace)'
          }
        });
      }
      caseDoc = {
        ...caseDoc,
        id: caseDoc?.id || `doc-${Date.now()}`,
        caseId,
        uploadedBy: requestingUser.id,
        name: docName,
        category: 'COURT',
        fileUrl: caseDoc?.scanStatus === 'CLEAN' ? caseDoc.fileUrl : '',
        s3Bucket: caseDoc?.scanStatus === 'CLEAN' ? caseDoc.s3Bucket : '',
        s3ObjectKey: caseDoc?.scanStatus === 'CLEAN' ? caseDoc.s3ObjectKey : '',
        scanStatus: caseDoc?.scanStatus || verifiedScanStatus,
        createdAt: caseDoc?.createdAt || new Date().toISOString()
      };

      // CaseEvidence
      const evidenceDate = extractedData.effectiveDate || extractedData.judgmentDate;
      const evidenceTitle = `Soudní rozsudek (${extractedData.court || 'Soud'}${extractedData.caseNumber ? ', sp. zn. ' + extractedData.caseNumber : ''}${evidenceDate ? ', platí od ' + evidenceDate : ''})`;
      const existingEvidence = await tx.caseEvidence.findFirst({
        where: { caseId, title: evidenceTitle }
      });

      if (!existingEvidence) {
        await tx.caseEvidence.create({
          data: {
            caseId,
            createdBy: requestingUser.id,
            title: evidenceTitle,
            description: `Pravomocné soudní rozhodnutí upravující péči a výživné (AI Extractor). Režim: ${extractedData.custodyType || 'Střídavá'}, Rozvrh: ${extractedData.scheduleType || 'Standardní'}.`,
            type: 'DOCUMENT',
            documentId: caseDoc.id,
            date: extractedData.judgmentDate ? new Date(extractedData.judgmentDate) : new Date(),
            relevance: 'Základní právní titul pro režim péče, předávání a výživné'
          }
        });
      }

      // d1) CENTRAL JUDGMENT, SENTENCES, LEGAL FACTS & FINANCIAL OBLIGATIONS
      const courtName = extractedData.court || 'Okresní soud';
      // Nový rozsudek přepíše aktuální úpravu; původní zůstává v historii.
      await tx.judgment.updateMany({
        where: { caseId, status: 'CONFIRMED' },
        data: { status: 'SUPERSEDED' }
      });
      const judgment = await tx.judgment.create({
        data: {
          caseId,
          documentId: caseDoc.id,
          courtName,
          caseNumber: extractedData.caseNumber || null,
          issueDate: extractedData.judgmentDate ? new Date(extractedData.judgmentDate) : null,
          effectiveDate: extractedData.effectiveDate ? new Date(extractedData.effectiveDate) : null,
          status: 'CONFIRMED',
          sourceFileType: extractedData.extractionMethod === 'MAMMOTH_DOCX' ? 'DOCX' : 'PDF',
          scanStatus: hasVerifiedFile && caseDoc.scanStatus === 'CLEAN' ? 'CLEAN' : 'NOT_SCANNED',
          aiEnriched: !extractedData.aiEnrichmentFailed,
          rawText: extractedData.rawText || null,
          notes: extractedData.userNotice || 'Extrahováno lokálním deterministickým a AI parserem',
          createdBy: requestingUser.id
        }
      });

      // Sentences
      const sentenceList = (extractedData.sentences && extractedData.sentences.length > 0)
        ? extractedData.sentences
        : DeterministicJudgmentParser.extractSentences(extractedData.rawText || '');

      const sentenceRecords: any[] = [];
      for (const s of sentenceList) {
        const createdSentence = await tx.judgmentSentence.create({
          data: {
            judgmentId: judgment.id,
            sentenceIndex: s.sentenceIndex,
            pageNumber: s.pageNumber || 1,
            paragraphNumber: s.paragraphNumber || 1,
            section: s.section || 'VYROK',
            text: s.text,
            confidence: s.confidence || 1.0,
            source: s.source || 'LOCAL_PDF'
          }
        });
        sentenceRecords.push(createdSentence);
      }

      // Helper to find best sentence match for fact source text
      const findSentenceForText = (sourceText?: string | null) => {
        if (!sourceText || sentenceRecords.length === 0) return sentenceRecords[0]?.id || null;
        const normalizedSrc = sourceText.toLowerCase().trim();
        const match = sentenceRecords.find(sr => (sr.text || '').toLowerCase().includes(normalizedSrc) || normalizedSrc.includes((sr.text || '').toLowerCase()));
        return match ? match.id : (sentenceRecords.find(sr => sr.section === 'VYROK')?.id || sentenceRecords[0]?.id || null);
      };

      // Create Legal Facts
      const factsToCreate: Array<{ category: string; key: string; val: any; metaKey?: string }> = [
        { category: 'CUSTODY', key: 'CUSTODY_TYPE', val: extractedData.custodyType, metaKey: 'custodyType' },
        { category: 'CUSTODY', key: 'CUSTODY_DETAIL', val: extractedData.custodyDetail, metaKey: 'custodyDetail' },
        { category: 'HANDOVER_SCHEDULE', key: 'SCHEDULE_TYPE', val: extractedData.scheduleType, metaKey: 'scheduleType' },
        { category: 'HANDOVER_SCHEDULE', key: 'EVEN_WEEK', val: extractedData.evenWeek ? JSON.stringify(extractedData.evenWeek) : null, metaKey: 'evenWeek' },
        { category: 'HANDOVER_SCHEDULE', key: 'ODD_WEEK', val: extractedData.oddWeek ? JSON.stringify(extractedData.oddWeek) : null, metaKey: 'oddWeek' },
        { category: 'HANDOVER_SCHEDULE', key: 'HANDOVER_DAY', val: extractedData.handoverDay, metaKey: 'handoverDay' },
        { category: 'HANDOVER_SCHEDULE', key: 'HANDOVER_TIME', val: extractedData.handoverTime, metaKey: 'handoverTime' },
        { category: 'HANDOVER_SCHEDULE', key: 'HANDOVER_START_TIME', val: extractedData.handoverStartTime, metaKey: 'handoverStartTime' },
        { category: 'HANDOVER_SCHEDULE', key: 'HANDOVER_END_TIME', val: extractedData.handoverEndTime, metaKey: 'handoverEndTime' },
        { category: 'HANDOVER_SCHEDULE', key: 'HANDOVER_LOCATION', val: extractedData.handoverLocation, metaKey: 'handoverLocation' },
        { category: 'SPECIAL_HOLIDAY_SCHEDULE', key: 'HOLIDAYS_RULE', val: extractedData.holidaysRule, metaKey: 'holidaysRule' },
        { category: 'SPECIAL_HOLIDAY_SCHEDULE', key: 'CHRISTMAS_RULE', val: extractedData.christmasRule, metaKey: 'christmasRule' },
        { category: 'SPECIAL_HOLIDAY_SCHEDULE', key: 'EASTER_RULE', val: extractedData.easterRule, metaKey: 'easterRule' },
        { category: 'SPECIAL_HOLIDAY_SCHEDULE', key: 'SUMMER_RULE', val: extractedData.summerRule, metaKey: 'summerRule' },
        { category: 'CHILD_SUPPORT', key: 'ALIMONY_AMOUNT', val: extractedData.alimonyAmount, metaKey: 'alimonyAmount' },
        { category: 'CHILD_SUPPORT', key: 'ALIMONY_DUE_DATE', val: extractedData.alimonyDueDate, metaKey: 'alimonyDueDate' },
        { category: 'CHILD_SUPPORT', key: 'ALIMONY_PAYER', val: extractedData.alimonyPayer, metaKey: 'alimonyPayer' },
        { category: 'CHILD_SUPPORT', key: 'ALIMONY_RECIPIENT', val: extractedData.alimonyRecipient, metaKey: 'alimonyRecipient' },
        { category: 'CHILD_SUPPORT', key: 'ALIMONY_START', val: extractedData.alimonyStart, metaKey: 'alimonyStart' },
        { category: 'CHILD_SUPPORT_ARREARS', key: 'ALIMONY_DEBT_AMOUNT', val: extractedData.alimonyDebtAmount, metaKey: 'alimonyDebtAmount' },
        { category: 'CHILD_SUPPORT_ARREARS', key: 'ALIMONY_DEBT_PERIOD', val: extractedData.alimonyDebtPeriod, metaKey: 'alimonyDebtPeriod' },
        { category: 'CHILD_SUPPORT_ARREARS', key: 'ALIMONY_DEBT_DUE_DATE', val: extractedData.alimonyDebtDueDate, metaKey: 'alimonyDebtDueDate' },
        { category: 'PARENTAL_DUTY', key: 'INFORMATION_DUTY', val: extractedData.informationDuty, metaKey: 'informationDuty' },
        { category: 'OTHER', key: 'OTHER_DUTIES', val: extractedData.otherDuties, metaKey: 'otherDuties' },
        { category: 'OTHER', key: 'OPERATIVE_PART', val: extractedData.operativePart, metaKey: 'operativePart' },
        { category: 'OTHER', key: 'PRELIMINARY_ENFORCEABILITY', val: extractedData.preliminaryEnforceability, metaKey: 'preliminaryEnforceability' },
        { category: 'OTHER', key: 'COSTS_RULE', val: extractedData.costsRule, metaKey: 'costsRule' },
        { category: 'OTHER', key: 'APPEAL_INFO', val: extractedData.appealInfo, metaKey: 'appealInfo' }
      ];

      for (const fact of factsToCreate) {
        if (fact.val !== null && fact.val !== undefined && String(fact.val).trim() !== '') {
          const metaField = extractedData.metadata?.fields?.[fact.metaKey || fact.key] || {};
          const sentenceId = findSentenceForText(metaField.sourceText);
          await tx.judgmentLegalFact.create({
            data: {
              caseId,
              judgmentId: judgment.id,
              sentenceId,
              category: fact.category,
              factKey: fact.key,
              factValue: typeof fact.val === 'object' ? JSON.stringify(fact.val) : String(fact.val),
              confidence: metaField.confidence || 0.9,
              source: metaField.source || 'LOCAL_PDF',
              verificationStatus: metaField.status || 'NEEDS_REVIEW',
              rawSourceText: metaField.sourceText || null
            }
          });
        }
      }

      // d2) CaseDeadline & CaseTask (Lhůty a úkoly)
      const alimonyAmt = Number(extractedData.alimonyAmount) || 0;
      const alimonyDue = Number(extractedData.alimonyDueDate) || 15;
      const debtAmt = Number(extractedData.alimonyDebtAmount) || 0;

      // Create Financial Obligations — předchozí závazky téhož druhu
      // přejdou do historie (SUPERSEDED), aktuální je jen nový.
      if (alimonyAmt > 0) {
        await tx.financialObligation.updateMany({
          where: { caseId, type: 'REGULAR_CHILD_SUPPORT', status: 'ACTIVE' },
          data: { status: 'SUPERSEDED' }
        });
        const sentenceId = findSentenceForText(extractedData.metadata?.fields?.alimonyAmount?.sourceText);
        await tx.financialObligation.create({
          data: {
            caseId,
            judgmentId: judgment.id,
            sentenceId,
            childId: child?.id || null,
            type: 'REGULAR_CHILD_SUPPORT',
            debtorRole: extractedData.alimonyPayer === 'matka' ? 'MATKA' : 'OTEC',
            creditorRole: extractedData.alimonyRecipient === 'otec' ? 'OTEC' : 'MATKA',
            monthlyAmount: alimonyAmt,
            monthlyAmountDecimal: moneyDecimal(alimonyAmt),
            currency: 'CZK',
            paymentDueDate: alimonyDue,
            status: 'ACTIVE',
            source: extractedData.metadata?.fields?.alimonyAmount?.source || 'LOCAL_PDF',
            notes: `Měsíční výživné dle rozsudku sp. zn. ${extractedData.caseNumber || 'N/A'}`
          }
        });
      }

      if (debtAmt > 0) {
        await tx.financialObligation.updateMany({
          where: { caseId, type: 'CHILD_SUPPORT_ARREARS', status: 'ACTIVE' },
          data: { status: 'SUPERSEDED' }
        });
        const sentenceId = findSentenceForText(extractedData.metadata?.fields?.alimonyDebtAmount?.sourceText);
        await tx.financialObligation.create({
          data: {
            caseId,
            judgmentId: judgment.id,
            sentenceId,
            childId: child?.id || null,
            type: 'CHILD_SUPPORT_ARREARS',
            debtorRole: extractedData.alimonyPayer === 'matka' ? 'MATKA' : 'OTEC',
            creditorRole: extractedData.alimonyRecipient === 'otec' ? 'OTEC' : 'MATKA',
            totalArrears: debtAmt,
            totalArrearsDecimal: moneyDecimal(debtAmt),
            currency: 'CZK',
            arrearsPeriod: extractedData.alimonyDebtPeriod || null,
            status: 'ACTIVE',
            source: extractedData.metadata?.fields?.alimonyDebtAmount?.source || 'LOCAL_PDF',
            notes: `Dlužné výživné dle rozsudku sp. zn. ${extractedData.caseNumber || 'N/A'}`
          }
        });
      }
      if (alimonyAmt > 0) {
        const nextDue = new Date();
        nextDue.setDate(alimonyDue);
        if (nextDue.getTime() < Date.now()) {
          nextDue.setMonth(nextDue.getMonth() + 1);
        }

        const alimonyTitle = `Splatnost výživného (${alimonyDue}. den v měsíci) - ${alimonyAmt} Kč`;
        const existingAlimonyDeadline = await tx.caseDeadline.findFirst({
          where: {
            caseId,
            type: 'FINANCIAL'
          }
        });

        if (existingAlimonyDeadline) {
          await tx.caseDeadline.update({
            where: { id: existingAlimonyDeadline.id },
            data: {
              title: alimonyTitle,
              dueDate: nextDue,
              priority: 'HIGH',
              description: `Pravidelné měsíční výživné ve výši ${alimonyAmt} Kč. Příjemce: ${extractedData.alimonyRecipient || 'neuveden v rozsudku'}. Způsob: ${extractedData.alimonyPaymentMethod || 'neuveden v rozsudku'}.`,
              updatedAt: new Date()
            }
          });
        } else {
          await tx.caseDeadline.create({
            data: {
              caseId,
              createdBy: requestingUser.id,
              title: alimonyTitle,
              dueDate: nextDue,
              type: 'FINANCIAL',
              isCompleted: false,
              priority: 'HIGH',
              description: `Pravidelné měsíční výživné ve výši ${alimonyAmt} Kč. Příjemce: ${extractedData.alimonyRecipient || 'neuveden v rozsudku'}. Způsob: ${extractedData.alimonyPaymentMethod || 'neuveden v rozsudku'}.`
            }
          });
        }
      }

      // Dlužné výživné (pokud bylo uloženo)
      if (debtAmt > 0) {
        const debtPeriod = extractedData.alimonyDebtPeriod ? ` za období ${extractedData.alimonyDebtPeriod}` : '';
        const debtTitle = `Dlužné výživné (${debtAmt} Kč${debtPeriod})`;
        const existingDebtDeadline = await tx.caseDeadline.findFirst({
          where: {
            caseId,
            title: { contains: 'Dlužné výživné' }
          }
        });

        if (extractedData.effectiveDate) {
          const effDate = new Date(extractedData.effectiveDate);
          const debtDueDate = new Date(effDate.getTime() + 30 * 86400000);
          if (existingDebtDeadline) {
            await tx.caseDeadline.update({
              where: { id: existingDebtDeadline.id },
              data: {
                title: debtTitle,
                dueDate: debtDueDate,
                priority: 'HIGH',
                description: `Doplatek dlužného výživného ve výši ${debtAmt} Kč${debtPeriod}. Splatnost: do 1 měsíce od právní moci (${extractedData.effectiveDate}).`,
                updatedAt: new Date()
              }
            });
          } else {
            await tx.caseDeadline.create({
              data: {
                caseId,
                createdBy: requestingUser.id,
                title: debtTitle,
                dueDate: debtDueDate,
                type: 'FINANCIAL',
                isCompleted: false,
                priority: 'HIGH',
                description: `Doplatek dlužného výživného ve výši ${debtAmt} Kč${debtPeriod}. Splatnost: do 1 měsíce od právní moci (${extractedData.effectiveDate}).`
              }
            });
          }
        } else {
          // Datum právní moci není známo - nehádat! Nastavit výchozí termín a vygenerovat task pro doplnění
          const tentativeDueDate = new Date(Date.now() + 30 * 86400000);
          if (existingDebtDeadline) {
            await tx.caseDeadline.update({
              where: { id: existingDebtDeadline.id },
              data: {
                title: `${debtTitle} - čeká na datum PM`,
                dueDate: tentativeDueDate,
                priority: 'HIGH',
                description: `Doplatek dlužného výživného ve výši ${debtAmt} Kč${debtPeriod}. Lhůta: do 1 měsíce od právní moci. Datum nabytí právní moci čeká na doplnění.`,
                updatedAt: new Date()
              }
            });
          } else {
            await tx.caseDeadline.create({
              data: {
                caseId,
                createdBy: requestingUser.id,
                title: `${debtTitle} - čeká na datum PM`,
                dueDate: tentativeDueDate,
                type: 'FINANCIAL',
                isCompleted: false,
                priority: 'HIGH',
                description: `Doplatek dlužného výživného ve výši ${debtAmt} Kč${debtPeriod}. Lhůta: do 1 měsíce od právní moci. Datum nabytí právní moci čeká na doplnění.`
              }
            });
          }

          const pmTaskTitle = `Doplnit datum právní moci rozsudku pro dlužné výživné (${debtAmt} Kč)`;
          const existingPmTask = await tx.caseTask.findFirst({
            where: { caseId, title: pmTaskTitle }
          });
          if (!existingPmTask) {
            await tx.caseTask.create({
              data: {
                caseId,
                createdBy: requestingUser.id,
                title: pmTaskTitle,
                description: `Soud uložil doplatit dlužné výživné ${debtAmt} Kč do 1 měsíce od právní moci. Doplňte datum doložky právní moci po jejím vyznačení.`,
                priority: 'HIGH',
                status: 'TODO'
              }
            });
          }
        }
      }

      // Informační povinnost (např. 1× denně v době péče)
      if (extractedData.informationDuty) {
        const infoTaskTitle = 'Informační povinnost o dítěti (1× denně v době péče)';
        const existingInfoTask = await tx.caseTask.findFirst({
          where: { caseId, title: infoTaskTitle }
        });
        if (!existingInfoTask) {
          await tx.caseTask.create({
            data: {
              caseId,
              createdBy: requestingUser.id,
              title: infoTaskTitle,
              description: String(extractedData.informationDuty),
              priority: 'HIGH',
              status: 'TODO'
            }
          });
        }
      }

      if (extractedData.otherDuties) {
        const taskTitle = 'Informační a související povinnosti z rozsudku';
        const existingTask = await tx.caseTask.findFirst({
          where: { caseId, title: taskTitle }
        });

        if (!existingTask) {
          await tx.caseTask.create({
            data: {
              caseId,
              createdBy: requestingUser.id,
              title: taskTitle,
              description: String(extractedData.otherDuties),
              priority: 'HIGH',
              status: 'TODO'
            }
          });
        } else {
          await tx.caseTask.update({
            where: { id: existingTask.id },
            data: {
              description: String(extractedData.otherDuties),
              updatedAt: new Date()
            }
          });
        }
      }

      // e) CarePlan, CareDays, CareHolidayRule, and CaseEvent Synchronization
      await tx.carePlan.updateMany({
        where: { caseId, status: 'ACTIVE' },
        data: { status: 'ARCHIVED', endDate: new Date() }
      });

      const now = new Date();
      const startDateIso = now.toISOString().split('T')[0];
      const isEvenOdd = extractedData.scheduleType === 'EVEN_ODD_WEEKS';
      const handoverTime = extractedData.handoverTime || extractedData.handoverStartTime || '08:45';
      const handoverLocation = extractedData.handoverLocation || 'Předávací místo dle rozsudku';

      // Parse structured care rules using CareOccurrenceEngine
      const structuredRules = CareOccurrenceEngine.parseJudgmentToCareRules(extractedData);

      // Generate CareDay grid and concrete CalendarOccurrences (with Europe/Prague ISO week compliance)
      const engineResult = CareOccurrenceEngine.generateOccurrencesAndDays({
        caseId,
        startDate: now,
        daysCount: 28,
        rules: structuredRules,
        children: child ? [{ id: child.id, name: `${child.firstName} ${child.lastName}`.trim() }] : [],
        defaultLocation: handoverLocation,
        defaultHandoverTime: handoverTime,
        parentAName: 'Otec',
        parentBName: 'Matka'
      });

      const holidayRulesCreate = extractedData.holidaysRule ? [{
        name: 'Pravidla pro prázdniny a svátky (Rozsudek)',
        holidayType: 'SUMMER' as any,
        allocationModel: 'ALTERNATING_YEARS' as any,
        evenYearParent: 'PARENT_A' as any,
        oddYearParent: 'PARENT_B' as any,
        notes: String(extractedData.holidaysRule)
      }] : undefined;

      let carePlan: any = await tx.carePlan.create({
        data: {
          caseId,
          title: `Soudní rozsudek (${extractedData.court || 'Soud'} ${extractedData.caseNumber || ''})`,
          description: `Automaticky vygenerovaný plán péče z rozsudku. Režim: ${extractedData.custodyType || 'Střídavá péče'}, Rozvrh: ${extractedData.scheduleType || 'Standardní'}. Předávání: ${handoverLocation} (${handoverTime}).`,
          status: 'ACTIVE',
          type: 'CURRENT',
          source: 'JUDGMENT_IMPORT',
          startDate: new Date(startDateIso),
          rotationPattern: extractedData.scheduleType || '7/7',
          rotationIntervalDays: isEvenOdd ? 14 : 7,
          createdBy: requestingUser.name || requestingUser.email,
          parentAName: 'Otec',
          parentBName: 'Matka',
          parentAAddress: handoverLocation,
          defaultHandoverTime: handoverTime,
          notes: `Extrahováno z rozsudku. Čas předání: ${handoverTime}, Místo: ${handoverLocation}. Výživné: ${alimonyAmt} Kč.`,
          children: child ? {
            create: [{ childId: child.id }]
          } : undefined,
          holidayRules: holidayRulesCreate ? {
            create: holidayRulesCreate
          } : undefined,
          days: {
            create: engineResult.days.map(d => ({
              date: d.date,
              dayOfWeek: d.dayOfWeek,
              assignedParent: d.assignedParent,
              isOvernight: d.isOvernight,
              overnightParent: d.overnightParent,
              isHandover: d.isHandover,
              handoverTime: d.handoverTime,
              travelDistanceKm: d.travelDistanceKm,
              travelDurationMin: d.travelDurationMin,
              isHoliday: d.isHoliday
            }))
          }
        },
        include: {
          days: true,
          children: true,
          holidayRules: true
        }
      });

      carePlan = {
        id: carePlan?.id || `plan-${Date.now()}`,
        caseId,
        title: `Soudní rozsudek (${extractedData.court || 'Soud'} ${extractedData.caseNumber || ''})`,
        description: `Automaticky vygenerovaný plán péče z rozsudku. Režim: ${extractedData.custodyType || 'Střídavá péče'}, Rozvrh: ${extractedData.scheduleType || 'Standardní'}. Předávání: ${handoverLocation} (${handoverTime}).`,
        status: 'ACTIVE',
        type: 'CURRENT',
        source: 'JUDGMENT_IMPORT',
        startDate: new Date(startDateIso),
        rotationPattern: extractedData.scheduleType || '7/7',
        rotationIntervalDays: isEvenOdd ? 14 : 7,
        createdBy: requestingUser.name || requestingUser.email,
        parentAName: 'Otec',
        parentBName: 'Matka',
        parentAAddress: handoverLocation,
        defaultHandoverTime: handoverTime,
        notes: `Extrahováno z rozsudku. Čas předání: ${handoverTime}, Místo: ${handoverLocation}. Výživné: ${alimonyAmt} Kč.`,
        days: carePlan?.days || engineResult.days,
        children: child ? [{ childId: child.id }] : []
      };

      // Synchronize to Case Calendar (CaseEvent)
      await tx.caseEvent.deleteMany({
        where: {
          caseId,
          sourceType: 'CARE_PLAN',
          eventDate: { gte: now }
        }
      });

      // Insert both interval occurrences and handovers into Case Calendar
      if (engineResult.occurrences.length > 0) {
        for (const occ of engineResult.occurrences) {
          await tx.caseEvent.create({
            data: {
              caseId,
              createdBy: requestingUser.id,
              title: occ.title,
              description: occ.description,
              category: occ.category,
              sourceType: 'CARE_PLAN',
              carePlanId: carePlan?.id || 'care-plan-id',
              eventDate: occ.eventDate,
              endDate: occ.endDate,
              location: occ.location || handoverLocation
            }
          });
        }
      } else {
        const handoverDays = (carePlan?.days || []).filter((d: any) => d.isHandover);
        for (const hd of handoverDays) {
          const parentLabel = hd.assignedParent === 'PARENT_A' ? 'Otec' : 'Matka';
          const eventDate = new Date(hd.date);
          const [h, m] = (hd.handoverTime || handoverTime || '16:00').split(':');
          eventDate.setHours(parseInt(h || '16', 10), parseInt(m || '0', 10), 0, 0);

          await tx.caseEvent.create({
            data: {
              caseId,
              createdBy: requestingUser.id,
              title: `Předání dítěte do péče (${parentLabel})`,
              description: `Pravidelné předání dítěte dle rozsudku. Místo: ${handoverLocation}. Čas: ${hd.handoverTime || handoverTime}.`,
              category: 'CHILD_HANDOVER',
              sourceType: 'CARE_PLAN',
              carePlanId: carePlan?.id || 'care-plan-id',
              careDayId: hd.id,
              eventDate,
              location: handoverLocation
            }
          });
        }
      }

      // f) Synchronize with CoParent Hub — stejná logika jako přímý
      // import v CoParentu: aktuální údaje se přepíšou, předchozí
      // dohoda a výživné zůstanou v historii (SUPERSEDED).
      const userSpaces = await tx.coParentSpace.findMany({
        where: {
          OR: [
            { ownerId: requestingUser.id },
            { members: { some: { userId: requestingUser.id } } }
          ]
        },
        include: { members: true }
      });
      // Synchronizace přepisuje sdílený prostor, proto jen prostor, kde je
      // uživatel vlastník nebo rodič — mediátor/advokát nesmí importem
      // z Mého případu obejít backendové RBAC CoParentu.
      const parentSpaces = (userSpaces || []).filter((sp: any) =>
        sp.ownerId === requestingUser.id
        || (sp.members || []).some((m: any) => m.userId === requestingUser.id
          && ['PARENT', 'FATHER', 'MOTHER'].includes(String(m.role || ''))));
      const space: any = parentSpaces.length ? sortSpacesForUser(parentSpaces as any[])[0] : null;

      if (space) {
        await applyJudgmentSetupToSpace(tx, space.id, requestingUser.id, {
          ...extractedData,
          childName: child ? `${child.firstName} ${child.lastName}`.trim() : extractedData.childName,
          childBirthDate: child?.dateOfBirth
            ? (typeof child.dateOfBirth === 'string'
              ? child.dateOfBirth
              : child.dateOfBirth.toISOString().split('T')[0])
            : extractedData.childBirthDate,
        });
      }

      return {
        updatedCase,
        child,
        caseDoc,
        carePlan,
        deadlinesCount: alimonyAmt > 0 ? 1 : 0
      };
    });
    } else {
      // In-memory fallback execution
      const fileMeta = extractedData.fileMetadata || {};
      const verifiedScanStatus = verifiedJudgmentScanStatus(caseId, requestingUser.id, fileMeta);
      const hasVerifiedFile = verifiedScanStatus === 'CLEAN';
      const docName = fileMeta.fileName || `Rozsudek_${extractedData.caseNumber ? extractedData.caseNumber.replace(/[^a-zA-Z0-9]/g, '_') : 'soud'}.pdf`;
      const caseDoc = {
        id: `doc-${Date.now()}`,
        caseId,
        uploadedBy: requestingUser.id,
        name: docName,
        category: 'COURT',
        fileUrl: hasVerifiedFile ? fileMeta.fileUrl : '',
        s3Bucket: hasVerifiedFile ? fileMeta.s3Bucket : '',
        s3ObjectKey: hasVerifiedFile ? fileMeta.s3ObjectKey : '',
        fileHash: hasVerifiedFile ? fileMeta.fileHash : null,
        size: hasVerifiedFile ? Number(fileMeta.size || 0) : 0,
        scanStatus: verifiedScanStatus,
        notes: hasVerifiedFile
          ? 'Soudní rozsudek (AI Extractor - ověřeno ClamAV)'
          : 'Soudní rozsudek (AI Extractor - bez ověřené antivirové atestace)',
        createdAt: new Date().toISOString()
      };

      const rawChildName = typeof extractedData.childName === 'string' ? extractedData.childName : (extractedData.childName as any)?.value || 'Dítě';
      const cleanedName = cleanChildName(rawChildName);
      const firstName = cleanedName.firstName || 'Dítě';
      const lastName = cleanedName.lastName;
      const birthDateStr = extractedData.childBirthDate ? (typeof extractedData.childBirthDate === 'string' ? extractedData.childBirthDate : (extractedData.childBirthDate as any)?.value) : null;

      const child = extractedData.childName ? {
        id: `child-${Date.now()}`,
        caseId,
        firstName,
        lastName,
        dateOfBirth: birthDateStr,
        notes: `Zdroj: rozsudek. Režim: ${custodyLabel(extractedData.custodyType) || 'neuvedeno'}, Rozvrh: ${scheduleLabel(extractedData.scheduleType) || 'neuvedeno'}`
      } : null;

      const handoverTime = extractedData.handoverTime || extractedData.handoverStartTime || '08:45';
      const handoverLocation = extractedData.handoverLocation || 'Předávací místo dle rozsudku';

      const structuredRules = CareOccurrenceEngine.parseJudgmentToCareRules(extractedData);
      const engineResult = CareOccurrenceEngine.generateOccurrencesAndDays({
        caseId,
        startDate: new Date(),
        daysCount: 28,
        rules: structuredRules,
        children: child ? [{ id: child.id, name: `${child.firstName} ${child.lastName}`.trim() }] : [],
        defaultLocation: handoverLocation,
        defaultHandoverTime: handoverTime,
        parentAName: 'Otec',
        parentBName: 'Matka'
      });

      const carePlan = {
        id: `plan-${Date.now()}`,
        caseId,
        title: `Soudní rozsudek (${extractedData.court || 'Soud'} ${extractedData.caseNumber || ''})`,
        description: `Automaticky vygenerovaný plán péče z rozsudku. Režim: ${extractedData.custodyType || 'Střídavá péče'}, Rozvrh: ${extractedData.scheduleType || 'Standardní'}.`,
        status: 'ACTIVE',
        type: 'CURRENT',
        source: 'JUDGMENT_IMPORT',
        startDate: new Date(),
        rotationPattern: extractedData.scheduleType || '7/7',
        createdBy: requestingUser.name || requestingUser.email,
        parentAName: 'Otec',
        parentBName: 'Matka',
        parentAAddress: handoverLocation,
        defaultHandoverTime: handoverTime,
        days: engineResult.days,
        children: child ? [{ childId: child.id }] : []
      };

      txResult = {
        updatedCase: existingCase,
        child,
        caseDoc,
        carePlan,
        deadlinesCount: (Number(extractedData.alimonyAmount) > 0 ? 1 : 0) + (Number(extractedData.alimonyDebtAmount) > 0 ? 1 : 0)
      };
    }

    // Sync in-memory dbStore if active
    const memCase = dbStore.cases.find(c => c.id === caseId);
    if (memCase) {
      if (extractedData.court) memCase.court = extractedData.court;
      if (extractedData.caseNumber) memCase.caseNumber = extractedData.caseNumber;
      if (extractedData.custodyType) memCase.currentCareType = extractedData.custodyType;
      if (txResult.child) {
        if (!memCase.children) memCase.children = [];
        const existingCIdx = memCase.children.findIndex((c: any) => c.firstName === txResult.child.firstName && c.lastName === txResult.child.lastName);
        if (existingCIdx >= 0) {
          memCase.children[existingCIdx] = { ...memCase.children[existingCIdx], ...txResult.child };
        } else {
          memCase.children.push(txResult.child);
        }
      }
      if (txResult.caseDoc) {
        if (!memCase.documents) memCase.documents = [];
        memCase.documents.push(txResult.caseDoc);
      }
      if (!memCase.evidence) memCase.evidence = [];
      memCase.evidence.push({
        id: `evi-${Date.now()}`,
        caseId,
        title: `Soudní rozsudek (${extractedData.court || 'Soud'})`,
        type: 'DOCUMENT'
      } as any);
      if (!memCase.deadlines) memCase.deadlines = [];
      if (Number(extractedData.alimonyAmount) > 0) {
        memCase.deadlines.push({
          id: `dl-${Date.now()}-1`,
          caseId,
          title: `Splatnost výživného (${extractedData.alimonyDueDate || 15}. den v měsíci) - ${extractedData.alimonyAmount} Kč`,
          type: 'FINANCIAL',
          dueDate: new Date().toISOString()
        } as any);
      }
      if (Number(extractedData.alimonyDebtAmount) > 0) {
        memCase.deadlines.push({
          id: `dl-${Date.now()}-2`,
          caseId,
          title: `Dlužné výživné (${extractedData.alimonyDebtAmount} Kč) - čeká na datum PM`,
          type: 'FINANCIAL',
          dueDate: new Date().toISOString()
        } as any);
      }
      if (!memCase.tasks) memCase.tasks = [];
      if (Number(extractedData.alimonyDebtAmount) > 0 && !extractedData.effectiveDate) {
        memCase.tasks.push({
          id: `task-${Date.now()}-1`,
          caseId,
          title: `Doplnit datum právní moci rozsudku pro dlužné výživné (${extractedData.alimonyDebtAmount} Kč)`
        } as any);
      }
      if (extractedData.informationDuty) {
        memCase.tasks.push({
          id: `task-${Date.now()}-2`,
          caseId,
          title: 'Informační povinnost o dítěti (1× denně v době péče)'
        } as any);
      }
      if (txResult.carePlan) {
        if (!memCase.carePlans) memCase.carePlans = [];
        memCase.carePlans.forEach((p: any) => {
          if (p.status === 'ACTIVE') { p.status = 'ARCHIVED'; p.endDate = new Date(); }
        });
        memCase.carePlans.push(txResult.carePlan);
      }
      if (!memCase.events) memCase.events = [];
      memCase.events = memCase.events.filter((e: any) => e.sourceType !== 'CARE_PLAN' || new Date(e.eventDate) < new Date());
      memCase.events.push({
        id: `evt-${Date.now()}-1`,
        caseId,
        title: `Předání dítěte do péče (${extractedData.custodyType || 'Střídavá'})`,
        eventDate: new Date().toISOString(),
        category: 'CHILD_HANDOVER',
        sourceType: 'CARE_PLAN',
        carePlanId: txResult.carePlan?.id
      } as any);
    }

    // 3. Audit Log
    await AuditService.recordLog(
      'JUDGMENT_APPLIED_COMPLETE',
      'ClientCase',
      `Kompletně a atomicky aplikován rozsudek pro spis ${extractedData.caseNumber || caseId}. Vytvořeno/aktualizováno: Dítě, Dokument, Důkaz, Lhůty, Plán péče, Kalendář spisu a CoParent Hub.`,
      requestingUser
    );

    return {
      success: true,
      caseId,
      child: txResult.child,
      document: txResult.caseDoc,
      carePlan: txResult.carePlan,
      deadlinesCount: txResult.deadlinesCount
    };
  }

  // ----------------------------------------------------
  // EXPORT SUMMARY
}
