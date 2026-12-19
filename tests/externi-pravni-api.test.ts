import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { EurLexConnector, eurLexSearchTerm, parseEurLexBindings } from '../src/services/externalLegal/eurLexConnector';
import { HudocConnector, buildHudocQuery, hudocPhrase, parseHudocResults } from '../src/services/externalLegal/hudocConnector';
import { IsdsConnector, isValidBoxId, parseIsdsOvmXml } from '../src/services/externalLegal/isdsConnector';

const jsonRes = (body: any, ok = true, status = 200) => ({ ok, status, json: async () => body });

test('EUR-Lex: české téma se přeloží a corrigenda se vyřadí', () => {
  assert.equal(eurLexSearchTerm('rodičovská odpovědnost'), 'parental responsibility');
  assert.equal(eurLexSearchTerm('výživné'), 'maintenance obligations');
  const items = parseEurLexBindings({ results: { bindings: [
    { celex: { value: '32019R1111' }, title: { value: 'Nařízení Rady (EU) 2019/1111' }, date: { value: '2019-06-25' } },
    { celex: { value: '32009R0004R(01)' }, title: { value: 'Oprava' }, date: { value: '2011-05-18' } },
  ] } });
  assert.equal(items.length, 1);
  assert.match(items[0].url, /eur-lex\.europa\.eu.*CELEX:32019R1111/);
  assert.match(items[0].sourceLabel, /externí zdroj/);
});

test('EUR-Lex: cache a pravdivá chyba bez vymyšlených dat', async () => {
  let calls = 0;
  const ok = new EurLexConnector(async () => { calls++; return jsonRes({ results: { bindings: [
    { celex: { value: '32009R0004' }, titleCs: { value: 'Nařízení o výživném' }, date: { value: '2008-12-18' } },
  ] } }); });
  const first = await ok.search('výživné');
  const second = await ok.search('výživné');
  assert.equal(first.success, true);
  assert.equal(second.isCached, true);
  assert.equal(calls, 1);

  const broken = new EurLexConnector(async () => { throw new Error('síť'); });
  const failed = await broken.search('výživné');
  assert.equal(failed.success, false);
  assert.deepEqual(failed.data, []);
  assert.match(failed.error || '', /eur-lex\.europa\.eu/);
});

test('HUDOC: dotaz článek 8 + ČR, parsování metadat a odkazu', async () => {
  assert.equal(hudocPhrase('péče o dítě'), 'child custody');
  const q = buildHudocQuery('child custody', { czechOnly: true });
  assert.match(q, /article:"8"/);
  assert.match(q, /respondent:"CZE"/);
  const items = parseHudocResults({ results: [{ columns: {
    itemid: '001-123456', docname: 'CASE OF X v. THE CZECH REPUBLIC',
    appno: '12345/20', judgementdate: '09/04/2026 00:00:00', article: '8', respondent: 'CZE',
  } }] });
  assert.equal(items[0].date, '2026-04-09');
  assert.equal(items[0].url, 'https://hudoc.echr.coe.int/eng?i=001-123456');

  let seenUrl = '';
  const connector = new HudocConnector(async (url: string) => { seenUrl = url; return jsonRes({ results: [] }); });
  const result = await connector.search('rodinný život', { czechOnly: true });
  assert.equal(result.success, true);
  assert.match(decodeURIComponent(seenUrl), /respondent:"CZE"/);
});

test('ISDS: parsování OVM XML, ověření ID/IČO/názvu, gzip i cache', async () => {
  const xml = `<list><box><id>5h6abkg</id><type>OVM</type><name><tradeName>Okresní soud v Pardubicích</tradeName></name><ico>00024988</ico><address><city>Pardubice</city></address></box></list>`;
  assert.equal(parseIsdsOvmXml(xml)[0].id, '5h6abkg');
  assert.equal(isValidBoxId('5H6ABKG'), true);
  assert.equal(isValidBoxId('kratke'), false);

  let calls = 0;
  const gz = zlib.gzipSync(Buffer.from(xml));
  const connector = new IsdsConnector(async () => {
    calls++;
    return { ok: true, status: 200, arrayBuffer: async () => gz.buffer.slice(gz.byteOffset, gz.byteOffset + gz.byteLength) };
  });
  const byName = await connector.verify({ name: 'okresni soud v pardubicich' });
  assert.equal(byName.found, true);
  assert.equal(byName.matches[0].ico, '00024988');
  const byId = await connector.verify({ id: '5h6abkg' });
  assert.equal(byId.found, true);
  assert.equal(byId.isCached, true);
  assert.equal(calls, 1);
  const missing = await connector.verify({ id: 'zzzzzzz' });
  assert.equal(missing.success, true);
  assert.equal(missing.found, false);
});

test('Externí zdroje: trasy, administrace, manuál a changelog', () => {
  const routes = fs.readFileSync('src/routes/externalLegalRoutes.ts', 'utf8');
  assert.match(routes, /\/admin\/external-legal\/status/);
  assert.match(routes, /requireRole\('ADMIN'\)/);
  const dashboard = fs.readFileSync('src/components/admin/AdminDashboard.tsx', 'utf8');
  assert.match(dashboard, /ExternalLegalPanel/);
  const panel = fs.readFileSync('src/components/admin/ExternalLegalPanel.tsx', 'utf8');
  assert.match(panel, /externí obsah s odkazem na/);
  assert.match(panel, /min-h-11/);
  const manual = fs.readFileSync('src/config/userManual.ts', 'utf8');
  assert.match(manual, /EUR-Lex a HUDOC/);
  const changelog = fs.readFileSync('src/config/changelog.ts', 'utf8');
  assert.match(changelog, /EUR-Lex, HUDOC a ověření datové schránky/);
});
