import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { OrionControlPlane } from '../src/services/orion/orionControlPlane';
import {
  TRANSIENT_RETRY_DELAYS_MS, isTransientStatus, transientFailureText,
} from '../src/components/sofie/sofieChatModel';

// Bez AI klíče: veřejný chat musí odpovědět deterministicky z portálu.
delete process.env.GEMINI_API_KEY;
delete process.env.GEMINI_API_KEY_2;
delete process.env.GROQ_API_KEY;
delete process.env.XAI_API_KEY;
delete process.env.GROK_API_KEY;

const ask = async (message: string) => {
  const ctx = OrionControlPlane.resolveContext(undefined, '/');
  return OrionControlPlane.processQuery(ctx, { message, currentRoute: '/' });
};

test('otázky ze screenshotu 09:58 odpoví bez AI klíče, ne chybou', async () => {
  const kalk = await ask('Jak funguje kalkulačka výživného?');
  assert.equal(kalk.decision, 'AI_RECOMMENDATION');
  assert.equal(kalk.source, 'DETERMINISTIC');
  assert.match(kalk.message, /\/kalkulacka-vyzivneho/);
  assert.match(kalk.message, /orientační/);
  assert.match(kalk.message, /rozhoduje soud/);

  const biff = await ask('Co je to BIFF komunikace?');
  assert.equal(biff.source, 'DETERMINISTIC');
  assert.match(biff.message, /Brief/);
  assert.match(biff.message, /Firm/);
});

test('další veřejná témata mají pravdivou deterministickou odpověď', async () => {
  assert.match((await ask('Kde najdu krizovou pomoc?')).message, /\/krizova-pomoc/);
  assert.match((await ask('Jak se připravit na OSPOD?')).message, /kolizní opatrovník/);
  assert.match((await ask('Co je CoParent Hub?')).message, /\/coparent-hub/);
  assert.match((await ask('Kde najdu svůj spis?')).message, /\/muj-pripad/);
});

test('neznámá otázka bez AI si odpověď nevymýšlí', async () => {
  const r = await ask('Jaké bude zítra počasí v Brně?');
  assert.equal(r.source, 'DETERMINISTIC');
  assert.match(r.message, /nebudu vymýšlet|nemám ověřenou odpověď/);
});

test('502/503/504 je přechodná nedostupnost, ne zamítnutí', () => {
  assert.ok(isTransientStatus(502) && isTransientStatus(503) && isTransientStatus(504));
  assert.ok(!isTransientStatus(403) && !isTransientStatus(200));
  assert.ok(TRANSIENT_RETRY_DELAYS_MS.length >= 2);
  assert.match(transientFailureText, /dočasně nedostupný/);
  assert.ok(!transientFailureText.includes('FAIL CLOSED'));
  const win = readFileSync('src/components/sofie/SofieChatWindow.tsx', 'utf8');
  assert.match(win, /TRANSIENT_RETRY_DELAYS_MS/);
  assert.match(win, /isTransientStatus\(res\.status\)/);
});

test('routa veřejného chatu při vnitřní chybě odpoví deterministicky místo 500', () => {
  const src = readFileSync('src/routes/orionGlobalRoutes.ts', 'utf8');
  assert.match(src, /getDeterministicResponse\(undefined, message/);
  assert.ok(!src.includes('FAIL CLOSED'));
});

test('AiService timeout je celkový rozpočet přes providery', () => {
  const src = readFileSync('src/services/AiService.ts', 'utf8');
  assert.match(src, /const deadline = Date\.now\(\) \+ timeoutMs/);
  assert.match(src, /remainingMs\(\)/);
});
