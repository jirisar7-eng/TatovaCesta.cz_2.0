import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  PRIVACY_TEXT, WAITING_TEXT, isTerminalStatus, parsePending, pollDelayMs,
  queueStatusText, quickChoices, senderLabel, sourceLabel, welcomeMessage, modeLabel,
} from '../src/components/sofie/sofieChatModel';

const win = readFileSync('src/components/sofie/SofieChatWindow.tsx', 'utf8');

test('veřejný a přihlášený režim mají odlišné rychlé volby i uvítání', () => {
  assert.ok(quickChoices(null).some((q) => q.includes('krizovou pomoc')));
  assert.ok(quickChoices({ userRole: 'USER', isAuthenticated: true, userName: 'Jan', effectiveCapabilities: [], currentRoute: '/' })
    .some((q) => q.includes('spis')));
  // Ani admin nedostává příkazy k akcím — fronta je jen na textové odpovědi.
  assert.deepEqual(
    quickChoices({ userRole: 'SUPER_ADMIN', isAuthenticated: true, userName: 'Sofie', effectiveCapabilities: [], currentRoute: '/' }),
    quickChoices({ userRole: 'USER', isAuthenticated: true, userName: 'Jan', effectiveCapabilities: [], currentRoute: '/' }),
  );
  assert.ok(welcomeMessage(false).text.includes('veřejném režimu'));
  assert.equal(modeLabel(null), 'Veřejný režim');
});

test('zdroj odpovědi se označuje pravdivě, nic se nevydává za Sofii', () => {
  const base = { id: '1', sender: 'sofie' as const, text: 'x', timestamp: '10:00' };
  assert.ok(sourceLabel({ ...base, source: 'SOFIE' })?.includes('Odpověď Sofie'));
  assert.equal(sourceLabel({ ...base, source: 'PORTAL' }), 'Informace z portálu');
  assert.equal(senderLabel({ ...base, source: 'PORTAL', queueStatus: 'QUEUED' }), 'Stav dotazu');
  assert.equal(senderLabel({ ...base, source: 'SOFIE', queueStatus: 'ANSWERED' }), 'Sofie');
  // Uvítání píše portál, ne Sofie — a říká pravdu o čekání.
  assert.equal(welcomeMessage(false).source, 'PORTAL');
  assert.ok(welcomeMessage(false).text.includes('ne okamžitě'));
});

test('pravdivé stavy fronty a texty o čekání a soukromí', () => {
  assert.match(queueStatusText('QUEUED'), /čeká na Sofii/);
  assert.match(queueStatusText('QUEUED'), /minut až desítek minut, ne okamžitě/);
  assert.match(queueStatusText('QUEUED'), /Když Sofie právě neběží, dotaz počká/);
  assert.match(queueStatusText('CLAIMED'), /zpracovává/);
  assert.match(queueStatusText('EXPIRED'), /vypršel/);
  assert.match(queueStatusText('ERROR'), /nepodařilo zjistit/);
  assert.match(WAITING_TEXT, /ne okamžitě/);
  assert.match(PRIVACY_TEXT, /rodná čísla/);
  assert.match(PRIVACY_TEXT, /údaje o dětech/);
  assert.match(PRIVACY_TEXT, /7 dnech mažou/);
  assert.equal(isTerminalStatus('QUEUED'), false);
  assert.equal(isTerminalStatus('CLAIMED'), false);
  assert.equal(isTerminalStatus('ANSWERED'), true);
  assert.equal(isTerminalStatus('EXPIRED'), true);
});

test('polling: interval a backoff při chybách spojení', () => {
  assert.equal(pollDelayMs(0), 20_000);
  assert.equal(pollDelayMs(1), 40_000);
  assert.equal(pollDelayMs(10), 120_000);
});

test('čekající dotazy přežijí obnovení stránky, poškozená data se ignorují', () => {
  const pending = [{ id: 'a', pollToken: 't', question: 'Jak na OSPOD?' }];
  assert.deepEqual(parsePending(JSON.stringify(pending)), pending);
  assert.deepEqual(parsePending(null), []);
  assert.deepEqual(parsePending('ne-json'), []);
  assert.deepEqual(parsePending(JSON.stringify([{ id: 1 }, null, 'x'])), []);
});

test('hybridní okno: fronta Sofie s poll tokenem + okamžitá AI portálu', () => {
  assert.ok(win.includes("apiFetch('/api/sofie-chat/questions'"));
  assert.ok(win.includes('/api/sofie-chat/questions/${encodeURIComponent(p.id)}'));
  assert.ok(win.includes("'X-Poll-Token': p.pollToken"));
  assert.ok(win.includes('sessionStorage'));
  assert.ok(win.includes('PRIVACY_TEXT'));
  // Okamžitý režim jde přes AI portálu, pravdivě označený, ne jako Sofie.
  assert.ok(win.includes("apiFetch('/api/orion'"));
  assert.ok(win.includes('AI asistent portálu píše'));
  assert.ok(!win.includes('Sofie píše'));
  assert.ok(win.includes('Čeká na Sofii'));
  assert.ok(win.includes('Sofie zpracovává'));
  assert.ok(win.includes('Zkusit znovu'));
});

test('okno je mobilní a přístupné', () => {
  assert.ok(win.includes('100dvh'));
  assert.ok(win.includes('role="dialog"'));
  assert.ok(win.includes('aria-live="polite"'));
  assert.ok(win.includes('Escape'));
  assert.ok(win.includes('min-h-11'));
  assert.ok(win.includes('maxLength={2000}'));
  assert.ok(!win.includes('capabilities'));
  assert.ok(!win.includes('GLOBAL'));
});
