import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { quickChoices, sourceLabel, welcomeMessage, modeLabel } from '../src/components/sofie/sofieChatModel';

const win = readFileSync('src/components/sofie/SofieChatWindow.tsx', 'utf8');

test('veřejný a přihlášený režim mají odlišné rychlé volby i uvítání', () => {
  assert.ok(quickChoices(null).some((q) => q.includes('krizovou pomoc')));
  assert.ok(quickChoices({ userRole: 'USER', isAuthenticated: true, userName: 'Jan', effectiveCapabilities: [], currentRoute: '/' })
    .some((q) => q.includes('spis')));
  assert.ok(welcomeMessage(false).text.includes('Veřejném režimu') || welcomeMessage(false).text.includes('veřejném režimu'));
  assert.equal(modeLabel(null), 'Veřejný režim');
});

test('zdroj odpovědi se označuje pravdivě', () => {
  const base = { id: '1', sender: 'sofie' as const, text: 'x', timestamp: '10:00' };
  assert.ok(sourceLabel({ ...base, source: 'AI' })?.includes('Odpověď AI'));
  assert.equal(sourceLabel({ ...base, source: 'DETERMINISTIC' }), 'Informace z portálu');
  assert.equal(sourceLabel({ ...base, decision: 'DENY', source: 'AI' }), null);
});

test('okno je mobilní, přístupné a má pravdivé stavy', () => {
  assert.ok(win.includes('100dvh'));
  assert.ok(win.includes('role="dialog"'));
  assert.ok(win.includes('aria-live="polite"'));
  assert.ok(win.includes('Escape'));
  assert.ok(win.includes('Sofie píše'));
  assert.ok(win.includes('Zkusit znovu'));
  assert.ok(win.includes("onNavigate('/login')"));
  assert.ok(win.includes('min-h-11'));
  assert.ok(!win.includes('capabilities'));
  assert.ok(!win.includes('GLOBAL'));
});
