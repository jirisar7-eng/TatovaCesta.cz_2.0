import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';

import { DeterministicJudgmentParserPart3 } from './judgmentParserPart3';

export class DeterministicJudgmentParserPart4 extends DeterministicJudgmentParserPart3 {
  protected static extractAlimonyDebt(text: string): {
    amount: ParseMatch<number> | null;
    period: ParseMatch<string> | null;
    dueDate: ParseMatch<string> | null;
  } {
    let amount: ParseMatch<number> | null = null;
    let period: ParseMatch<string> | null = null;
    let dueDate: ParseMatch<string> | null = null;

    // Alimony Debt: "dlužné výživné za období od ... do ... ve výši 18 000 Kč" or "dlužné výživné ve výši 200 Kč za květen 2026"
    const debtRegexes = [
      /(?:dlužn[ée]\s+výživn[ée])(?:\s+za\s+období\s+(?:od\s+([0-9.\s]+)\s+do\s+([0-9.\s]+)|([^,.;\n]+)))?\s*(?:ve\s+výši\s+|činí\s+)?([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)/i,
      /(?:dlužn[ée]\s+výživn[ée]\s+(?:ve\s+výši\s+|činí\s+)?)([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)(?:\s+za\s+období\s+([^,.;\n]+)|\s+za\s+([a-záčďéěíňóřšťúůýž\s0-9]+))?/i
    ];

    for (const r of debtRegexes) {
      const m = text.match(r);
      if (m) {
        const numStr = m[4] || m[1];
        if (numStr) {
          const num = this.normalizeAmount(numStr);
          if (num && num > 0) {
            amount = {
              value: num,
              confidence: 0.95,
              sourceText: m[0]
            };

            const rawPeriod = (m[1] && m[2]) ? `od ${m[1].trim()} do ${m[2].trim()}` : (m[3] || '').trim();
            if (rawPeriod) {
              period = {
                value: rawPeriod,
                confidence: 0.9,
                sourceText: rawPeriod
              };
            }
            break;
          }
        }
      }
    }

    // Repayment term / due date for debt: e.g. "ve lhátě do 31. 12. 2024" or "do 1 měsíce od právní moci"
    const debtLines = text.split('\n').filter(l => /dlužn[ée]\s+výživn[ée]/i.test(l));
    const debtScope = debtLines.length > 0 ? debtLines.join(' ') : text;

    // Scan after the debt amount / period for repayment deadline
    const debtDateMatch = debtScope.match(/(?:uhradit|zaplatit|splatit|splatn[ée]|uhradit\s+ve\s+lhátě|ve\s+lhátě)\s+(?:do|nejpozději\s+do)\s+([0-9]{1,2}\.\s*[0-9]{1,2}\.\s*[0-9]{4})/i);
    if (debtDateMatch && debtDateMatch[1]) {
      const iso = this.normalizeCzechDate(debtDateMatch[1]);
      if (iso) {
        dueDate = {
          value: iso,
          confidence: 0.95,
          sourceText: debtDateMatch[0]
        };
      }
    } else {
      const termMatch = debtScope.match(/(?:zaplatit\s+do|splatné\s+do|ve\s+lhátě\s+do|uhradit\s+do)\s+([0-9]+\s+(?:měsíců|měsíce|dnů))\s+od\s+právní\s+moci/i);
      if (termMatch && termMatch[1]) {
        dueDate = {
          value: `do ${termMatch[1]} od právní moci`,
          confidence: 0.9,
          sourceText: termMatch[0]
        };
      }
    }

    return { amount, period, dueDate };
  }

  protected static extractInformationDuty(text: string): ParseMatch<string> | null {
    const infoMatch = text.match(/(?:informační\s+povinnost|rodiče\s+jsou\s+povinni\s+se\s+(?:vzájemně\s+)?informovat|povinnost\s+informovat)[^.;\n]+(?:[.;][^.;\n]+)?/i);
    if (infoMatch) {
      return {
        value: infoMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.9,
        sourceText: infoMatch[0]
      };
    }
    return null;
  }

  protected static extractOtherDuties(text: string): ParseMatch<string> | null {
    const dutiesMatch = text.match(/(?:mimořádn[éí]\s+výdaj\w*|lékařsk[éí]\s+zpráv\w*|kroužk\w*|cestovní\s+doklad\w*)[^.;\n]+/i);
    if (dutiesMatch) {
      return {
        value: dutiesMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.85,
        sourceText: dutiesMatch[0]
      };
    }
    return null;
  }
}
