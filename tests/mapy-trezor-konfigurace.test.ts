import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EXPECTED_SECRETS, BOOTSTRAP_SECRETS, VAULT_SECRETS, findExpectedSecret } from '../src/services/secretCatalog';
import { resolveFromSources } from '../src/services/vaultConfigService';
import { MapyService, parseMapyGeocode } from '../src/services/mapyService';

test('Katalog tajemství: aliasy jedinečné, bootstrap minimum pravdivé', () => {
  const aliases = EXPECTED_SECRETS.map((s) => s.alias);
  assert.equal(new Set(aliases).size, aliases.length);
  assert.deepEqual(BOOTSTRAP_SECRETS.map((s) => s.alias),
    ['SECRET_VAULT_KEY', 'DATABASE_URL', 'JWT_SECRET', 'TOTP_ENCRYPTION_KEY', 'POSTGRES_PASSWORD']);
  for (const alias of ['MAPY_API_KEY', 'GEOAPIFY_API_KEY', 'ESBIRKA_API_KEY', 'GEMINI_API_KEY',
    'GROQ_API_KEY', 'XAI_API_KEY', 'SMTP_PASS', 'GITHUB_TOKEN', 'GOOGLE_CLIENT_SECRET',
    'MICROSOFT_CLIENT_SECRET', 'WEBHOOK_SECRET', 'SYNTHESIS_API_KEY']) {
    assert.ok(findExpectedSecret(alias), alias);
    assert.ok(!findExpectedSecret(alias)?.bootstrap, alias);
  }
  assert.ok(VAULT_SECRETS.length >= 15);
});

test('Řešení tajemství: trezor má přednost, .env je fallback', () => {
  assert.deepEqual(resolveFromSources('z-trezoru', { MAPY_API_KEY: 'z-env' } as any, ['MAPY_API_KEY']),
    { value: 'z-trezoru', source: 'vault' });
  assert.deepEqual(resolveFromSources(null, { MAPY_API_KEY: 'z-env' } as any, ['MAPY_API_KEY']),
    { value: 'z-env', source: 'env' });
  assert.deepEqual(resolveFromSources(null, {} as any, ['MAPY_API_KEY']),
    { value: null, source: 'missing' });
});

test('Mapy.cz: geokódování s klíčem z trezoru, cache, klíč nikde ven', async () => {
  const urls: string[] = [];
  const service = new MapyService(
    async (url: string) => {
      urls.push(url);
      return { ok: true, status: 200, json: async () => ({ items: [{ name: 'Masarykovo náměstí 25', position: { lat: 50.03905, lon: 15.56064 } }] }) };
    },
    async () => ({ value: 'TAJNY-KLIC', source: 'vault' }),
  );
  const first = await service.geocode('Masarykovo náměstí 25, Přelouč');
  assert.equal(first?.source, 'mapy');
  assert.equal(first?.lat, 50.03905);
  const second = await service.geocode('Masarykovo náměstí 25, Přelouč');
  assert.equal(second?.cached, true);
  assert.equal(urls.length, 1);
  const status = await service.status();
  assert.equal(status.configured, true);
  assert.equal(status.keySource, 'vault');
  assert.ok(!JSON.stringify(status).includes('TAJNY-KLIC'));
  assert.equal(parseMapyGeocode({ items: [] }), null);
});

test('Mapy.cz bez klíče: pravdivě nenastaveno a fallback Nominatim', async () => {
  const service = new MapyService(
    async (url: string) => {
      assert.match(url, /nominatim\.openstreetmap\.org/);
      return { ok: true, status: 200, json: async () => [{ lat: '50.03905', lon: '15.56064', display_name: 'Přelouč' }] };
    },
    async () => ({ value: null, source: 'missing' }),
  );
  const result = await service.geocode('Masarykovo náměstí 25, Přelouč');
  assert.equal(result?.source, 'nominatim');
  const status = await service.status();
  assert.equal(status.configured, false);
  assert.match(status.note, /není nastavený/);
  const reverse = await service.reverseGeocode(50.03905, 15.56064);
  assert.equal(reverse?.source, 'nominatim');
  assert.equal(await service.reverseGeocode(999, 0), null);
});

test('Trezor konfigurace: zapojení serveru, tras, UI, manuálu a changelogu', () => {
  const server = fs.readFileSync('server.ts', 'utf8');
  assert.match(server, /loadVaultSecretsIntoEnv/);
  const routes = fs.readFileSync('src/routes/secretVaultRoutes.ts', 'utf8');
  assert.match(routes, /secret-vault\/catalog/);
  assert.match(routes, /secret-vault\/migrate-env/);
  assert.match(routes, /requireVaultOwner/);
  // Agentní část dál jen zápis, žádné čtení trezoru tokenem.
  assert.match(routes, /agent\/vault\/deposit/);
  assert.doesNotMatch(routes, /agent\/vault\/(list|reveal|catalog)/);
  const subjekt = fs.readFileSync('src/routes/subjektRoutes.ts', 'utf8');
  assert.match(subjekt, /mapyService\.geocode/);
  assert.match(subjekt, /reverse-geocode/);
  assert.doesNotMatch(subjekt, /process\.env\.MAPY_API_KEY/);
  const panel = fs.readFileSync('src/components/admin/SecretCatalogPanel.tsx', 'utf8');
  assert.match(panel, /nikdy nezobrazují/);
  assert.match(panel, /Přesunout do trezoru/);
  assert.match(fs.readFileSync('src/config/userManual.ts', 'utf8'), /Trezor tajemství a Mapy\.cz/);
  assert.match(fs.readFileSync('src/config/changelog.ts', 'utf8'), /všechna tajemství do trezoru/);
  assert.match(fs.readFileSync('docs/trezor-tajemstvi-majitele.md', 'utf8'), /Bootstrap minimum/);
  const migration = fs.readFileSync('prisma/migrations/20261219_trezor_alias_a_pouziti/migration.sql', 'utf8');
  assert.match(migration, /lastUsedAt/);
});
