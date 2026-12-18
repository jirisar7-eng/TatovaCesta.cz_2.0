import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';

import { DeterministicJudgmentParserPart1 } from './judgmentParserPart1';

export class DeterministicJudgmentParserPart2 extends DeterministicJudgmentParserPart1 {
  protected static extractJudgmentDate(text: string): ParseMatch<string> | null {
    const dateRegexes = [
      /(?:dne|ze\s+dne|vyhlášeno\s+dne|v\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+\s+dne)\s+([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})/i,
      /(?:rozsudek\s+ze\s+dne)\s+([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})/i
    ];

    for (const r of dateRegexes) {
      const m = text.match(r);
      if (m && m[1]) {
        const iso = this.normalizeCzechDate(m[1]);
        if (iso) {
          return {
            value: iso,
            confidence: 0.92,
            sourceText: m[0]
          };
        }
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

  protected static extractParticipants(text: string): ParseMatch<string[]> | null {
    return extractParticipantsImpl(text);
  }

  protected static extractChild(text: string): ParseMatch<{ name: string; birthDate: string | null }> | null {
    const childRegexes = [
      /(?:nezl\.|nezletil(?:ého|ou|ý|á|é)?:?|péče\s+o\s+nezletil(?:ého|ou|é)?)\s+([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)*)(?:[,\s]+nar(?:ozen[a-y]?)?(?:\s+dne)?\.?\s*([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4}))?/gi,
      /(?:zastupující\s+nezl\.|ve\s+věci\s+nezl\.)\s+([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)*)/gi
    ];

    const invalidNames = ['dítě', 'dítěte', 'rodiče', 'rodičů', 'obou', 'všech', 'syna', 'dceru', 'nezletilého', 'nezletilou', 'nezletilé'];

    for (const r of childRegexes) {
    return extractChildImpl(text);
  }

  protected static extractCustodyType(text: string): ParseMatch<'SHARED' | 'SOLE_FATHER' | 'SOLE_MOTHER' | 'CUSTOM'> | null {
    return extractCustodyTypeImpl(text);
  }

  protected static extractScheduleType(text: string): ParseMatch<'EVEN_ODD_WEEKS' | 'WEEK_A_B' | 'EVERY_OTHER_WEEKEND' | 'CUSTOM' | 'STANDARD'> | null {
    return extractScheduleTypeImpl(text);
  }

  protected static parseDaysAndTimesFromSection(sectionText: string): { days: string[]; summary: string; start: string | null; end: string | null } {
    const days: string[] = [];
    const dayMap: Array<{ regex: RegExp; code: string; label: string }> = [
      { regex: /pondělí|po\b/i, code: 'MON', label: 'Pondělí' },
      { regex: /úterý|út\b/i, code: 'TUE', label: 'Úterý' },
      { regex: /střed[au]|st\b/i, code: 'WED', label: 'Středa' },
      { regex: /čtvrtek|čt\b/i, code: 'THU', label: 'Čtvrtek' },
      { regex: /pátek|pá\b/i, code: 'FRI', label: 'Pátek' },
      { regex: /sobot[au]|so\b/i, code: 'SAT', label: 'Sobota' },
      { regex: /neděl[ei]|ne\b/i, code: 'SUN', label: 'Neděle' }
    ];

    const foundLabels: string[] = [];
    for (const d of dayMap) {
      if (d.regex.test(sectionText)) {
        if (!days.includes(d.code)) {
          days.push(d.code);
          foundLabels.push(d.label);
        }
      }
    }

    // Time regex: od 08:45 do 15:30 or od 8:00 do 18:00
    const timeMatch = sectionText.match(/od\s*(\d{1,2}[:.]\d{2})\s*(?:hodin|hod\.)?\s*do\s*(\d{1,2}[:.]\d{2})\s*(?:hodin|hod\.)?/i);
    let start: string | null = null;
    let end: string | null = null;

    if (timeMatch) {
      start = timeMatch[1].replace('.', ':').padStart(5, '0');
      end = timeMatch[2].replace('.', ':').padStart(5, '0');
    }

    let summary = foundLabels.join(', ');
    if (start && end) {
      summary += ` ${start}-${end}`;
    }

    return { days, summary, start, end };
  }

  protected static extractEvenOddWeeks(text: string): {
    even: ParseMatch<{ days: string[]; summary: string }> | null;
    odd: ParseMatch<{ days: string[]; summary: string }> | null;
    startTime: string | null;
    endTime: string | null;
  } {
    let even: ParseMatch<{ days: string[]; summary: string }> | null = null;
    let odd: ParseMatch<{ days: string[]; summary: string }> | null = null;
    let startTime: string | null = null;
    let endTime: string | null = null;

    // Search for even week specification
    const evenMatch = text.match(/(?:v\s+sud[eé]m\s+t[yý]dnu|sud[eé]\s+t[yý]dny?|sud[ýé]\s+kalendářní\s+týden)[^.;\n]+(?:od[^.;\n]+do[^.;\n]+)?/i);
    if (evenMatch) {
      const parsed = this.parseDaysAndTimesFromSection(evenMatch[0]);
      if (parsed.days.length > 0) {
        even = {
          value: { days: parsed.days, summary: parsed.summary },
          confidence: 0.92,
          sourceText: evenMatch[0]
        };
        if (parsed.start) startTime = parsed.start;
        if (parsed.end) endTime = parsed.end;
      }
    }

    // Search for odd week specification
    const oddMatch = text.match(/(?:v\s+lich[eé]m\s+t[yý]dnu|lich[eé]\s+t[yý]dny?|lich[ýé]\s+kalendářní\s+týden)[^.;\n]+(?:od[^.;\n]+do[^.;\n]+)?/i);
    if (oddMatch) {
      const parsed = this.parseDaysAndTimesFromSection(oddMatch[0]);
      if (parsed.days.length > 0) {
        odd = {
          value: { days: parsed.days, summary: parsed.summary },
          confidence: 0.92,
          sourceText: oddMatch[0]
        };
        if (!startTime && parsed.start) startTime = parsed.start;
        if (!endTime && parsed.end) endTime = parsed.end;
      }
    }

    // Fallback for full 7/7 alternating without explicit even/odd day breakdown:
    if (!even && !odd && /(?:střídavě\s+po\s+týdnu|7\s*\/\s*7)/i.test(text)) {
      const allDays = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
      even = {
        value: { days: allDays, summary: 'Celý týden (7/7)' },
        confidence: 0.85,
        sourceText: 'střídavě po týdnu'
      };
      odd = {
        value: { days: allDays, summary: 'Celý týden (7/7)' },
        confidence: 0.85,
        sourceText: 'střídavě po týdnu'
      };
    }

    return { even, odd, startTime, endTime };
  }

}
