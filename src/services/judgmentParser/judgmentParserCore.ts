import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';

export class DeterministicJudgmentParserCore {
  protected static extractJudgmentDate(...args: any[]): any { throw new Error("extractJudgmentDate is implemented in a subclass part"); }
  protected static extractEffectiveDate(...args: any[]): any { throw new Error("extractEffectiveDate is implemented in a subclass part"); }
  protected static extractParticipants(...args: any[]): any { throw new Error("extractParticipants is implemented in a subclass part"); }
  protected static extractChild(...args: any[]): any { throw new Error("extractChild is implemented in a subclass part"); }
  protected static extractCustodyType(...args: any[]): any { throw new Error("extractCustodyType is implemented in a subclass part"); }
  protected static extractScheduleType(...args: any[]): any { throw new Error("extractScheduleType is implemented in a subclass part"); }
  protected static extractEvenOddWeeks(...args: any[]): any { throw new Error("extractEvenOddWeeks is implemented in a subclass part"); }
  protected static extractHandover(...args: any[]): any { throw new Error("extractHandover is implemented in a subclass part"); }
  protected static extractHolidays(...args: any[]): any { throw new Error("extractHolidays is implemented in a subclass part"); }
  protected static extractAlimony(...args: any[]): any { throw new Error("extractAlimony is implemented in a subclass part"); }
  protected static extractAlimonyDebt(...args: any[]): any { throw new Error("extractAlimonyDebt is implemented in a subclass part"); }
  protected static extractInformationDuty(...args: any[]): any { throw new Error("extractInformationDuty is implemented in a subclass part"); }
  protected static extractOtherDuties(...args: any[]): any { throw new Error("extractOtherDuties is implemented in a subclass part"); }
  /**
   * Sentence-level segmenter and classifier for legal judgment texts
   */
  public static extractSentences(text: string): JudgmentSentenceData[] {
    if (!text || !text.trim()) return [];

    const lines = text.replace(/\r\n/g, '\n').split('\n');
    const sentences: JudgmentSentenceData[] = [];
    let sentenceIndex = 1;
    let paragraphNumber = 1;
    let pageNumber = 1;
    let currentSection: 'HEADER' | 'VYROK' | 'ODUVODNENI' | 'POUCENI' | 'PARTICIPANTS' = 'HEADER';

    let currentParagraphText = '';

    const processParagraph = (paraText: string) => {
      if (!paraText.trim()) return;

      const trimmedPara = paraText.trim();

      // Check section transitions
      if (/\b(?:ODŮVODNĚNÍ|Odůvodnění|O d ů v o d n ě n í)\b/i.test(trimmedPara)) {
        currentSection = 'ODUVODNENI';
      } else if (/\b(?:POUČENÍ|Poučení|P o u č e n í)\b/i.test(trimmedPara)) {
        currentSection = 'POUCENI';
      } else if (/\b(?:ÚČASTNÍCI|Účastníci|za účasti|ve věci péče|matka:|otec:)\b/i.test(trimmedPara) && currentSection === 'HEADER') {
        currentSection = 'PARTICIPANTS';
      } else if (/\b(?:ROZSUDEK|USNESENÍ|PŘEDBĚŽNÉ OPATŘENÍ|rozhodl takto:|soud schvaluje tuto dohodu:|svěřuje se|I\.|A\.)\b/i.test(trimmedPara) && (currentSection === 'HEADER' || currentSection === 'PARTICIPANTS')) {
        currentSection = 'VYROK';
      }

      // Sentence splitting regex for Czech text
      const rawSentences = trimmedPara.match(/[^.!?\n]+[.!?]+(?:\s+|$)|[^.!?\n]+(?:\s+|$)/g) || [trimmedPara];

      for (const rawSentence of rawSentences) {
        const cleanSentence = rawSentence.trim().replace(/\s+/g, ' ');
        if (cleanSentence.length > 0) {
          sentences.push({
            sentenceIndex: sentenceIndex++,
            pageNumber,
            paragraphNumber,
            section: currentSection,
            text: cleanSentence,
            confidence: 1.0,
            source: 'LOCAL_PDF'
          });
        }
      }
      paragraphNumber++;
    };

    for (const line of lines) {
      const pageMarkerMatch = line.match(/(?:---|Strana|Page)\s*(\d+)/i);
      if (pageMarkerMatch && pageMarkerMatch[1]) {
        pageNumber = parseInt(pageMarkerMatch[1], 10) || pageNumber;
      }

      if (line.trim() === '') {
        if (currentParagraphText) {
          processParagraph(currentParagraphText);
          currentParagraphText = '';
        }
      } else {
        currentParagraphText += (currentParagraphText ? ' ' : '') + line.trim();
      }
    }

    if (currentParagraphText) {
      processParagraph(currentParagraphText);
    }

    return sentences;
  }
  /**
   * Normalizes Czech date string (e.g. "15. května 2024", "15. 5. 2024", "15.05.2024") to ISO YYYY-MM-DD
   */
  public static normalizeCzechDate(rawDate: string): string | null {
    if (!rawDate) return null;
    const trimmed = rawDate.trim().replace(/\s+/g, ' ');

    const monthMap: Record<string, string> = {
      'ledna': '01', 'leden': '01', 'lednu': '01',
      'února': '02', 'únor': '02', 'únoru': '02',
      'března': '03', 'březen': '03', 'březnu': '03',
      'dubna': '04', 'duben': '04', 'dubnu': '04',
      'května': '05', 'květen': '05', 'květnu': '05',
      'června': '06', 'červen': '06', 'červnu': '06',
      'července': '07', 'červenec': '07', 'červenci': '07',
      'srpna': '08', 'srpen': '08', 'srpnu': '08',
      'září': '09',
      'října': '10', 'říjen': '10', 'říjnu': '10',
      'listopadu': '11', 'listopad': '11',
      'prosince': '12', 'prosinec': '12', 'prosinci': '12'
    };

    // 1. Numeric format: DD. MM. YYYY or DD.MM.YYYY
    const numMatch = trimmed.match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
    if (numMatch) {
      const day = numMatch[1].padStart(2, '0');
      const month = numMatch[2].padStart(2, '0');
      const year = numMatch[3];
      const mNum = parseInt(month, 10);
      const dNum = parseInt(day, 10);
      if (mNum >= 1 && mNum <= 12 && dNum >= 1 && dNum <= 31) {
        return `${year}-${month}-${day}`;
      }
    }

    // 2. Word format: DD. [měsíc] YYYY
    const wordMatch = trimmed.match(/(\d{1,2})\.\s*([a-záčďéěíňóřšťúůýž]+)\s*(\d{4})/i);
    if (wordMatch) {
      const day = wordMatch[1].padStart(2, '0');
      const monthWord = wordMatch[2].toLowerCase();
      const year = wordMatch[3];
      const month = monthMap[monthWord];
      if (month) {
        return `${year}-${month}-${day}`;
      }
    }

    return null;
  }

  /**
   * Normalizes Czech currency amount strings ("1 500 Kč", "1.500 Kč", "1500,- Kč", "4 500,00 Kč") to number
   */
  public static normalizeAmount(rawAmount: string | number): number | null {
    if (rawAmount === null || rawAmount === undefined) return null;
    if (typeof rawAmount === 'number') {
      return isNaN(rawAmount) ? null : Math.round(rawAmount * 100) / 100;
    }
    const str = String(rawAmount).trim().replace(/\s+/g, '').replace(/Kč|CZK|,-/gi, '');
    let clean = str;
    if (clean.includes(',') && !clean.includes('.')) {
      clean = clean.replace(',', '.');
    } else if (clean.includes('.') && clean.includes(',')) {
      // E.g. 1.500,00 -> remove thousand dot, convert comma to dot
      clean = clean.replace(/\./g, '').replace(',', '.');
    } else if (clean.match(/\.\d{3}$/)) {
      // E.g. 1.500 -> 1500
      clean = clean.replace('.', '');
    }
    const num = parseFloat(clean.replace(/[^0-9.-]/g, ''));
    return isNaN(num) ? null : Math.round(num * 100) / 100;
  }

}
