import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { categorizeProviderStatus, getDnsRecords, addDnsRecord } from '../src/services/vercelDnsService';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

describe('DNS diagnostika', () => {
  it('kategorizuje chyby poskytovatele pravdivě', () => {
    assert.equal(categorizeProviderStatus(401).category, 'auth');
    assert.equal(categorizeProviderStatus(403).category, 'auth');
    assert.equal(categorizeProviderStatus(404).category, 'domain-not-found');
    assert.match(categorizeProviderStatus(404).hint, /jiný poskytovatel/);
    assert.equal(categorizeProviderStatus(429).category, 'rate-limit');
    assert.equal(categorizeProviderStatus(500).category, 'provider-error');
  });

  it('404 od poskytovatele vrací diagnostiku bez tajemství', async () => {
    const savedToken = process.env.VERCEL_API_TOKEN;
    const savedDomain = process.env.VERCEL_DOMAIN;
    const savedFetch = globalThis.fetch;
    process.env.VERCEL_API_TOKEN = 'test-token';
    process.env.VERCEL_DOMAIN = 'example.invalid';
    globalThis.fetch = async () => new Response('not found', { status: 404 });
    try {
      const result = await getDnsRecords();
      assert.equal(result.configured, true);
      assert.equal(result.diagnostic.category, 'domain-not-found');
      assert.equal(result.diagnostic.httpStatus, 404);
      assert.equal(result.diagnostic.provider, 'Vercel');
      assert.doesNotMatch(JSON.stringify(result), /test-token/);
      assert.ok(Array.isArray(result.publicRecords));
    } finally {
      globalThis.fetch = savedFetch;
      if (savedToken === undefined) delete process.env.VERCEL_API_TOKEN; else process.env.VERCEL_API_TOKEN = savedToken;
      if (savedDomain === undefined) delete process.env.VERCEL_DOMAIN; else process.env.VERCEL_DOMAIN = savedDomain;
    }
  });

  it('přidání záznamu posílá teamId stejně jako načtení', async () => {
    const savedTeam = process.env.VERCEL_TEAM_ID;
    const savedFetch = globalThis.fetch;
    process.env.VERCEL_TEAM_ID = 'team-123';
    let seenUrl = '';
    globalThis.fetch = async (url: any) => {
      seenUrl = String(url);
      return new Response(JSON.stringify({ id: '1' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    };
    try {
      await addDnsRecord('example.cz', 'test-token', { name: 'www', type: 'A', value: '192.0.2.1' });
      assert.match(seenUrl, /teamId=team-123/);
    } finally {
      globalThis.fetch = savedFetch;
      if (savedTeam === undefined) delete process.env.VERCEL_TEAM_ID; else process.env.VERCEL_TEAM_ID = savedTeam;
    }
  });

  it('UI zobrazuje diagnostiku a veřejný náhled', () => {
    const ui = read('src/pages/admin/DnsManagementPage.tsx');
    assert.match(ui, /diagnostic\.hint/);
    assert.match(ui, /Jmenné servery/);
    assert.match(ui, /Veřejný DNS náhled \(jen ke čtení\)/);
  });
});
