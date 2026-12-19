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

test('P1/P2/P3 jedou přes přímá oficiální API úřadů, ne přes NKOD SPARQL', () => {
  const justice = read('src/services/stateAdmin/JusticeOpenDataConnector.ts');
  const csu = read('src/services/stateAdmin/CsuNkodConnector.ts');
  const registry = read('src/services/stateAdmin/PublicRegistryConnector.ts');
  const hub = read('src/services/stateAdmin/StateAdminHubService.ts');
  // NKOD SPARQL (data.gov.cz/sparql) 19. 12. 2026 neodpovídal ani na ASK;
  // web data.gov.cz běžel, dynamický katalog/SPARQL/LDF timeoutovaly.
  for (const src of [justice, csu, registry]) assert.ok(!src.includes('executeSparqlQuery'));
  assert.ok(justice.includes('https://rozhodnuti.justice.cz/api/opendata'));
  assert.ok(csu.includes('https://data.csu.gov.cz/api/katalog/v1/sady'));
  assert.ok(registry.includes('https://ares.gov.cz/ekonomicke-subjekty-v-be/rest'));
  assert.ok(!hub.includes('data.gov.cz/sparql'));
  // ARES klient: stará adresa restApi vrací HTML, správná je v-be/rest
  const ares = read('src/services/ares/AresApiClient.ts');
  assert.ok(ares.includes('ekonomicke-subjekty-v-be/rest'));
  assert.ok(!ares.includes('ekonomicke-subjekty-v-ares/restApi'));
});
