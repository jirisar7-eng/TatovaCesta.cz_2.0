import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';
import { splitJudgmentSections, parseOperativeItems } from './judgmentOperative';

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

    // Sekce rozsudku: hlavička a výrok jsou autorita. Odůvodnění obsahuje
    // návrhy rodičů a staré dohody — údaje o péči/výživném se z něj nečtou.
    // Dohoda bez výroku/odůvodnění se čte celá.
    const sections = splitJudgmentSections(normalized);
    const headerText = sections.header.trim().length >= 30 ? sections.header : normalized;
    // Výrok se čte jako souvislý text: zalomení řádků z PDF nesmí
    // useknout větu uprostřed („1 x denně zaslat / informativní zprávu“).
    const operativeText = (sections.hasOperative ? sections.operative : normalized)
      .replace(/\s*\n\s*/g, ' ');
    const operativeItems = parseOperativeItems(sections.operative);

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

    // 1. COURT (Soud) — z hlavičky, ne z poučení o odvolacím soudu
    const courtMatch = this.extractCourt(headerText) || this.extractCourt(normalized);
    registerField('court', courtMatch);

    // 2. CASE NUMBER (Spisová značka) + všechny značky z hlavičky
    const caseNumberMatch = this.extractCaseNumber(headerText) || this.extractCaseNumber(normalized);
    registerField('caseNumber', caseNumberMatch);
    const caseNumbers = this.extractCaseNumbers(headerText);
    registerField('caseNumbers', caseNumbers.length > 0
      ? { value: caseNumbers, confidence: 0.95, sourceText: caseNumbers.join('; ') }
      : null, []);

    // Soudce / samosoudkyně z hlavičky
    registerField('judge', this.extractJudge(headerText));

    // 3. DECISION DATE (Datum rozhodnutí) — podpisový blok, nikdy datum narození
    const judgmentDateMatch = this.extractJudgmentDate(normalized);
    registerField('judgmentDate', judgmentDateMatch);

    // 4. EFFECTIVE DATE (Právní moc) - NEVER guess! Only if explicitly in text
    const effectiveDateMatch = this.extractEffectiveDate(normalized);
    registerField('effectiveDate', effectiveDateMatch, null, 'NOT_FOUND');

    // 5. PARTICIPANTS (Účastníci: Otec, Matka, OSPOD)
    const participantsMatch = this.extractParticipants(headerText);
    registerField('participants', participantsMatch
      ? { value: participantsMatch.value.participants, confidence: participantsMatch.confidence, sourceText: participantsMatch.sourceText }
      : null, []);
    registerField('motherName', participantsMatch?.value.motherName
      ? { value: participantsMatch.value.motherName, confidence: participantsMatch.confidence, sourceText: participantsMatch.sourceText } : null);
    registerField('fatherName', participantsMatch?.value.fatherName
      ? { value: participantsMatch.value.fatherName, confidence: participantsMatch.confidence, sourceText: participantsMatch.sourceText } : null);
    registerField('guardian', participantsMatch?.value.guardian
      ? { value: participantsMatch.value.guardian, confidence: participantsMatch.confidence, sourceText: participantsMatch.sourceText } : null);

    // 6. CHILD (Nezletilé dítě a datum narození) — hlavička, záloha celý text
    const childMatch = this.extractChild(headerText) || this.extractChild(normalized);
    registerField('childName', childMatch ? { value: childMatch.value.name, confidence: childMatch.confidence, sourceText: childMatch.sourceText } : null);
    registerField('childBirthDate', childMatch && childMatch.value.birthDate ? { value: childMatch.value.birthDate, confidence: childMatch.confidence, sourceText: childMatch.sourceText } : null);

    // 7. CUSTODY & SCHEDULE TYPE — jen výrok
    const custodyMatch = this.extractCustodyType(operativeText);
    registerField('custodyType', custodyMatch);
    registerField('custodyDetail', custodyMatch
      ? { value: custodyMatch.sourceText, confidence: custodyMatch.confidence, sourceText: custodyMatch.sourceText } : null);

    const scheduleMatch = this.extractScheduleType(operativeText);
    registerField('scheduleType', scheduleMatch);

    // 8. ASYMMETRIC / EVEN / ODD WEEKS CARE RULES — jen výrok
    const evenOddMatch = this.extractEvenOddWeeks(operativeText);
    registerField('evenWeek', evenOddMatch.even);
    registerField('oddWeek', evenOddMatch.odd);

    // 9. HANDOVER DETAILS (Den, Čas, Místo) — jen výrok
    const handoverMatch = this.extractHandover(operativeText, evenOddMatch);
    registerField('handoverDay', handoverMatch.day);
    registerField('handoverTime', handoverMatch.time);
    registerField('handoverStartTime', handoverMatch.startTime);
    registerField('handoverEndTime', handoverMatch.endTime);
    registerField('handoverLocation', handoverMatch.location);

    // 10. HOLIDAYS & VACATIONS (Prázdniny, Vánoce, Velikonoce, Léto) — jen výrok
    const holidaysMatch = this.extractHolidays(operativeText);
    registerField('holidaysRule', holidaysMatch.general);
    registerField('christmasRule', holidaysMatch.christmas);
    registerField('easterRule', holidaysMatch.easter);
    registerField('summerRule', holidaysMatch.summer);

    // 11. FINANCIALS: REGULAR ALIMONY & ALIMONY DEBT — jen výrok
    const alimonyMatch = this.extractAlimony(operativeText);
    registerField('alimonyAmount', alimonyMatch.amount);
    registerField('alimonyDueDate', alimonyMatch.dueDate);
    registerField('alimonyPaymentMethod', alimonyMatch.paymentMethod);
    registerField('alimonyRecipient', alimonyMatch.recipient);
    registerField('alimonyPayer', alimonyMatch.payer);
    registerField('alimonyStart', alimonyMatch.start);

    const alimonyDebtMatch = this.extractAlimonyDebt(operativeText);
    registerField('alimonyDebtAmount', alimonyDebtMatch.amount);
    registerField('alimonyDebtPeriod', alimonyDebtMatch.period);
    registerField('alimonyDebtDueDate', alimonyDebtMatch.dueDate);

    // 12. INFORMATION & OTHER DUTIES — jen výrok
    const infoDutyMatch = this.extractInformationDuty(operativeText);
    registerField('informationDuty', infoDutyMatch);

    const otherDutiesMatch = this.extractOtherDuties(operativeText);
    registerField('otherDuties', otherDutiesMatch);

    // 13. Celý výrok a zbývající výroky (předběžná vykonatelnost, náklady, odvolání)
    const operativePartText = operativeItems.length > 0
      ? operativeItems.map((item) => `${item.label}. ${item.text}`).join('\n')
      : null;
    registerField('operativePart', operativePartText
      ? { value: operativePartText, confidence: 0.98, sourceText: operativePartText.slice(0, 200) } : null);
    registerField('operativeItems', operativeItems.length > 0
      ? { value: operativeItems, confidence: 0.98, sourceText: operativeItems.map((i) => i.label).join(', ') } : null, []);

    const enforceabilityItem = operativeItems.find((i) => /předběžn[áé]\s+vykonatelnost/i.test(i.text));
    registerField('preliminaryEnforceability', enforceabilityItem
      ? { value: enforceabilityItem.text, confidence: 0.95, sourceText: enforceabilityItem.text } : null);
    const costsItem = operativeItems.find((i) => /náklad[ůy]\s+řízení/i.test(i.text));
    registerField('costsRule', costsItem
      ? { value: costsItem.text, confidence: 0.95, sourceText: costsItem.text } : null);
    const appealMatch = sections.pouceni.replace(/\s+/g, ' ').match(/Proti tomuto rozsudku lze podat odvolání[^.]+\./i);
    registerField('appealInfo', appealMatch
      ? { value: appealMatch[0].trim(), confidence: 0.95, sourceText: appealMatch[0].trim() } : null);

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
      caseNumbers: Array.isArray(fields.caseNumbers.value) ? fields.caseNumbers.value : [],
      court: fields.court.value,
      judge: fields.judge.value,
      judgmentDate: fields.judgmentDate.value,
      effectiveDate: fields.effectiveDate.value,
      participants: Array.isArray(fields.participants.value) ? fields.participants.value : [],
      motherName: fields.motherName.value,
      fatherName: fields.fatherName.value,
      guardian: fields.guardian.value,
      childName: fields.childName.value,
      childBirthDate: fields.childBirthDate.value,
      custodyType: fields.custodyType.value,
      custodyDetail: fields.custodyDetail.value,
      scheduleType: fields.scheduleType.value,
      evenWeek: fields.evenWeek.value,
      oddWeek: fields.oddWeek.value,
      operativePart: fields.operativePart.value,
      operativeItems: Array.isArray(fields.operativeItems.value) ? fields.operativeItems.value : [],
      preliminaryEnforceability: fields.preliminaryEnforceability.value,
      costsRule: fields.costsRule.value,
      appealInfo: fields.appealInfo.value,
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
      alimonyPayer: fields.alimonyPayer?.value || null,
      alimonyStart: fields.alimonyStart?.value || null,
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

  /** Všechny spisové značky z hlavičky (spojená řízení jich mají víc). */
  protected static extractCaseNumbers(text: string): string[] {
    const found: string[] = [];
    const re = /\b([0-9]+\s+(?:P\s+a\s+Nc|Nc|P|C|Cd|Co)\s+[0-9]+\s*\/\s*[0-9]{2,4}(?:-[0-9]+)?)\b/gi;
    for (const m of text.matchAll(re)) {
      const cleaned = m[1].replace(/\s+/g, ' ').trim();
      if (!found.includes(cleaned)) found.push(cleaned);
    }
    return found;
  }

  protected static extractJudge(text: string): ParseMatch<string> | null {
    const m = text.match(
      /(?:samosoudkyní|samosoudcem|předsedkyní senátu|předsedou senátu|soudkyní|soudcem)\s+((?:JUDr\.|Mgr\.|Ing\.)?\s*[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)/i,
    );
    if (m?.[1]) {
      return { value: m[1].trim().replace(/\s+/g, ' '), confidence: 0.92, sourceText: m[0] };
    }
    return null;
  }

}
