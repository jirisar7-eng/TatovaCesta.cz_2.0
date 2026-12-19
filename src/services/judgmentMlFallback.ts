import type { JudgmentExtractedData } from './judgmentParserService';

/**
 * Lokální ML fallback pro import rozsudku/dohody.
 *
 * Model: multinomial Naive Bayes klasifikátor vět. Trénovací příklady jsou
 * výhradně syntetické české formulace v datovém souboru — žádný dokument uživatele se
 * k učení nepoužívá, nic se neposílá ven a model se při běhu nemění.
 * Klasifikátor jen určí, o čem věta je; konkrétní hodnota se z věty vytáhne
 * úzkým vzorem a vždy se označí NEEDS_REVIEW (nikdy VERIFIED).
 */

import { TRAINING, type JudgmentSentenceCategory } from '../data/judgmentMlTraining';
import { splitJudgmentSections } from './judgmentParser/judgmentOperative';

export type { JudgmentSentenceCategory };

const CATEGORIES = Object.keys(TRAINING) as JudgmentSentenceCategory[];

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Hrubý český stem: odřízne běžné koncovky, ať se tvary slova potkají. */
function stem(token: string): string {
  if (token.length <= 5 || /^\d+$/.test(token)) return token;
  return token.replace(/(oveho|ovemu|ovych|ovou|ovym|ove|ovy|ova|ovi|ech|ich|ami|emi|um|ou|em|im|y|i|e|a|u|o)$/, '');
}

export function tokenizeJudgmentSentence(text: string): string[] {
  const words = normalize(text).replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/)
    .filter((w) => w.length > 1).map(stem);
  const bigrams = words.slice(0, -1).map((w, i) => `${w}_${words[i + 1]}`);
  return [...words, ...bigrams];
}

interface Model {
  logPrior: Map<JudgmentSentenceCategory, number>;
  tokenCounts: Map<JudgmentSentenceCategory, Map<string, number>>;
  totals: Map<JudgmentSentenceCategory, number>;
  vocab: Set<string>;
}

let cachedModel: Model | null = null;

function train(): Model {
  if (cachedModel) return cachedModel;
  const tokenCounts = new Map<JudgmentSentenceCategory, Map<string, number>>();
  const totals = new Map<JudgmentSentenceCategory, number>();
  const logPrior = new Map<JudgmentSentenceCategory, number>();
  const vocab = new Set<string>();
  const totalDocs = CATEGORIES.reduce((n, c) => n + TRAINING[c].length, 0);
  for (const category of CATEGORIES) {
    const counts = new Map<string, number>();
    let total = 0;
    for (const example of TRAINING[category]) {
      for (const token of tokenizeJudgmentSentence(example)) {
        counts.set(token, (counts.get(token) || 0) + 1);
        vocab.add(token);
        total++;
      }
    }
    tokenCounts.set(category, counts);
    totals.set(category, total);
    logPrior.set(category, Math.log(TRAINING[category].length / totalDocs));
  }
  cachedModel = { logPrior, tokenCounts, totals, vocab };
  return cachedModel;
}

export interface SentenceClassification {
  category: JudgmentSentenceCategory;
  /** Posterior z Naive Bayes, záměrně zastropovaný — NB bývá přehnaně jistý. */
  confidence: number;
  margin: number;
}

export function classifyJudgmentSentence(sentence: string): SentenceClassification {
  const model = train();
  const tokens = tokenizeJudgmentSentence(sentence).filter((t) => model.vocab.has(t));
  const scores = CATEGORIES.map((category) => {
    const counts = model.tokenCounts.get(category)!;
    const denominator = model.totals.get(category)! + model.vocab.size;
    let score = model.logPrior.get(category)!;
    for (const token of tokens) {
      score += Math.log(((counts.get(token) || 0) + 1) / denominator);
    }
    return { category, score };
  }).sort((a, b) => b.score - a.score);
  const max = scores[0].score;
  const weights = scores.map((s) => Math.exp(s.score - max));
  const posterior = weights[0] / weights.reduce((a, b) => a + b, 0);
  return {
    category: scores[0].category,
    confidence: Math.min(0.79, Math.max(0.35, posterior)),
    margin: scores[0].score - scores[1].score,
  };
}

export function splitJudgmentSentences(text: string): string[] {
  return (text || '')
    .replace(/\r\n/g, '\n')
    .split(/\n+/)
    .flatMap((line) => line.match(/[^.!?;]+[.!?;]?/g) || [])
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter((s) => s.length >= 12);
}

const DAY_MAP: Record<string, string> = {
  pondeli: 'Pondělí', utery: 'Úterý', stredu: 'Středa', streda: 'Středa',
  ctvrtek: 'Čtvrtek', patek: 'Pátek', sobotu: 'Sobota', sobota: 'Sobota',
  nedeli: 'Neděle', nedele: 'Neděle',
};
const WORD_DAY: Record<string, number> = {
  prvniho: 1, druheho: 2, tretiho: 3, ctvrteho: 4, pateho: 5, sesteho: 6,
  sedmeho: 7, osmeho: 8, devateho: 9, desateho: 10, jedenacteho: 11,
  dvanacteho: 12, trinacteho: 13, ctrnacteho: 14, patnacteho: 15,
  sestnacteho: 16, sedmnacteho: 17, osmnacteho: 18, devatenacteho: 19,
  dvacateho: 20, posledniho: 0,
};

function amountFrom(sentence: string): number | null {
  const m = sentence.match(/([0-9][0-9\s.]{2,})\s*(?:,-\s*)?(?:Kč|CZK|korun)/i);
  if (!m) return null;
  const value = Number(m[1].replace(/[\s.]/g, ''));
  return Number.isFinite(value) && value > 0 && value < 1000000 ? value : null;
}

export class JudgmentMlFallback {
  /** Doplní jen chybějící pole; existující hodnoty nikdy nepřepisuje. */
  public static enrich(base: JudgmentExtractedData, text: string): JudgmentExtractedData {
    const result: JudgmentExtractedData = {
      ...base,
      metadata: base.metadata
        ? { ...base.metadata, fields: { ...base.metadata.fields } }
        : base.metadata,
    };
    const added: string[] = [];
    const isMissing = (key: string) => {
      const value = (result as any)[key];
      return value === null || value === undefined || value === '' ||
        (Array.isArray(value) && value.length === 0);
    };
    const fill = (key: string, value: unknown, sentence: string, confidence: number) => {
      if (value === null || value === undefined || value === '' || !isMissing(key)) return;
      (result as any)[key] = value;
      added.push(key);
      if (result.metadata) {
        result.metadata.fields[key] = {
          value, confidence, status: 'NEEDS_REVIEW', source: 'LOCAL_ML', sourceText: sentence,
        };
      }
    };

    // ML čte jen výrok, když ho dokument má — odůvodnění obsahuje návrhy
    // rodičů a staré dohody, ze kterých by doplnilo špatné hodnoty.
    const sections = splitJudgmentSections(text);
    const scopedText = sections.hasOperative ? sections.operative : text;
    for (const sentence of splitJudgmentSentences(scopedText)) {
      const { category, confidence, margin } = classifyJudgmentSentence(sentence);
      // Slabý nebo nerozhodný signál se nepoužije — radši prázdné pole než hádání.
      if (category === 'OTHER' || confidence < 0.55 || margin < 1.0) continue;
      const n = normalize(sentence);

      if (category === 'CUSTODY') {
        if (/spolecn\w* pec/.test(n)) fill('custodyType', 'JOINT', sentence, confidence);
        else if (/stridav|rovnym dilem|oba rodice/.test(n)) fill('custodyType', 'SHARED', sentence, confidence);
        else if (/vyhradni peci otce|v peci otce|pecovat otec|u otce/.test(n)) fill('custodyType', 'SOLE_FATHER', sentence, confidence);
        else if (/vyhradni peci matky|v peci matky|pecovat matka|u matky/.test(n)) fill('custodyType', 'SOLE_MOTHER', sentence, confidence);
      }
      if (category === 'SCHEDULE' || category === 'CUSTODY') {
        if (/sud\w* (a|i|\/) lich|lich\w* (a|i|\/) sud|sudem .*tydn|lichem .*tydn/.test(n)) fill('scheduleType', 'EVEN_ODD_WEEKS', sentence, confidence);
        else if (/tyden a|tydne a|tyden b/.test(n)) fill('scheduleType', 'WEEK_A_B', sentence, confidence);
        else if (/kazdy druhy vikend|jednou za ctrnact|vikendovy styk/.test(n)) fill('scheduleType', 'EVERY_OTHER_WEEKEND', sentence, confidence);
        else if (/2\s*-\s*2\s*-\s*3|2\s*-\s*3\s*-\s*2/.test(n)) fill('scheduleType', 'CUSTOM', sentence, confidence);
      }
      if (category === 'HANDOVER') {
        const day = Object.keys(DAY_MAP).find((d) => new RegExp(`\\b${d}\\b`).test(n));
        if (day) fill('handoverDay', DAY_MAP[day], sentence, confidence);
        const time = sentence.match(/\b([0-9]{1,2})[:.]([0-9]{2})\b/) ||
          sentence.match(/\bv\s+([0-9]{1,2})\s+hodin/);
        if (time) {
          const value = `${time[1].padStart(2, '0')}:${(time[2] || '00').padStart(2, '0')}`;
          fill('handoverTime', value, sentence, confidence);
          fill('handoverStartTime', value, sentence, confidence);
        }
        const place = sentence.match(/(?:u školy|před škol\w+|v místě bydliště (?:matky|otce)|před domem|u nádraží|na neutrálním místě)/i);
        if (place) fill('handoverLocation', place[0], sentence, confidence);
      }
      if (category === 'ALIMONY') {
        fill('alimonyAmount', amountFrom(sentence), sentence, confidence);
        const dueNumeric = n.match(/(?:do|k)\s+([0-9]{1,2})\.?\s*(?:dne|den)/);
        if (dueNumeric) fill('alimonyDueDate', Number(dueNumeric[1]), sentence, confidence);
        else {
          const word = Object.keys(WORD_DAY).find((w) => n.includes(w) || n.includes(w.replace(/eho$/, 'emu')));
          if (word && WORD_DAY[word] > 0) fill('alimonyDueDate', WORD_DAY[word], sentence, confidence);
        }
        if (/k rukam matky/.test(n)) fill('alimonyRecipient', 'matka', sentence, confidence);
        if (/k rukam otce/.test(n)) fill('alimonyRecipient', 'otec', sentence, confidence);
      }
      if (category === 'ALIMONY_DEBT') fill('alimonyDebtAmount', amountFrom(sentence), sentence, confidence);
      if (category === 'HOLIDAYS') fill('holidaysRule', sentence, sentence, confidence);
      if (category === 'CHRISTMAS') fill('christmasRule', sentence, sentence, confidence);
      if (category === 'EASTER') fill('easterRule', sentence, sentence, confidence);
      if (category === 'SUMMER') fill('summerRule', sentence, sentence, confidence);
      if (category === 'INFORMATION') fill('informationDuty', sentence, sentence, confidence);
      if (category === 'OTHER_DUTIES') fill('otherDuties', sentence, sentence, confidence);
    }

    if (result.metadata && added.length > 0) {
      const fields = Object.values(result.metadata.fields);
      result.metadata.totalFound = fields.filter((f) => f.status !== 'NOT_FOUND').length;
      result.metadata.needsReviewCount = fields.filter((f) => f.status === 'NEEDS_REVIEW').length;
      result.metadata.notFoundCount = fields.filter((f) => f.status === 'NOT_FOUND').length;
    }
    result.mlFallbackUsed = true;
    result.mlFallbackFields = added;
    return result;
  }
}
