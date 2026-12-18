import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';

import { DeterministicJudgmentParserCore } from './judgmentParserCore';

export class DeterministicJudgmentParserPart1 extends DeterministicJudgmentParserCore {
  /**
   * Main deterministic parser for Czech legal judgments
   */
  public static parseText(
    text: string,
    sourceDocumentId: string,
    extractionMethod: 'PDF_PARSE' | 'MAMMOTH_DOCX' | 'AI_TEXT' = 'PDF_PARSE'
  ): JudgmentExtractedData {
    const raw = text || '';
    const normalized = raw.replace(/\r\n/g, '\n').replace(/\t/g, ' ');

    const fields: Record<string, FieldMeta> = {};

    const registerField = <T>(
      key: string,
      match: ParseMatch<T> | null,
      fallbackValue: T | null = null,
      defaultStatus: 'VERIFIED' | 'NEEDS_REVIEW' | 'NOT_FOUND' = 'VERIFIED'
    ) => {
      if (match && match.value !== null && match.value !== undefined) {
        const conf = match.confidence;
        const status = conf >= 0.8 ? 'VERIFIED' : 'NEEDS_REVIEW';
        fields[key] = {
          value: match.value,
          confidence: conf,
          status,
          source: 'LOCAL_PDF',
          sourceText: match.sourceText || null
        };
      } else {
        fields[key] = {
          value: fallbackValue,
          confidence: 0.0,
          status: 'NOT_FOUND',
          sourceText: null
        };
      }
    };

    // 1. COURT (Soud)
    const courtMatch = this.extractCourt(normalized);
    registerField('court', courtMatch);

    // 2. CASE NUMBER (Spisová značka)
    const caseNumberMatch = this.extractCaseNumber(normalized);
    registerField('caseNumber', caseNumberMatch);

    // 3. DECISION DATE (Datum rozhodnutí)
    const judgmentDateMatch = this.extractJudgmentDate(normalized);
    registerField('judgmentDate', judgmentDateMatch);

    // 4. EFFECTIVE DATE (Právní moc) - NEVER guess! Only if explicitly in text
    const effectiveDateMatch = this.extractEffectiveDate(normalized);
    registerField('effectiveDate', effectiveDateMatch, null, 'NOT_FOUND');

    // 5. PARTICIPANTS (Účastníci: Otec, Matka, OSPOD)
    const participantsMatch = this.extractParticipants(normalized);
    registerField('participants', participantsMatch, []);

    // 6. CHILD (Nezletilé dítě a datum narození)
    const childMatch = this.extractChild(normalized);
    registerField('childName', childMatch ? { value: childMatch.value.name, confidence: childMatch.confidence, sourceText: childMatch.sourceText } : null);
    registerField('childBirthDate', childMatch && childMatch.value.birthDate ? { value: childMatch.value.birthDate, confidence: childMatch.confidence, sourceText: childMatch.sourceText } : null);

    // 7. CUSTODY & SCHEDULE TYPE
    const custodyMatch = this.extractCustodyType(normalized);
    registerField('custodyType', custodyMatch);

    const scheduleMatch = this.extractScheduleType(normalized);
    registerField('scheduleType', scheduleMatch);

    // 8. ASYMMETRIC / EVEN / ODD WEEKS CARE RULES
    const evenOddMatch = this.extractEvenOddWeeks(normalized);
    registerField('evenWeek', evenOddMatch.even);
    registerField('oddWeek', evenOddMatch.odd);

    // 9. HANDOVER DETAILS (Den, Čas, Místo)
    const handoverMatch = this.extractHandover(normalized, evenOddMatch);
    registerField('handoverDay', handoverMatch.day);
    registerField('handoverTime', handoverMatch.time);
    registerField('handoverStartTime', handoverMatch.startTime);
    registerField('handoverEndTime', handoverMatch.endTime);
    registerField('handoverLocation', handoverMatch.location);

    // 10. HOLIDAYS & VACATIONS (Prázdniny, Vánoce, Velikonoce, Léto)
    const holidaysMatch = this.extractHolidays(normalized);
    registerField('holidaysRule', holidaysMatch.general);
    registerField('christmasRule', holidaysMatch.christmas);
    registerField('easterRule', holidaysMatch.easter);
    registerField('summerRule', holidaysMatch.summer);

    // 11. FINANCIALS: REGULAR ALIMONY & ALIMONY DEBT
    const alimonyMatch = this.extractAlimony(normalized);
    registerField('alimonyAmount', alimonyMatch.amount);
    registerField('alimonyDueDate', alimonyMatch.dueDate);
    registerField('alimonyPaymentMethod', alimonyMatch.paymentMethod);
    registerField('alimonyRecipient', alimonyMatch.recipient);

    const alimonyDebtMatch = this.extractAlimonyDebt(normalized);
    registerField('alimonyDebtAmount', alimonyDebtMatch.amount);
    registerField('alimonyDebtPeriod', alimonyDebtMatch.period);
    registerField('alimonyDebtDueDate', alimonyDebtMatch.dueDate);

    // 12. INFORMATION & OTHER DUTIES
    const infoDutyMatch = this.extractInformationDuty(normalized);
    registerField('informationDuty', infoDutyMatch);

    const otherDutiesMatch = this.extractOtherDuties(normalized);
    registerField('otherDuties', otherDutiesMatch);

    // Metadata tally
    let totalFound = 0;
    let needsReviewCount = 0;
    let notFoundCount = 0;

    for (const k of Object.keys(fields)) {
      if (fields[k].status === 'VERIFIED') totalFound++;
      else if (fields[k].status === 'NEEDS_REVIEW') {
        needsReviewCount++;
        totalFound++;
      } else {
        notFoundCount++;
      }
    }

    return {
      sourceDocumentId,
      extractionMethod,
      rawText: raw,
      sentences: this.extractSentences(raw),
      caseNumber: fields.caseNumber.value,
      court: fields.court.value,
      judgmentDate: fields.judgmentDate.value,
      effectiveDate: fields.effectiveDate.value,
      participants: Array.isArray(fields.participants.value) ? fields.participants.value : [],
      childName: fields.childName.value,
      childBirthDate: fields.childBirthDate.value,
      custodyType: fields.custodyType.value,
      scheduleType: fields.scheduleType.value,
      evenWeek: fields.evenWeek.value,
      oddWeek: fields.oddWeek.value,
      handoverDay: fields.handoverDay.value,
      handoverTime: fields.handoverTime.value,
      handoverStartTime: fields.handoverStartTime.value,
      handoverEndTime: fields.handoverEndTime.value,
      handoverLocation: fields.handoverLocation.value,
      holidaysRule: fields.holidaysRule.value,
      christmasRule: fields.christmasRule.value,
      easterRule: fields.easterRule.value,
      summerRule: fields.summerRule.value,
      evenOddYearsRule: null,
      alimonyAmount: fields.alimonyAmount.value,
      alimonyDueDate: fields.alimonyDueDate.value,
      alimonyPaymentMethod: fields.alimonyPaymentMethod.value,
      alimonyRecipient: fields.alimonyRecipient?.value || null,
      alimonyDebtAmount: fields.alimonyDebtAmount?.value || null,
      alimonyDebtPeriod: fields.alimonyDebtPeriod?.value || null,
      alimonyDebtDueDate: fields.alimonyDebtDueDate?.value || null,
      informationDuty: fields.informationDuty?.value || null,
      otherDuties: fields.otherDuties.value,
      metadata: {
        totalFound,
        needsReviewCount,
        notFoundCount,
        fields
      }
    };
  }

  // ----------------------------------------------------
  // INDIVIDUAL FIELD EXTRACTION ENGINES
  // ----------------------------------------------------

  protected static extractCourt(text: string): ParseMatch<string> | null {
    const courtRegexes = [
      /(Okresní\s+soud\s+v\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+-\s+pobočka\s+v\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)?)/i,
      /(Okresní\s+soud\s+(?:Plzeň-město|Brno-město|Brno-venkov|Ostrava-město|Praha-[a-záčďéěíňóřšťúůýž]+))/i,
      /(Obvodní\s+soud\s+pro\s+Prahu\s+[0-9]+)/i,
      /(Městský\s+soud\s+v\s+(?:Praze|Brně|[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+))/i,
      /(Krajský\s+soud\s+v\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+-\s+pobočka\s+v\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)?)/i,
      /(Vrchní\s+soud\s+v\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)/i,
      /(Nejvyšší\s+soud(?:\s+České\s+republiky|\s+v\s+Brně)?)/i
    ];

    for (const r of courtRegexes) {
      const match = text.match(r);
      if (match && match[1]) {
        const val = match[1].trim().replace(/\s+/g, ' ');
        return {
          value: val,
          confidence: 0.95,
          sourceText: match[0]
        };
      }
    }
    return null;
  }

  protected static extractCaseNumber(text: string): ParseMatch<string> | null {
    // 1. Explicit prefixes: č. j., sp. zn., spisová značka
    const explicitRegex = /(?:č\.\s*j\.|sp\.\s*zn\.|spisová\s+značka:?)\s*([0-9]+\s*(?:P|Nc|P\s*a\s*Nc|C|Cd|Co)\s*[0-9]+\s*\/\s*[0-9]{2,4}(?:-[0-9]+)?)/i;
    const expMatch = text.match(explicitRegex);
    if (expMatch && expMatch[1]) {
      const cleaned = expMatch[1].replace(/\s+/g, ' ').trim();
      return {
        value: cleaned,
        confidence: 0.98,
        sourceText: expMatch[0]
      };
    }

    // 2. Generic boundary pattern: 12 P 45/2023 or 0 P 123/2024-56
    const genericRegex = /\b([0-9]+\s+(?:P|Nc|P\s*a\s*Nc|C|Cd|Co)\s+[0-9]+\s*\/\s*[0-9]{2,4}(?:-[0-9]+)?)\b/i;
    const genMatch = text.match(genericRegex);
    if (genMatch && genMatch[1]) {
      const cleaned = genMatch[1].replace(/\s+/g, ' ').trim();
      return {
        value: cleaned,
        confidence: 0.88,
        sourceText: genMatch[0]
      };
    }

    return null;
  }

}
