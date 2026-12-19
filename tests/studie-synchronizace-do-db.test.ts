import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { publishedSeedStudies, seedStudyAction, seedStudyPdfUrl } from '../src/services/studiesSync';

// E2E 19. 12. 2026: /api/cms/studies?status=PUBLISHED v produkci vracelo
// prázdný seznam, protože publikované studie žily jen v in-memory seedu
// a do Prisma DB se nikdy nesynchronizovaly.

// Seed obsahuje publikované studie s povinnými údaji a unikátními slugy.
const studies = publishedSeedStudies();
assert.ok(studies.length >= 19, `seed má aspoň 19 publikovaných studií (má ${studies.length})`);
assert.equal(new Set(studies.map((s) => s.slug)).size, studies.length, 'slugy studií jsou unikátní');
for (const s of studies) {
  assert.ok(s.title && s.authors && s.category, `${s.slug} má titulek, autory a kategorii`);
  assert.equal(s.status, 'PUBLISHED', `${s.slug} je publikovaná`);
}

// Akce synchronizace: chybějící vytvořit, nezměněnou nepublikovanou
// publikovat, upravenou z administrace nepřepisovat.
const seed = studies[0];
assert.equal(seedStudyAction(null, seed), 'create');
assert.equal(seedStudyAction(undefined, seed), 'create');
assert.equal(seedStudyAction({ status: 'DRAFT', title: seed.title, authors: seed.authors }, seed), 'publish');
assert.equal(seedStudyAction({ status: 'PUBLISHED', title: seed.title, authors: seed.authors }, seed), 'keep');
assert.equal(seedStudyAction({ status: 'DRAFT', title: 'Upravený titulek', authors: seed.authors }, seed), 'keep');
assert.equal(seedStudyAction({ status: 'ARCHIVED', title: seed.title, authors: 'Jiní autoři' }, seed), 'keep');

// Neověřené lokální /uploads PDF se do DB nezapisuje (rozbité stažení),
// externí PDF adresa ano.
assert.equal(seedStudyPdfUrl({ ...seed, pdfUrl: '/uploads/studies/x.pdf' }), undefined);
assert.equal(seedStudyPdfUrl({ ...seed, pdfUrl: undefined }), undefined);
assert.equal(seedStudyPdfUrl({ ...seed, pdfUrl: 'https://example.org/x.pdf' }), 'https://example.org/x.pdf');

// Synchronizace je zapojená při startu serveru vedle článků.
const server = readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
assert.ok(server.includes('ensurePublishedSeedStudies'), 'server.ts volá ensurePublishedSeedStudies');

console.log('studie-synchronizace-do-db: PASS');
