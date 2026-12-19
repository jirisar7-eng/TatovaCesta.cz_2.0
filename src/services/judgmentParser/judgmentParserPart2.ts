import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';

import { DeterministicJudgmentParserPart1 } from './judgmentParserPart1';
import { parseCareIntervals, daysFromIntervals, summarizeIntervals, CareInterval } from './judgmentOperative';

export class DeterministicJudgmentParserPart2 extends DeterministicJudgmentParserPart1 {
  protected static extractJudgmentDate(text: string): ParseMatch<string> | null {
    const DATE = String.raw`([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})`;
    const candidates: Array<{ re: RegExp; confidence: number }> = [
      // Podpisový blok na konci: „Pardubice 9. června 2026“ / „Pardubice dne 15. 08. 2024“
      { re: new RegExp(String.raw`(?:^|\n)\s*[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)?\s+(?:dne\s+)?${DATE}\s*(?:\n|$)`, 'gim'), confidence: 0.94 },
      { re: new RegExp(String.raw`(?:vyhlášeno\s+dne|rozsudek\s+ze\s+dne|rozhodnutí\s+ze\s+dne|ze\s+dne)\s+${DATE}`, 'gi'), confidence: 0.92 },
      // „dne“ jen když před ním není narozen/nar. (datum narození není datum rozsudku)
      { re: new RegExp(String.raw`(?<!nar(?:ozen[áéíóúý]?)?\.?\s)(?:^|\s)dne\s+${DATE}`, 'gi'), confidence: 0.85 },
    ];
    for (const { re, confidence } of candidates) {
      const matches = Array.from(text.matchAll(re));
      // Podpis je na konci dokumentu — bereme poslední shodu.
      for (let i = matches.length - 1; i >= 0; i--) {
        const m = matches[i];
        if (!m?.[1]) continue;
        const iso = this.normalizeCzechDate(m[1]);
        if (iso) return { value: iso, confidence, sourceText: m[0].trim() };
      }
    }
    return null;
  }

  protected static extractEffectiveDate(text: string): ParseMatch<string> | null {
    // Only extract if explicitly marked with legal force clause (doložka právní moci)
    const effectiveRegexes = [
      /(?:nabyl\s+právní\s+moci\s+dne|nabyl\s+PM\s+dne|doložka\s+právní\s+moci\s*[:\-–]?\s*dne)\s+([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})/i,
      /(?:právní\s+moc\s+nastala\s+dne)\s+([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})/i
    ];

    for (const r of effectiveRegexes) {
      const m = text.match(r);
      if (m && m[1]) {
        const iso = this.normalizeCzechDate(m[1]);
        if (iso) {
          return {
            value: iso,
            confidence: 0.95,
            sourceText: m[0]
          };
        }
      }
    }

    return null;
  }

  protected static extractParticipants(text: string) {
    return extractParticipantsImpl(text);
  }

  protected static extractChild(text: string): ParseMatch<{ name: string; birthDate: string | null }> | null {
    return extractChildImpl(text);
  }

  protected static extractCustodyType(text: string): ParseMatch<'SHARED' | 'JOINT' | 'SOLE_FATHER' | 'SOLE_MOTHER' | 'CUSTOM'> | null {
    return extractCustodyTypeImpl(text);
  }

  protected static extractScheduleType(text: string): ParseMatch<'EVEN_ODD_WEEKS' | 'WEEK_A_B' | 'EVERY_OTHER_WEEKEND' | 'CUSTOM' | 'STANDARD'> | null {
    return extractScheduleTypeImpl(text);
  }

  protected static extractEvenOddWeeks(text: string): {
    even: ParseMatch<{ days: string[]; summary: string; intervals: CareInterval[] }> | null;
    odd: ParseMatch<{ days: string[]; summary: string; intervals: CareInterval[] }> | null;
    startTime: string | null;
    endTime: string | null;
  } {
    let even: ParseMatch<{ days: string[]; summary: string; intervals: CareInterval[] }> | null = null;
    let odd: ParseMatch<{ days: string[]; summary: string; intervals: CareInterval[] }> | null = null;
    let startTime: string | null = null;
    let endTime: string | null = null;

    // Úsek výroku pro sudý týden končí začátkem lichého (a naopak);
    // konec úseku je konec výroku, ne první tečka — časy obsahují dvojtečky
    // a výrok pokračuje přes zalomení řádků.
    const paritySegment = (parity: 'sud' | 'lich'): string | null => {
      const marker = new RegExp(String.raw`\b${parity}[ýéáýchm]+\s+(?:kalendářní(?:ch|m)?\s+)?týdn\w*`, 'i');
      const m = text.match(marker);
      if (!m || m.index === undefined) return null;
      const rest = text.slice(m.index);
      const other = parity === 'sud' ? 'lich' : 'sud';
      const otherMatch = rest.slice(m[0].length).match(
        new RegExp(String.raw`\b${other}[ýéáýchm]+\s+(?:kalendářní(?:ch|m)?\s+)?týdn\w*`, 'i'),
      );
      const nextItem = rest.slice(m[0].length).match(/\s(?:I{1,3}|IV|V|VI{1,3}|IX|X{1,3})\.\s+(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/);
      let end = rest.length;
      if (otherMatch?.index !== undefined) end = Math.min(end, m[0].length + otherMatch.index);
      if (nextItem?.index !== undefined) end = Math.min(end, m[0].length + nextItem.index);
      return rest.slice(0, end);
    };

    const build = (segment: string | null) => {
      if (!segment) return null;
      const intervals = parseCareIntervals(segment);
      if (intervals.length === 0) return null;
      return {
        match: {
          value: { days: daysFromIntervals(intervals), summary: summarizeIntervals(intervals), intervals },
          confidence: 0.95,
          sourceText: segment.replace(/\s+/g, ' ').trim(),
        } as ParseMatch<{ days: string[]; summary: string; intervals: CareInterval[] }>,
        intervals,
      };
    };

    const evenBuilt = build(paritySegment('sud'));
    if (evenBuilt) {
      even = evenBuilt.match;
      startTime = evenBuilt.intervals[0].startTime;
      endTime = evenBuilt.intervals[evenBuilt.intervals.length - 1].endTime;
    }
    const oddBuilt = build(paritySegment('lich'));
    if (oddBuilt) {
      odd = oddBuilt.match;
      if (!startTime) startTime = oddBuilt.intervals[0].startTime;
      if (!endTime) endTime = oddBuilt.intervals[oddBuilt.intervals.length - 1].endTime;
    }

    // Střídání po celém týdnu 7/7 bez rozpisů dnů: celý týden u jednoho rodiče.
    if (!even && !odd && /(?:střídavě\s+po\s+týdnu|7\s*\/\s*7|v\s+každém\s+(?:lichém|sudém)\s+týdnu)/i.test(text)) {
      const allDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      const wholeWeek = (label: string) => ({
        value: {
          days: allDays,
          summary: 'Celý týden (7/7)',
          intervals: [{ startDay: 'MON', startTime: startTime || '17:00', endDay: 'SUN', endTime: endTime || '17:00' }],
        },
        confidence: 0.85,
        sourceText: label,
      });
      even = wholeWeek('sudý týden celý');
      odd = wholeWeek('lichý týden celý');
    }

    return { even, odd, startTime, endTime };
  }

}
