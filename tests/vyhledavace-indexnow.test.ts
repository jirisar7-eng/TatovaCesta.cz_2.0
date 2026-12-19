import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH, indexNowPayload } from '../src/services/indexNow';
import { AiContextService } from '../src/services/aiContextService';

assert.match(INDEXNOW_KEY, /^[a-zA-Z0-9-]{8,128}$/);
assert.equal(INDEXNOW_KEY_PATH, `/${INDEXNOW_KEY}.txt`);
const payload = indexNowPayload('tatovacesta.cz', ['https://tatovacesta.cz/']);
assert.equal(payload.keyLocation, `https://tatovacesta.cz/${INDEXNOW_KEY}.txt`);

const seo = readFileSync('src/routes/seoRoutes.ts', 'utf8');
assert.ok(seo.includes('INDEXNOW_KEY_PATH'), 'klíč se servíruje na kořeni webu');
const script = readFileSync('scripts/indexnow-submit.mjs', 'utf8');
assert.ok(script.includes('api.indexnow.org') && script.includes('search.seznam.cz'));

const robots = AiContextService.generateRobotsTxt('https://tatovacesta.cz');
assert.ok(robots.includes('Sitemap: https://tatovacesta.cz/sitemap.xml'));
assert.ok(robots.includes('Disallow: /portal/'));

const sitemap = await AiContextService.generateSitemapXml('https://tatovacesta.cz');
assert.ok(sitemap.includes('<loc>https://tatovacesta.cz/</loc>'));
for (const alias of ['home', 'domu', 'about', 'profile', 'news', 'sponzori', 'ai-assistant']) {
  assert.ok(!sitemap.includes(`<loc>https://tatovacesta.cz/${alias}</loc>`), `alias ${alias} nesmí být v sitemap`);
}
assert.ok(!sitemap.includes('/portal/') && !sitemap.includes('/administrace/'));
console.log('vyhledavace-indexnow: PASS');
