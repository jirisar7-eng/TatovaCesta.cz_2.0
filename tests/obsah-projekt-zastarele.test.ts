import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

test('majitel (SUPER_ADMIN_OWNER) má přístup k API Obsah & Projekt, jinak vidí samé nuly', () => {
  assert.ok(read('src/routes/projectControlRoutes.ts').includes("'SUPER_ADMIN_OWNER'"));
});

test('srovnávací matice netvrdí 100 % produkce ani oficiální kalkulačku', () => {
  const tab = read('src/components/admin/contentProject/ComparisonTab.tsx');
  assert.ok(!tab.includes('100% PRODUKCE'));
  assert.ok(!tab.includes('Oficiální kalkulačka'));
  assert.ok(!tab.includes('Mobilní PWA offline režim (IndexedDB)'));
  assert.ok(tab.includes('NOT PRODUCTION READY'));
  assert.ok(tab.includes('19. 12. 2026'));
});

test('hlavička a přehled neuvádějí FÁZI 19 ani plné ověření', () => {
  const header = read('src/components/admin/contentProject/HeaderSection.tsx');
  const overview = read('src/components/admin/contentProject/OverviewTab.tsx');
  assert.ok(!header.includes('FÁZE 19'));
  assert.ok(header.includes('VERZE 2.0.2'));
  assert.ok(!overview.includes('plně funkčních a ověřených'));
  assert.ok(!overview.includes('Oficiální tabulky'));
});

test('katalog netvrdí stoprocentní úplnost', () => {
  const catalogs = read('src/services/projectControlCatalogs.ts');
  assert.ok(!catalogs.includes('completenessPercent: 100'));
  assert.ok(!catalogs.includes('Oficiální metodika'));
});
