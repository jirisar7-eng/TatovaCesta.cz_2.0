import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');
describe('Sofie jako hlavní AI', () => {
  test('stránka zakladatele uvádí Sofii, ChatGPT auditora a AI Studio jako minulost', () => {
    const s = read('src/components/public/FounderStoryPage.tsx');
    assert.ok(s.includes('Hlavní AI projektu je dnes'));
    assert.ok(s.includes('Sofie (Muse)'));
    assert.ok(s.includes('ChatGPT</strong> působí jako auditor'));
    assert.ok(s.includes('to už je minulost'));
    assert.ok(!s.includes('VIBECODING & GOOGLE AI STUDIO'));
  });
  test('beta oznámení uvádí Sofii jako hlavní AI', () => {
    const s = read('src/components/public/BetaNoticeModal.tsx');
    assert.ok(s.includes('Hlavní AI projektu je Sofie (Muse)'));
    assert.ok(!s.includes('mimo jiné Google AI Studio'));
  });
});
