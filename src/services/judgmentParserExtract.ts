import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from './judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { DeterministicJudgmentParser } from './deterministicJudgmentParser';

export function extractParticipantsImpl(text: string): ParseMatch<string[]> | null {
  const list: string[] = [];
  const sourceTexts: string[] = [];

  // Otec
  const fatherMatch = text.match(/(?:žalobce\s*\/\s*otce|žalovaný\s*\/\s*otec|otec|otce|navrhovatel|odpůrce):\s*([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)+)/i);
  if (fatherMatch && fatherMatch[1]) {
    const clean = fatherMatch[1].trim().replace(/\s+/g, ' ');
    list.push(clean);
    sourceTexts.push(fatherMatch[0]);
  }

  // Matka
  const motherMatch = text.match(/(?:žalované\s*\/\s*matky|žalobkyně\s*\/\s*matka|matka|matky|navrhovatelka|odpůrkyně):\s*([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)+)/i);
  if (motherMatch && motherMatch[1]) {
    const clean = motherMatch[1].trim().replace(/\s+/g, ' ');
    list.push(clean);
    sourceTexts.push(motherMatch[0]);
  }

  // Opatrovník / OSPOD
  const ospodMatch = text.match(/(?:opatrovník|za\s+účasti\s+opatrovníka):\s*([^,\n]+)/i);
  if (ospodMatch && ospodMatch[1]) {
    const clean = ospodMatch[1].trim().replace(/\s+/g, ' ');
    list.push(clean);
    sourceTexts.push(ospodMatch[0]);
  }

  if (list.length > 0) {
    return {
      value: list,
      confidence: 0.9,
      sourceText: sourceTexts.join('; ')
    };
  }
  return null;
}


export function extractChildImpl(text: string): ParseMatch<{ name: string; birthDate: string | null }> | null {
  const childRegexes = [
    /(?:nezl\.|nezletil(?:ého|ou|ý|á|é)?:?|péče\s+o\s+nezletil(?:ého|ou|é)?)\s+([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)*)(?:[,\s]+nar(?:ozen[a-y]?)?(?:\s+dne)?\.?\s*([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4}))?/gi,
    /(?:zastupující\s+nezl\.|ve\s+věci\s+nezl\.)\s+([A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)*)/gi
  ];

  const invalidNames = ['dítě', 'dítěte', 'rodiče', 'rodičů', 'obou', 'všech', 'syna', 'dceru', 'nezletilého', 'nezletilou', 'nezletilé'];

  for (const r of childRegexes) {
    const matches = Array.from(text.matchAll(r));
    for (const m of matches) {
      if (m && m[1]) {
        let name = m[1].trim().replace(/\s+/g, ' ');
        name = name.replace(/\s+(?:se\s+sv[eěřr]+uje|nar\.?|dne|bytem|zastoupený|zastoupená|v\s+péči).*/i, '').trim();
        if (!name || name.length < 2 || invalidNames.includes(name.toLowerCase())) continue;

        let birthDate: string | null = null;
        if (m[2]) {
          birthDate = DeterministicJudgmentParser.normalizeCzechDate(m[2]);
        } else {
          // Look for birth date near child mention in the source text
          const nearbyBirth = m[0].match(/nar(?:ozen[a-y]?)?(?:\s+dne)?\.?\s*([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})/i) ||
                              text.match(new RegExp(name + `[\\s\\S]{0,60}?nar(?:ozen[a-y]?)?(?:\\s+dne)?\\.?\\s*([0-9]{1,2}\\.\\s*(?:[0-9]{1,2}\\.|[a-záčďéěíňóřšťúůýž]+)\\s*[0-9]{4})`, 'i'));
          if (nearbyBirth && nearbyBirth[1]) {
            birthDate = DeterministicJudgmentParser.normalizeCzechDate(nearbyBirth[1]);
          }
        }

        return {
          value: { name, birthDate },
          confidence: 0.92,
          sourceText: m[0]
        };
      }
    }
  }

  return null;
}


export function extractCustodyTypeImpl(text: string): ParseMatch<'SHARED' | 'SOLE_FATHER' | 'SOLE_MOTHER' | 'CUSTOM'> | null {
  if (/(?:střídav[áé]\s+péč[ei]|péč[ei]\s+obou\s+rodičů|společn[áé]\s+péč[ei]|střídavě\s+do\s+péče)/i.test(text)) {
    return {
      value: 'SHARED',
      confidence: 0.95,
      sourceText: 'svěřuje se do střídavé péče rodičů'
    };
  }

  if (/(?:do\s+výlučné\s+péče\s+otce|do\s+péče\s+otce|svěřuje\s+se\s+otci)/i.test(text)) {
    return {
      value: 'SOLE_FATHER',
      confidence: 0.95,
      sourceText: 'svěřuje se do péče otce'
    };
  }

  if (/(?:do\s+výlučné\s+péče\s+matky|do\s+péče\s+matky|svěřuje\s+se\s+matce)/i.test(text)) {
    return {
      value: 'SOLE_MOTHER',
      confidence: 0.95,
      sourceText: 'svěřuje se do péče matky'
    };
  }

  return null;
}


export function extractScheduleTypeImpl(text: string): ParseMatch<'EVEN_ODD_WEEKS' | 'WEEK_A_B' | 'EVERY_OTHER_WEEKEND' | 'CUSTOM' | 'STANDARD'> | null {
  if (/(?:sud[ýéáých]+\s+(?:a\s+lich[ýéáých]+\s+)?(?:kalendářní(?:ch)?\s+)?týdn[euåůych]+|sudých\s+a\s+lichých\s+(?:kalendářních\s+)?týdn[ůech]+|v\s+sudém\s+týdnu|v\s+lichém\s+týdnu)/i.test(text)) {
    return {
      value: 'EVEN_ODD_WEEKS',
      confidence: 0.95,
      sourceText: 'rozvrh podle sudých a lichých kalendářních týdnů'
    };
  }

  if (/(?:každý\s+druhý\s+víkend|každém\s+druhém\s+týdnu\s+o\s+víkendu|každý\s+sudý\s+víkend|každý\s+lichý\s+víkend)/i.test(text)) {
    return {
      value: 'EVERY_OTHER_WEEKEND',
      confidence: 0.9,
      sourceText: 'rozvrh každý druhý víkend'
    };
  }

  if (/(?:střídavě\s+po\s+týdnu|v\s+intervalu\s+jednoho\s+týdne|7\s*\/\s*7)/i.test(text)) {
    return {
      value: 'EVEN_ODD_WEEKS',
      confidence: 0.9,
      sourceText: 'střídání po týdnu (7/7)'
    };
  }

  return null;
}

