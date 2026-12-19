import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { registrRozsireniSubjekty } from '../src/data/registrRozsireni';
import { SubjektServiceCore } from '../src/services/subjekt/subjektCore';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

test('rozšíření registru: policie, státní zastupitelství a instituce s ověřenými adresami', () => {
  const byType = (t: string) => registrRozsireniSubjekty.filter((s) => s.type === t);
  assert.equal(byType('POLICIE').length, 14);
  assert.equal(byType('STATNI_ZASTUPITELSTVI').length, 11);
  assert.equal(byType('STATNI_INSTITUCE').length, 3);
  // každý kraj má krajské ředitelství policie
  assert.equal(new Set(byType('POLICIE').map((s) => s.region)).size, 14);
  for (const s of registrRozsireniSubjekty) {
    assert.ok(s.name && s.city && s.region && s.address, `chybí údaj u ${s.name}`);
    assert.match(s.website, /^https:\/\//);
    // žádné vymyšlené telefony/e-maily v seedu
    assert.ok(!('phone' in s) && !('email' in s));
  }
  assert.ok(registrRozsireniSubjekty.some((s) => s.name.includes('mezinárodněprávní ochranu dětí')));
  assert.ok(registrRozsireniSubjekty.some((s) => s.name.includes('veřejného ochránce práv')));
});

test('nové kategorie jsou v enumu, migraci, konfiguraci i formulářích', () => {
  for (const t of ['POLICIE', 'STATNI_ZASTUPITELSTVI', 'STATNI_INSTITUCE']) {
    assert.ok(read('prisma/schema.prisma').includes(t), t);
    assert.ok(read('prisma/migrations/20261219_registr_rozsireni_kategorie/migration.sql').includes(t), t);
    assert.ok(read('src/config/entityConfig.ts').includes(`${t}:`), t);
    assert.ok(read('src/types/schemaUi.ts').includes(`'${t}'`), t);
    // formuláře odvozují volby z ENTITY_CONFIG, kategorie v něm je výše
    assert.ok(read('src/components/public/registr/RegistrAddSubjektModal.tsx').includes('ENTITY_CONFIG'), t);
    assert.ok(read('src/components/admin/subjekty/SubjektEditModal.tsx').includes('ENTITY_CONFIG'), t);
  }
  // synchronizace do DB při startu, existující záznamy se nepřepisují
  assert.ok(read('server.ts').includes('ensureRegistrRozsireniSubjekty()'));
  const sync = read('src/services/subjektySync.ts');
  // průchod 19. 12. 2026: hromadný createMany chybějících podle dedupe
  // klíče, existujícím se doplní jen chybějící souřadnice/zdroj
  assert.ok(sync.includes('createMany'));
  assert.ok(sync.includes('subjektDedupeKey'));
  // rozšíření samo nic nemaže; update patří jen opravám odborníků
  assert.ok(!sync.includes('.delete('));
});

test('hledání v registru funguje bez diakritiky a víceslovně', () => {
  const usti = { name: 'Krajské ředitelství policie Ústeckého kraje', city: 'Ústí nad Labem', region: 'Ústecký kraj' };
  assert.ok(SubjektServiceCore.matchesSearch(usti, 'policie usti'));
  assert.ok(SubjektServiceCore.matchesSearch(usti, 'ÚSTÍ'));
  assert.ok(!SubjektServiceCore.matchesSearch(usti, 'policie brno'));
  const ospod = { name: 'OSPOD Přelouč', city: 'Přelouč', region: 'Pardubický kraj' };
  assert.ok(SubjektServiceCore.matchesSearch(ospod, 'ospod prelouč'));
});

test('registr umí počty podle kategorie a přímý odkaz na kategorii', () => {
  assert.ok(read('src/routes/subjektRoutes.ts').includes("router.get('/prehled'"));
  assert.ok(read('src/services/subjekt/subjektCore.ts').includes('getSubjektCounts'));
  const hook = read('src/components/public/registr/useRegistrSubjektu.ts');
  assert.ok(hook.includes("searchParams.get('type')") || hook.includes('URLSearchParams(window.location.search)'));
  assert.ok(hook.includes('/api/subjekty/prehled'));
  const header = read('src/components/public/registr/RegistrHeader.tsx');
  assert.ok(header.includes('counts.byType'));
  assert.ok(header.includes('Řadit podle názvu'));
  assert.ok(header.includes('Jen s telefonem nebo e-mailem'));
});
