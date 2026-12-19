import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ECOSYSTEM_GROUPS, ECOSYSTEM_PROJECTS } from '../src/config/ecosystemProjects';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf-8');

// Všechny projekty Synthesis včetně hlavního a společného základu.
const slugs = ECOSYSTEM_PROJECTS.map((p) => p.slug);
assert.equal(new Set(slugs).size, slugs.length, 'slugy jedinečné');
for (const slug of [
  'tata-ma-pravo', 'synthesis-control', 'synthesis-id',
  'bezpecne-se-samem', 'matematika-se-samem', 'samovy-minihry',
  'cteni-se-samem', 'samuv-svet-kolem-nas', 'samovy-pohadky-a-pisnicky',
  'sam-na-cestach', 'prvni-pomoc-se-samem', 'rodinny-kalendar-a-ritualy',
  'ai-council', 'mezi-mesty',
]) assert.ok(slugs.includes(slug), `chybí projekt ${slug}`);
assert.equal(ECOSYSTEM_PROJECTS.length, 14);

// Každý projekt má informace: pro koho, co umí, platformu a stav s verzí.
for (const p of ECOSYSTEM_PROJECTS) {
  assert.ok(p.description.length > 20, `${p.slug} popis`);
  assert.ok(p.audience.length > 10, `${p.slug} pro koho`);
  assert.ok(p.features.length >= 2, `${p.slug} funkce`);
  assert.ok(p.platform.length > 3, `${p.slug} platforma`);
  assert.ok(p.statusNote.length > 10, `${p.slug} stav`);
  assert.ok(ECOSYSTEM_GROUPS.some((g) => g.key === p.group), `${p.slug} skupina`);
}
// Každá skupina má projekty a hlavní je první.
assert.equal(ECOSYSTEM_GROUPS[0].key, 'hlavni');
for (const g of ECOSYSTEM_GROUPS) {
  assert.ok(ECOSYSTEM_PROJECTS.some((p) => p.group === g.key), `skupina ${g.key} neprázdná`);
}

// Pravdivost: odkaz jen ověřený a jen u běžícího projektu;
// „připravujeme“ nikdy nemá veřejnou adresu.
for (const p of ECOSYSTEM_PROJECTS) {
  if (p.status === 'pripravujeme') {
    assert.equal(p.url, undefined, `${p.slug} bez verejneho webu`);
    assert.equal(p.apkUrl, undefined, `${p.slug} bez verejne APK`);
  }
  if (p.url) assert.ok(p.url.startsWith('https://'), `${p.slug} https web`);
  if (p.apkUrl) assert.ok(p.apkUrl.startsWith('https://'), `${p.slug} https APK`);
  // Spolecny Control a status ma kazdy projekt.
  assert.equal(p.controlUrl, 'https://control.tatovacesta.cz/', `${p.slug} control`);
  assert.equal(p.statusUrl, 'https://status.tatovacesta.cz/', `${p.slug} status`);
}
const sam = ECOSYSTEM_PROJECTS.find((p) => p.slug === 'bezpecne-se-samem')!;
assert.equal(sam.url, 'https://zachranar.tatovacesta.cz/');
assert.equal(sam.apkUrl, 'https://zachranar.tatovacesta.cz/instalace-apk.html');
assert.equal(ECOSYSTEM_PROJECTS.find((p) => p.slug === 'synthesis-control')!.url, 'https://control.tatovacesta.cz/');
const matematika = ECOSYSTEM_PROJECTS.find((p) => p.slug === 'matematika-se-samem')!;
assert.equal(matematika.status, 'bezi');
assert.equal(matematika.url, 'https://matematika.tatovacesta.cz');
assert.ok(matematika.statusNote.includes('alfa 0.1.0'));
assert.equal(matematika.apkUrl, 'https://soubory.tatovacesta.cz/matematika-se-samem/matematika-se-samem-0.9.2.apk');
// Vsechny rocniky: dnes pravdive 1.-5., rozsireni se pripravuje.
assert.ok(matematika.description.includes('všechny ročníky'));
assert.ok(matematika.description.includes('Nyní 1.–5. třída'));
assert.ok(matematika.features.some((f) => f.includes('6.–9. třída')));
const tata = ECOSYSTEM_PROJECTS.find((p) => p.slug === 'tata-ma-pravo')!;
assert.equal(tata.internalPath, '/');
assert.equal(tata.url, 'https://tatovacesta.cz/');
assert.ok(tata.statusNote.includes('2.0.2'));
assert.ok(ECOSYSTEM_PROJECTS.find((p) => p.slug === 'synthesis-id')!.statusNote.includes('pilot'));

// Stránka informace skutečně zobrazuje a API je vrací ze statického katalogu.
const page = read('src/components/public/EcosystemProjectsPage.tsx');
for (const needle of ['Pro koho:', 'Platforma:', 'Stav:', 'project.features', 'min-h-[44px]', '/api/ecosystem/projects', '🌐 Web', '📱 APK', '🎛️ Control', '📊 Status', 'project.apkUrl', 'project.controlUrl', 'project.statusUrl', 'https://status.tatovacesta.cz/']) {
  assert.ok(page.includes(needle), `stránka obsahuje ${needle}`);
}
const routes = read('src/routes/ecosystemRoutes.ts');
assert.ok(routes.includes('ECOSYSTEM_PROJECTS'));
assert.ok(routes.includes('isHttpsUrl'));

console.log('projekty-synthesis-informace PASS');
