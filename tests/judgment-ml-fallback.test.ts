import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyJudgmentSentence, JudgmentMlFallback } from '../src/services/judgmentMlFallback';
import { DeterministicJudgmentParser } from '../src/services/deterministicJudgmentParser';
import { JudgmentParserService } from '../src/services/judgmentParserService';

// Parafráze, které deterministické vzory záměrně míjejí.
const PARAPHRASED = `
Dohoda rodičů o péči a výživě dítěte.
Rodiče se budou v péči o dceru střídat po týdnu, v lichém týdnu zůstává u matky a v sudém týdnu u otce.
Příspěvek na potřeby dítěte činí měsíčně 7 200 Kč a je splatný vždy k desátému dni.
Dceru si rodiče předají v pátek v 16:30 u školy.
Během letních prázdnin bude otec pečovat první dva týdny v červenci a matka druhou polovinu srpna.
Rodiče si předávají zprávy o škole a lékaři a informují se o zdravotním stavu dcery.
`;

describe('Lokální ML fallback importu rozsudku', () => {
  test('klasifikátor pozná téma věty i v parafrázi', () => {
    assert.equal(classifyJudgmentSentence('Příspěvek na potřeby dítěte činí měsíčně 7 200 Kč.').category, 'ALIMONY');
    assert.equal(classifyJudgmentSentence('Dceru si rodiče předají v pátek u školy.').category, 'HANDOVER');
    assert.equal(classifyJudgmentSentence('O Vánocích bude syn v sudém roce u otce.').category, 'CHRISTMAS');
    assert.equal(classifyJudgmentSentence('Proti rozsudku lze podat odvolání do patnácti dnů.').category, 'OTHER');
  });

  test('doplní chybějící údaje jako NEEDS_REVIEW ze zdroje LOCAL_ML', () => {
    const base = DeterministicJudgmentParser.parseText(PARAPHRASED, 'ml1', 'AI_TEXT');
    const result = JudgmentMlFallback.enrich(base, PARAPHRASED);
    assert.equal(result.mlFallbackUsed, true);
    assert.ok((result.mlFallbackFields?.length || 0) > 0);
    if (result.alimonyAmount === 7200) {
      assert.equal(result.metadata?.fields.alimonyAmount.source, 'LOCAL_ML');
      assert.equal(result.metadata?.fields.alimonyAmount.status, 'NEEDS_REVIEW');
      assert.ok((result.metadata?.fields.alimonyAmount.confidence || 1) <= 0.79);
      assert.ok(result.metadata?.fields.alimonyAmount.sourceText?.includes('7 200'));
    }
    for (const key of result.mlFallbackFields || []) {
      assert.equal(result.metadata?.fields[key].status, 'NEEDS_REVIEW', key);
      assert.equal(result.metadata?.fields[key].source, 'LOCAL_ML', key);
    }
  });

  test('nikdy nepřepíše existující hodnotu', () => {
    const base = DeterministicJudgmentParser.parseText(PARAPHRASED, 'ml2', 'AI_TEXT');
    (base as any).alimonyAmount = 1111;
    const result = JudgmentMlFallback.enrich(base, PARAPHRASED);
    assert.equal(result.alimonyAmount, 1111);
    assert.ok(!(result.mlFallbackFields || []).includes('alimonyAmount'));
  });

  test('irelevantní text nic nedoplní', () => {
    const text = 'Soud rozhodl po provedeném dokazování. Proti rozsudku lze podat odvolání do patnácti dnů. Jednání bylo odročeno.';
    const base = DeterministicJudgmentParser.parseText(text, 'ml3', 'AI_TEXT');
    const result = JudgmentMlFallback.enrich(base, text);
    assert.deepEqual(result.mlFallbackFields, []);
  });

  test('bez AI klíčů běží ML fallback a pravdivě to hlásí', async () => {
    const keys = ['GEMINI_API_KEY', 'GEMINI_API_KEY_2', 'XAI_API_KEY', 'GROK_API_KEY', 'GROQ_API_KEY'];
    const saved = keys.map((k) => process.env[k]);
    keys.forEach((k) => delete process.env[k]);
    try {
      const result = await JudgmentParserService.parseJudgmentFile(undefined, PARAPHRASED);
      assert.equal(result.mlFallbackUsed, true);
      assert.match(result.userNotice || '', /strojové učení/);
      assert.match(result.userNotice || '', /bez externí AI/);
    } finally {
      keys.forEach((k, i) => { if (saved[i] !== undefined) process.env[k] = saved[i]; });
    }
  });

  test('UI, manuál a changelog ML fallback pravdivě popisují', () => {
    const coparent = readFileSync('src/components/coparent/JudgmentImportModal.tsx', 'utf8');
    const care = readFileSync('src/components/case/care/CareJudgmentImportModal.tsx', 'utf8');
    const manual = readFileSync('src/config/userManual.ts', 'utf8');
    const changelog = readFileSync('src/config/changelog.ts', 'utf8');
    assert.match(coparent, /Lokální zpracování se strojovým učením/);
    assert.match(care, /Lokální zpracování se strojovým učením/);
    assert.match(manual, /strojové učení/);
    assert.match(changelog, /strojové učení/);
  });
});
