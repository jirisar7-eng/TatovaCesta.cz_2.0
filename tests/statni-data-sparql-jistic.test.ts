import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

test('NKOD SPARQL: jistič po timeoutu, bez retry zdvojnásobujícího čekání', () => {
  const client = read('src/services/stateAdmin/StateAdminApiClient.ts');
  assert.ok(client.includes('sparqlCircuitOpenUntil'));
  assert.ok(client.includes('UPSTREAM_CIRCUIT_OPEN'));
  assert.ok(client.includes('timeoutMs: number = 8000'));
  assert.ok(client.includes('maxRetries: number = 0'));
  // po timeoutu se nikdy neopakuje (dřív 10 s + retry = 20 s čekání)
  assert.ok(client.includes("err?.name !== 'AbortError' && attempts <= maxRetries"));
});

test('dotazy P1/P2 omezené na vydavatele, bez DISTINCT přes celý katalog', () => {
  const justice = read('src/services/stateAdmin/JusticeOpenDataConnector.ts');
  const csu = read('src/services/stateAdmin/CsuNkodConnector.ts');
  assert.ok(justice.includes('datové-sady/00025429/'));
  assert.ok(csu.includes('datové-sady/00025593/'));
  assert.ok(!justice.includes('SELECT DISTINCT'));
  assert.ok(!csu.includes('SELECT DISTINCT'));
});

test('OVM registr má cache fallback jako ostatní konektory', () => {
  const hub = read('src/services/stateAdmin/StateAdminHubService.ts');
  assert.ok(hub.includes('ovm_entities_'));
  assert.ok(hub.includes('poslední úspěšně načtená data'));
});
