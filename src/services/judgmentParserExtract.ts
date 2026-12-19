import { JudgmentExtractedData, FieldMeta, JudgmentSentenceData } from './judgmentParserService';

export interface ParseMatch<T> {
  value: T;
  confidence: number;
  sourceText: string;
}

import { DeterministicJudgmentParser } from './deterministicJudgmentParser';

const NAME = String.raw`[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+(?:\s+[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ][a-záčďéěíňóřšťúůýž]+)+`;
const BORN = String.raw`nar(?:ozen[áéíóúý]?|ozena|ozeno)?\.?(?:\s+dne)?\s*([0-9]{1,2}\.\s*(?:[0-9]{1,2}\.|[a-záčďéěíňóřšťúůýž]+)\s*[0-9]{4})`;

export interface ParticipantsResult {
  participants: string[];
  motherName: string | null;
  fatherName: string | null;
  guardian: string | null;
  sourceText: string;
}

export function extractParticipantsImpl(text: string): ParseMatch<ParticipantsResult> | null {
  const list: string[] = [];
  const sourceTexts: string[] = [];
  let motherName: string | null = null;
  let fatherName: string | null = null;
  let guardian: string | null = null;

  const add = (name: string, source: string) => {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean && !list.includes(clean)) {
      list.push(clean);
      sourceTexts.push(source);
    }
    return clean;
  };

  // Výslovné popisky: otec: / matka: / žalobce / otce: …
  const fatherMatch = text.match(new RegExp(String.raw`(?:žalobce\s*\/\s*otce|žalovaný\s*\/\s*otec|otec|otce|navrhovatel|odpůrce):\s*(${NAME})`, 'i'));
  if (fatherMatch?.[1]) fatherName = add(fatherMatch[1], fatherMatch[0]);

  const motherMatch = text.match(new RegExp(String.raw`(?:žalované\s*\/\s*matky|žalobkyně\s*\/\s*matka|matka|matky|navrhovatelka|odpůrkyně):\s*(${NAME})`, 'i'));
  if (motherMatch?.[1]) motherName = add(motherMatch[1], motherMatch[0]);

  // Blok „dítěte rodičů: Jméno, narozená dne … Jméno, narozený dne …“
  // Pohlaví určuje tvar narozená/narozený; pořadí v hlavičce nerozhoduje.
  const parentsBlock = text.match(/dítěte\s+rodičů\s*:([\s\S]{0,600}?)(?=\n\s*o\s+(?:určení|úpravu|péči|výživ)|takto\s*:|$)/i);
  if (parentsBlock?.[1]) {
    // Jméno musí stát na začátku řádku nebo za dvojtečkou, jinak se
    // zachytí i konec adresy předchozího rodiče („… Semín Jiří Šár“).
    const personRe = new RegExp(String.raw`(?:^\s*|:\s*|\n\s*)(${NAME})\s*,\s*nar(ozen[áéíóúý]?)(?![a-záčďéěíňóřšťúůýž])`, 'gim');
    for (const m of parentsBlock[1].matchAll(personRe)) {
      const name = add(m[1], m[0]);
      if (/á$/.test(m[2])) motherName = motherName || name;
      else fatherName = fatherName || name;
    }
  }

  // Opatrovník: „zastoupený opatrovníkem městem Přelouč“, „za účasti OSPOD … jako opatrovníka“
  const guardianMatch =
    text.match(/zastoupen[áýé]\s+opatrovníkem\s+([^\n,]+)/i) ||
    text.match(/(?:opatrovník|za\s+účasti\s+opatrovníka):\s*([^,\n]+)/i) ||
    text.match(/za\s+účasti\s+([^\n]+?)\s+jako\s+opatrovníka/i);
  if (guardianMatch?.[1]) {
    guardian = guardianMatch[1].trim().replace(/\s+/g, ' ');
    sourceTexts.push(guardianMatch[0]);
  }

  if (list.length > 0 || guardian) {
    return {
      value: { participants: list, motherName, fatherName, guardian, sourceText: sourceTexts.join('; ') },
      confidence: 0.92,
      sourceText: sourceTexts.join('; '),
    };
  }
  return null;
}

export function extractChildImpl(text: string): ParseMatch<{ name: string; birthDate: string | null }> | null {
  const childRegexes = [
    new RegExp(String.raw`(?:nezl\.|nezletil(?:ého|ou|ý|á|é|ého dítěte)?:?|péče\s+o\s+nezletil(?:ého|ou|é)?)\s+(${NAME})(?:[,\s]+${BORN})?`, 'gi'),
    new RegExp(String.raw`(?:zastupující\s+nezl\.|ve\s+věci\s+nezl\.)\s+(${NAME})`, 'gi'),
  ];

  const invalidNames = ['dítě', 'dítěte', 'rodiče', 'rodičů', 'obou', 'všech', 'syna', 'dceru', 'nezletilého', 'nezletilou', 'nezletilé'];

  for (const r of childRegexes) {
    const matches = Array.from(text.matchAll(r));
    for (const m of matches) {
      if (!m?.[1]) continue;
      let name = m[1].trim().replace(/\s+/g, ' ');
      name = name.replace(/\s+(?:se\s+sv[eěřr]+uje|nar\.?|dne|bytem|zastoupený|zastoupená|v\s+péči).*/i, '').trim();
      if (!name || name.length < 2 || invalidNames.includes(name.toLowerCase())) continue;

      let birthDate: string | null = null;
      if (m[2]) {
        birthDate = DeterministicJudgmentParser.normalizeCzechDate(m[2]);
      } else {
        const nearbyBirth = m[0].match(new RegExp(BORN, 'i')) ||
          text.match(new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]{0,80}?${BORN}`, 'i'));
        if (nearbyBirth?.[1]) {
          birthDate = DeterministicJudgmentParser.normalizeCzechDate(nearbyBirth[1]);
        }
      }

      return {
        value: { name, birthDate },
        confidence: 0.94,
        sourceText: m[0],
      };
    }
  }

  return null;
}

export function extractCustodyTypeImpl(
  text: string,
): ParseMatch<'SHARED' | 'JOINT' | 'SOLE_FATHER' | 'SOLE_MOTHER' | 'CUSTOM'> | null {
  // Společná a střídavá péče jsou dva různé režimy — nesměšovat.
  const joint = text.match(/společn[áé]\s+péč[ei][^.;\n]*/i);
  if (joint) {
    return { value: 'JOINT', confidence: 0.95, sourceText: joint[0].trim() };
  }
  const shared = text.match(/(?:střídav[áé]\s+péč[ei]|péč[ei]\s+obou\s+rodičů|střídavě\s+do\s+péče)[^.;\n]*/i);
  if (shared) {
    return { value: 'SHARED', confidence: 0.95, sourceText: shared[0].trim() };
  }
  const soleFather = text.match(/(?:do\s+výlučné\s+péče\s+otce|do\s+péče\s+otce|svěřuje\s+se\s+otci)[^.;\n]*/i);
  if (soleFather) {
    return { value: 'SOLE_FATHER', confidence: 0.95, sourceText: soleFather[0].trim() };
  }
  const soleMother = text.match(/(?:do\s+výlučné\s+péče\s+matky|do\s+péče\s+matky|svěřuje\s+se\s+matce)[^.;\n]*/i);
  if (soleMother) {
    return { value: 'SOLE_MOTHER', confidence: 0.95, sourceText: soleMother[0].trim() };
  }
  return null;
}

export function extractScheduleTypeImpl(
  text: string,
): ParseMatch<'EVEN_ODD_WEEKS' | 'WEEK_A_B' | 'EVERY_OTHER_WEEKEND' | 'CUSTOM' | 'STANDARD'> | null {
  const evenOdd = text.match(
    /(?:sud[ýéáýchm]+\s+(?:a\s+lich[ýéáýchm]+\s+)?(?:kalendářní(?:ch|m)?\s+)?týdn\w*|lich[ýéáýchm]+\s+(?:kalendářní(?:ch|m)?\s+)?týdn\w*)/i,
  );
  if (evenOdd) {
    return { value: 'EVEN_ODD_WEEKS', confidence: 0.95, sourceText: evenOdd[0].trim() };
  }
  if (/(?:každý\s+druhý\s+víkend|každém\s+druhém\s+týdnu\s+o\s+víkendu|každý\s+sudý\s+víkend|každý\s+lichý\s+víkend)/i.test(text)) {
    return { value: 'EVERY_OTHER_WEEKEND', confidence: 0.9, sourceText: 'rozvrh každý druhý víkend' };
  }
  if (/(?:střídavě\s+po\s+týdnu|v\s+intervalu\s+jednoho\s+týdne|7\s*\/\s*7)/i.test(text)) {
    return { value: 'EVEN_ODD_WEEKS', confidence: 0.9, sourceText: 'střídání po týdnu (7/7)' };
  }
  return null;
}
