import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from '../judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { extractParticipantsImpl, extractChildImpl, extractCustodyTypeImpl, extractScheduleTypeImpl } from '../judgmentParserExtract';

import { DeterministicJudgmentParserPart2 } from './judgmentParserPart2';

export class DeterministicJudgmentParserPart3 extends DeterministicJudgmentParserPart2 {
  protected static extractHandover(
    text: string,
    evenOdd: { even: any; odd: any; startTime: string | null; endTime: string | null }
  ): {
    day: ParseMatch<string> | null;
    time: ParseMatch<string> | null;
    startTime: ParseMatch<string> | null;
    endTime: ParseMatch<string> | null;
    location: ParseMatch<string> | null;
  } {
    let day: ParseMatch<string> | null = null;
    let time: ParseMatch<string> | null = null;
    let startTime: ParseMatch<string> | null = null;
    let endTime: ParseMatch<string> | null = null;
    let location: ParseMatch<string> | null = null;

    // Day of handover
    const dayMatch = text.match(/(?:každé\s+|vždy\s+v\s+|předání\s+v\s+)(pondělí|úterý|středu|čtvrtek|pátek|sobotu|neděli)/i);
    if (dayMatch && dayMatch[1]) {
      const d = dayMatch[1].toLowerCase();
      const cap = d.charAt(0).toUpperCase() + d.slice(1);
      day = {
        value: cap,
        confidence: 0.9,
        sourceText: dayMatch[0]
      };
    } else if (evenOdd.even?.value?.days?.length > 0) {
      // First day of even week
      const first = evenOdd.even.value.days[0];
      const map: Record<string, string> = { MON: 'Pondělí', TUE: 'Úterý', WED: 'Středa', THU: 'Čtvrtek', FRI: 'Pátek', SAT: 'Sobota', SUN: 'Neděle' };
      day = {
        value: map[first] || 'Pondělí',
        confidence: 0.85,
        sourceText: evenOdd.even.sourceText
      };
    }

    // Handover Start & End Times
    if (evenOdd.startTime) {
      startTime = {
        value: evenOdd.startTime,
        confidence: 0.95,
        sourceText: `čas od ${evenOdd.startTime}`
      };
      time = {
        value: evenOdd.startTime,
        confidence: 0.95,
        sourceText: `čas od ${evenOdd.startTime}`
      };
    }
    if (evenOdd.endTime) {
      endTime = {
        value: evenOdd.endTime,
        confidence: 0.95,
        sourceText: `čas do ${evenOdd.endTime}`
      };
    }

    if (!time) {
      const genericTimeMatch = text.match(/(?:v\s*|od\s*)(\d{1,2}[:.]\d{2})\s*(?:hodin|hod\.)/i);
      if (genericTimeMatch && genericTimeMatch[1]) {
        const t = genericTimeMatch[1].replace('.', ':').padStart(5, '0');
        time = {
          value: t,
          confidence: 0.85,
          sourceText: genericTimeMatch[0]
        };
        startTime = time;
      }
    }

    // Location
    const locRegexes = [
      /(?:předání\s+(?:dítěte|nezletilého)?\s*(?:se\s+uskuteční|proběhne)?\s*(?:v|ve|u)\s+)([^,.;\n]+)/i,
      /(?:v\s+místě\s+bydliště\s+(?:matky|otce|dítěte))/i,
      /(?:v\s+předškolním\s+zařízení|ve\s+škole|v\s+MŠ|v\s+ZŠ)/i
    ];

    for (const r of locRegexes) {
      const m = text.match(r);
      if (m) {
        const val = (m[1] ? m[1] : m[0]).trim().replace(/\s+/g, ' ');
        location = {
          value: val,
          confidence: 0.88,
          sourceText: m[0]
        };
        break;
      }
    }

    return { day, time, startTime, endTime, location };
  }

  protected static extractHolidays(text: string): {
    general: ParseMatch<string> | null;
    christmas: ParseMatch<string> | null;
    easter: ParseMatch<string> | null;
    summer: ParseMatch<string> | null;
  } {
    let general: ParseMatch<string> | null = null;
    let christmas: ParseMatch<string> | null = null;
    let easter: ParseMatch<string> | null = null;
    let summer: ParseMatch<string> | null = null;

    // Summer holidays
    const summerMatch = text.match(/(?:letní\s+prázdnin\w*|během\s+letních\s+prázdnin|v\s+červenci\s+a\s+srpnu)[^.;\n]+/i);
    if (summerMatch) {
      summer = {
        value: summerMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.9,
        sourceText: summerMatch[0]
      };
    }

    // Christmas
    const christmasMatch = text.match(/(?:vánočn[íích]+\s+svát\w*|vánočn[íích]+\s+prázdnin\w*|štědrý\s+den|24\.\s*12\.)[^.;\n]*/i);
    if (christmasMatch) {
      christmas = {
        value: christmasMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.9,
        sourceText: christmasMatch[0]
      };
    }

    // Easter
    const easterMatch = text.match(/(?:velikonočn[íích]+\s+svát\w*|velikonočn[íích]+\s+prázdnin\w*|velikonoce)[^.;\n]*/i);
    if (easterMatch) {
      easter = {
        value: easterMatch[0].trim().replace(/\s+/g, ' '),
        confidence: 0.9,
        sourceText: easterMatch[0]
      };
    }

    // General rule summary
    if (summer || christmas || easter) {
      const summaryParts = [
        summer ? `Léto: ${summer.value}` : null,
        christmas ? `Vánoce: ${christmas.value}` : null,
        easter ? `Velikonoce: ${easter.value}` : null
      ].filter(Boolean);
      general = {
        value: summaryParts.join('; '),
        confidence: 0.9,
        sourceText: [summer?.sourceText, christmas?.sourceText, easter?.sourceText].filter(Boolean).join('; ')
      };
    }

    return { general, christmas, easter, summer };
  }

  protected static extractAlimony(text: string): {
    amount: ParseMatch<number> | null;
    dueDate: ParseMatch<number> | null;
    paymentMethod: ParseMatch<string> | null;
    recipient: ParseMatch<string> | null;
  } {
    let amount: ParseMatch<number> | null = null;
    let dueDate: ParseMatch<number> | null = null;
    let paymentMethod: ParseMatch<string> | null = null;
    let recipient: ParseMatch<string> | null = null;

    // Alimony amount: "výživné ve výši 1 500 Kč měsíčně", "1.500 Kč", "1500,- Kč", "částkou ve výši 6 500 Kč"
    const alimonyRegexes = [
      /(?:výživn[ée]\s+(?:pro\s+nezletil[ého\s]+)?(?:ve\s+výši\s+|částkou\s+(?:ve\s+výši\s+)?|sumu\s+)?)([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)\s*(?:měsíčně|každý\s+měsíc)?/i,
      /(?:přispívat\s+na\s+výživu\s+(?:nezletil[ého\s]+)?(?:částkou\s+(?:ve\s+výši\s+)?|ve\s+výši\s+)?)([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)/i,
      /(?:výživné\s+činí\s+)([0-9\s.,]+)\s*(?:,-)?\s*(?:Kč|CZK)/i
    ];

    for (const r of alimonyRegexes) {
      const m = text.match(r);
      if (m && m[1]) {
        const num = this.normalizeAmount(m[1]);
        if (num && num > 0) {
          amount = {
            value: num,
            confidence: 0.95,
            sourceText: m[0]
          };
          break;
        }
      }
    }

    // Due date: "vždy do 15. dne v měsíci", "do 20. dne v každém měsíci", "splatnou vždy do každého 15. dne v měsíci"
    const dueMatch = text.match(/(?:splatn[ouéy]+\s+)?(?:vždy\s+)?do\s+(?:každého\s+)?([0-9]{1,2})\.\s*dne\s+(?:v\s+měsíci|každého\s+měsíce|předem)?/i);
    if (dueMatch && dueMatch[1]) {
      const dayNum = parseInt(dueMatch[1], 10);
      if (dayNum >= 1 && dayNum <= 31) {
        dueDate = {
          value: dayNum,
          confidence: 0.92,
          sourceText: dueMatch[0]
        };
      }
    }

    // Recipient: "k rukám matky", "k rukám otce"
    const recMatch = text.match(/k\s+rukám\s+(matky|otce)/i);
    if (recMatch && recMatch[1]) {
      const rec = recMatch[1].toLowerCase() === 'matky' ? 'matka' : 'otec';
      recipient = {
        value: rec,
        confidence: 0.95,
        sourceText: recMatch[0]
      };
    }

    // Payment method
    if (/(?:na\s+účet|bankovním\s+převodem|převodem\s+z\s+účtu)/i.test(text)) {
      paymentMethod = {
        value: 'BANK_TRANSFER',
        confidence: 0.9,
        sourceText: 'bankovním převodem na účet'
      };
    } else {
      paymentMethod = {
        value: 'BANK_TRANSFER',
        confidence: 0.8,
        sourceText: 'standardní bezhotovostní převod'
      };
    }

    return { amount, dueDate, paymentMethod, recipient };
  }

}
