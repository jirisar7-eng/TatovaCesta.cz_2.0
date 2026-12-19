import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  canSeeUnpublished, publicStatusFilter, isVisibleStatus,
} from '../src/utils/publishedVisibility';

// Minimalizace API (19. 12. 2026): z veřejných endpointů se čtou jen
// vhodné informace — publikovaný obsah a údaje potřebné k zobrazení.
// Koncepty, interní konfigurace, ID autorů a auditní data ven nepatří.

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

// Stavové kolekce: veřejnost vždy jen PUBLISHED, i když si vyžádá DRAFT.
assert.equal(publicStatusFilter(undefined, 'DRAFT'), 'PUBLISHED');
assert.equal(publicStatusFilter({ role: 'USER' }, undefined), 'PUBLISHED');
assert.equal(publicStatusFilter({ role: 'ADMIN' }, 'DRAFT'), 'DRAFT');
assert.equal(publicStatusFilter({ role: 'SUPER_ADMIN_OWNER' }, undefined), undefined);
assert.equal(isVisibleStatus({ status: 'PUBLISHED' }, undefined), true);
assert.equal(isVisibleStatus({ status: 'DRAFT' }, undefined), false);
assert.equal(isVisibleStatus({ status: 'ARCHIVED' }, { role: 'USER' }), false);
assert.equal(isVisibleStatus({ status: 'DRAFT' }, { role: 'SUPER_ADMIN_OWNER' }), true);
assert.equal(isVisibleStatus(null, { role: 'ADMIN' }), false);
assert.equal(canSeeUnpublished({ role: 'SUPER_ADMIN_OWNER' }), true);

// Akademie: všech 6 kolekcí filtruje status a detail hlídá viditelnost.
const academy = read('src/routes/academyRoutes.ts');
assert.equal((academy.match(/publicStatusFilter\(\(req as any\)\.user, status as string\)/g) || []).length, 6);
assert.equal((academy.match(/isVisibleStatus\(/g) || []).length, 12);
assert.ok(!academy.includes('status: status as string,'));

// Vlastní moduly: ?all=true už neaktivní moduly neodhalí, detail také ne.
const custom = read('src/routes/customModuleRoutes.ts');
assert.ok(custom.includes('getAllCustomModules(true)'));
assert.ok(!custom.includes("req.query.all"));
assert.equal((custom.match(/!moduleItem\.isActive/g) || []).length, 2);
assert.ok(custom.includes('toPublicCustomModule'));

// Fórum: interní userId autora se veřejně neposílá, žádný spread záznamu.
const forum = read('src/routes/forumRoutes.ts');
assert.ok(!/userId:\s*(t|p|dbThread)\.userId/.test(forum));
assert.ok(!forum.includes('...t,') && !forum.includes('...localThread'));
assert.ok(forum.includes('toPublicThread'));

// Partneři a novinky: whitelist DTO, nepublikovaná novinka = 404.
const partners = read('src/routes/partnerRoutes.ts');
assert.ok(partners.includes('dbPartners.map(toPublicPartner)'));
assert.ok(partners.includes('fallbackPartners.map(toPublicPartner)'));
const news = read('src/routes/newsRoutes.ts');
assert.ok(news.includes("newsItem.published === false && !canSeeUnpublished"));

// Šablony stránek používá jen administrace — GET není veřejný.
const templates = read('src/routes/templateRoutes.ts');
assert.ok(templates.includes("router.get('/', requireAuth as any, requireRole('ADMIN')"));
assert.ok(templates.includes("router.get('/:id', requireAuth as any, requireRole('ADMIN')"));

// Texty/témata/moduly: neaktivní a nepublic položky i konfigurace
// modulů (vč. týmové znalostní báze) vidí jen administrace.
const content = read('src/routes/contentConfigRoutes.ts');
assert.ok(content.includes("texts.filter((t: any) => t.active !== false).map(toPublicText)"));
assert.ok(content.includes('themes.filter((t: any) => t.active)'));
assert.ok(content.includes("modules.filter((m: any) => m.public !== false).map(toPublicModule)"));
assert.ok(content.includes("(moduleData as any).public === false && !isAdminLike(req)"));
assert.ok(!content.split('const toPublicModule')[1].split('});')[0].includes('config'));

// Právní dokumenty veřejně: jen publikované, bez historie verzí/autora.
const legal = read('src/routes/legalGdprRoutes.ts');
assert.ok(legal.includes("docs.filter((d: any) => d.status === 'PUBLISHED').map(toPublicLegalDoc)"));
assert.ok(legal.includes('ComplianceService.getPublishedDoc(req.params.slug)'));
assert.ok(!legal.includes('getDocByKey(req.params.slug)'));

// Subjekt lookup vrací veřejné DTO, ne celý záznam.
const subjekty = read('src/routes/subjektRoutes.ts');
assert.ok(subjekty.includes('toPublicSubjektDto(court, false)'));

// Audit logy státní správy nejsou veřejné, health je jen souhrn.
const state = read('src/routes/stateRoutes.ts');
assert.ok(state.includes("router.get('/api/state-admin/audits', requireAuth as any, requireRole('ADMIN')"));
const healthBlock = state.split("router.get('/api/state-admin/health'")[1].split('});')[0];
assert.ok(!healthBlock.includes('...health'));
assert.ok(healthBlock.includes('status: health.status'));

console.log('api-minimalizace-vhodne-informace: OK');
