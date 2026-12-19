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

    // „Dlužné výživné za měsíc květen 2026 ve výši 200 Kč … uhradit k rukám
    // matky do 1 měsíce od právní moci“ / „za období od … do … ve výši …“
    const debtMatch = text.match(
      /dlužn[ée]\s+výživn[ée]\s+(?:za\s+(?:měsíc\s+)?(.{0,80}?))?\s*ve\s+výši\s+([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)/i,
    ) || text.match(
      /dlužn[ée]\s+výživn[ée]\s+(?:ve\s+výši\s+|činí\s+)?([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)(?:\s+za\s+(?:období\s+|měsíc\s+)?([^,.;\n]+))?/i,
    );

    if (debtMatch) {
      const hasPeriodFirst = debtMatch.length > 2 && /ve\s+výši/i.test(debtMatch[0]) && debtMatch[2] !== undefined && /[0-9]/.test(debtMatch[2]);
      const numStr = hasPeriodFirst ? debtMatch[2] : debtMatch[1];
      const rawPeriod = (hasPeriodFirst ? debtMatch[1] : debtMatch[2] || '').trim().replace(/\s+/g, ' ');
      const num = numStr ? this.normalizeAmount(numStr) : null;
      if (num && num > 0) {
        amount = { value: num, confidence: 0.96, sourceText: debtMatch[0].trim() };
        if (rawPeriod && !/^ve\s+výši/i.test(rawPeriod)) {
          period = {
            value: rawPeriod.replace(/^období\s+/i, ''),
            confidence: 0.92,
            sourceText: rawPeriod,
          };
        }
      }
    }

    // Lhůta doplacení v úseku od „dlužné výživné“ do konce výroku.
    const debtIndex = text.search(/dlužn[ée]\s+výživn[ée]/i);
    const debtScope = debtIndex === -1 ? text : text.slice(debtIndex, debtIndex + 500);

    const termMatch = debtScope.match(
      /do\s+([0-9]+\s+(?:měsíců|měsíce|měsíc|dnů|dne|týdnů|týdne))\s+od\s+právní\s+moci[^.;\n]*/i,
    );
    if (termMatch) {
      dueDate = {
        value: termMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.94,
        sourceText: termMatch[0].trim(),
      };
    } else {
      const dateMatch = debtScope.match(
        /(?:uhradit|zaplatit|splatit|splatn[ée])[^.;\n]{0,60}?(?:do|nejpozději\s+do)\s+([0-9]{1,2}\.\s*[0-9]{1,2}\.\s*[0-9]{4})/i,
      );
      if (dateMatch?.[1]) {
        const iso = this.normalizeCzechDate(dateMatch[1]);
        if (iso) dueDate = { value: iso, confidence: 0.95, sourceText: dateMatch[0].trim() };
      }
    }

    return { amount, period, dueDate };
  }

  protected static extractInformationDuty(text: string): ParseMatch<string> | null {
    const patterns = [
      // „Matka a otec jsou povinni v době, kdy pečují o nezletilého 1 x denně
      // zaslat informativní zprávu o nezletilém druhému rodiči.“
      /(?:matka\s+a\s+otec|rodiče|otec\s+a\s+matka)\s+jsou\s+povinni[^.;\n]*informativní\s+zprávu[^.;\n]*/i,
      /(?:informační\s+povinnost|rodiče\s+jsou\s+povinni\s+se\s+(?:vzájemně\s+)?informovat|povinnost\s+informovat)[^.;\n]+(?:[.;][^.;\n]+)?/i,
      /[^.;\n]*informativní\s+zprávu[^.;\n]*/i,
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m) {
        const value = m[0].trim().replace(/\s+/g, ' ');
        return { value, confidence: 0.94, sourceText: value };
      }
    }
    return null;
  }

  protected static extractOtherDuties(text: string): ParseMatch<string> | null {
    const dutiesMatch = text.match(/(?:mimořádn[éí]\s+výdaj\w*|lékařsk[éí]\s+zpráv\w*|kroužk\w*|cestovní\s+doklad\w*)[^.;\n]+/i);
    if (dutiesMatch) {
      return {
        value: dutiesMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.85,
        sourceText: dutiesMatch[0],
      };
    }
    return null;
  }
}
