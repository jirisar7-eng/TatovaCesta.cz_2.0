import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import partnerRoutes, { adminPartnerRoutes } from '../src/routes/partnerRoutes';
import { getDnsRecords } from '../src/services/vercelDnsService';
import { getDns, addDns } from '../src/controllers/dnsController';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

function routePaths(router: any): string[] {
  return (router.stack || [])
    .filter((layer: any) => layer.route)
    .map((layer: any) => `${Object.keys(layer.route.methods).join(',').toUpperCase()} ${layer.route.path}`);
}

function mockRes() {
  const res: any = { statusCode: 200, body: null };
  res.status = (code: number) => { res.statusCode = code; return res; };
  res.json = (body: any) => { res.body = body; return res; };
  return res;
}

describe('Sponzoři/Partneři — admin routy', () => {
  it('admin router má CRUD na kořeni mountu /api/admin/partners', () => {
    const paths = routePaths(adminPartnerRoutes);
    assert.ok(paths.includes('GET /'), paths.join('; '));
    assert.ok(paths.includes('POST /'), paths.join('; '));
    assert.ok(paths.includes('PUT /:id'), paths.join('; '));
    assert.ok(paths.includes('DELETE /:id'), paths.join('; '));
    assert.ok(routePaths(partnerRoutes).includes('GET /'));
    assert.match(read('server.ts'), /app\.use\('\/api\/admin\/partners', adminPartnerRoutes\)/);
  });

  it('chyba načtení se netváří jako prázdný seznam a DB chyba není falešný úspěch', () => {
    const ui = read('src/components/admin/PartnerManager.tsx');
    assert.match(ui, /partners\.length === 0 && !loading && !error/);
    const routes = read('src/routes/partnerRoutes.ts');
    assert.doesNotMatch(routes, /Local only/);
    assert.match(routes, /status\(503\)/);
  });
});

describe('DNS — prázdný/chybový stav', () => {
  it('bez nastaveného přístupu vrací configured=false a obecnou hlášku bez interních detailů', async () => {
    const saved = process.env.VERCEL_API_TOKEN;
    delete process.env.VERCEL_API_TOKEN;
    try {
      const result = await getDnsRecords();
      assert.equal(result.configured, false);
      assert.deepEqual(result.records, []);
      assert.ok(result.error);
      assert.doesNotMatch(result.error!, /VERCEL|\.env|token/i);

      const res = mockRes();
      await getDns({} as any, res);
      assert.equal(res.statusCode, 503);
      assert.equal(res.body.configured, false);

      const addRes = mockRes();
      await addDns({ body: { name: 'www', type: 'A', value: '192.0.2.1' } } as any, addRes);
      assert.equal(addRes.statusCode, 503);
      assert.doesNotMatch(addRes.body.error, /VERCEL|\.env|token/i);
    } finally {
      if (saved !== undefined) process.env.VERCEL_API_TOKEN = saved;
    }
  });

  it('UI má loading, chybový i prázdný stav a žádný placeholder', () => {
    const ui = read('src/pages/admin/DnsManagementPage.tsx');
    assert.match(ui, /Načítám DNS záznamy/);
    assert.match(ui, /Zatím tu nejsou žádné DNS záznamy/);
    assert.match(ui, /Žádný záznam neodpovídá hledání/);
    assert.doesNotMatch(ui, /YOUR_VPS|Failed to/);
    const controller = read('src/controllers/dnsController.ts');
    assert.doesNotMatch(controller, /Vracíme vždy 200/);
    assert.match(controller, /status\(result\.configured \? 502 : 503\)/);
  });
});

describe('GitHub Publisher — fail-closed bez nastaveného přístupu', () => {
  it('UI nemá aktivní nebezpečná tlačítka ani interní detaily', () => {
    const ui = read('src/components/admin/GitHubPublisher.tsx');
    assert.doesNotMatch(ui, /disabled=\{false\}/);
    assert.doesNotMatch(ui, /handleExecuteForcePush|showForceModal|POTVRDIT FORCE PUSH/);
    assert.doesNotMatch(ui, /GITHUB_TOKEN|system\.github/);
    assert.match(ui, /disabled=\{!canPublish/);
    assert.match(ui, /Publikování na GitHub není na serveru nastavené/);
    assert.doesNotMatch(ui, /úspěšně synchronizovány/);
  });

  it('server akce bez přístupu odmítne a force-push zůstává vypnutý', () => {
    const routes = read('src/routes/adminSystemRoutes.ts');
    assert.match(routes, /requireGithubConfigured/);
    assert.match(routes, /'\/api\/admin\/github\/push'[^;]*requireGithubConfigured/);
    assert.match(routes, /'\/api\/admin\/github\/copilot\/push'[^;]*requireGithubConfigured/);
    assert.match(routes, /force-push[\s\S]{0,300}status\(403\)/);
    assert.match(routes, /hasToken: config\.tokenConfigured/);
    assert.match(routes, /repository: config\.repository/);
  });
});
