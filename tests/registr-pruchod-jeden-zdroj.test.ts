import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { cleanRegistrText, cleanSubjekty, compareSubjektyByRating } from '../src/utils/registrSubjektu';
import { ENTITY_CONFIG } from '../src/config/entityConfig';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

test('mezera za titulem všude: Mgr.Adam -> Mgr. Adam i u pracovníků', () => {
  assert.equal(cleanRegistrText('Mgr.Adam Novák'), 'Mgr. Adam Novák');
  assert.equal(cleanRegistrText('JUDr.Petr Svoboda'), 'JUDr. Petr Svoboda');
  const [s] = cleanSubjekty([{ type: 'OSPOD', name: 'OSPOD X', city: 'X', pracovnici: [{ jmeno: 'Bc.Jana Malá' }] }]);
  assert.equal(s.pracovnici[0].jmeno, 'Bc. Jana Malá');
});

test('duplicity se slučují stejně pro registr, mapu i API (408 vs 405)', () => {
  const items = [
    { type: 'SOUD', name: 'Okresní soud v Pardubicích', city: 'Pardubice', reviewCount: 0 },
    { type: 'SOUD', name: 'Okresní soud v Pardubicích', city: 'Pardubice', phone: '+420 466 750 111', lat: 50.03, lng: 15.78, reviewCount: 2, avgRating: 4 },
    { type: 'SOUD', name: 'Okresní soud v Chrudimi', city: 'Chrudim', reviewCount: 0 },
  ];
  const cleaned = cleanSubjekty(items);
  assert.equal(cleaned.length, 2);
  const pardubice = cleaned.find((s) => s.city === 'Pardubice');
  assert.equal(pardubice.phone, '+420 466 750 111');
  assert.equal(pardubice.reviewCount, 2);
  // server počítá přehled ze stejného deduplikovaného seznamu
  const core = read('src/services/subjekt/subjektCore.ts');
  assert.ok(core.includes('cleanSubjekty(verified)'));
  assert.ok(core.includes('cleanSubjekty(list)') || core.includes('cleanSubjekty(mapped)'));
  // mapa používá stejné čištění jako registr
  assert.ok(read('src/components/public/mapa/useMapaSubjektu.ts').includes('cleanSubjekty'));
});

test('řazení podle hodnocení: bez recenzí (0) dál podle názvu', () => {
  const items = [
    { name: 'Zeta', avgRating: 5, reviewCount: 0 },
    { name: 'Alfa', avgRating: 0, reviewCount: 0 },
    { name: 'Beta', avgRating: 3, reviewCount: 2 },
    { name: 'Gama', avgRating: 4.5, reviewCount: 1 },
  ];
  const sorted = [...items].sort(compareSubjektyByRating).map((i) => i.name);
  assert.deepEqual(sorted, ['Gama', 'Beta', 'Alfa', 'Zeta']);
});

test('nové kategorie průchodu: enum, migrace, config, typy, formuláře z configu', () => {
  const nove = [
    'INTERVENCNI_CENTRUM', 'KRIZOVE_CENTRUM', 'AZYLOVY_DUM',
    'PEDAGOGICKO_PSYCHOLOGICKA_PORADNA', 'STREDISKO_VYCHOVNE_PECE',
    'DETSKY_DOMOV', 'SOCIALNE_AKTIVIZACNI_SLUZBA', 'PROBACNI_STREDISKO',
  ];
  const migrace = read('prisma/migrations/20261219_registr_pruchod_kategorie_zdroj/migration.sql');
  for (const t of nove) {
    assert.ok(read('prisma/schema.prisma').includes(t), t);
    assert.ok(migrace.includes(`'${t}'`), t);
    assert.ok((ENTITY_CONFIG as any)[t]?.label, t);
    assert.ok(read('src/types/schemaUi.ts').includes(`'${t}'`), t);
  }
  // zdroj ověření subjektu i pracovníka
  assert.ok(migrace.includes('"sourceUrl"'));
  assert.ok(read('prisma/schema.prisma').includes('sourceCheckedAt'));
  // formuláře i administrace berou kategorie z ENTITY_CONFIG (jeden zdroj pravdy)
  for (const f of [
    'src/components/public/registr/RegistrAddSubjektModal.tsx',
    'src/components/admin/subjekty/SubjektEditModal.tsx',
    'src/components/admin/subjekty/SubjektListSection.tsx',
    'src/components/private/UserSubmissionsTab.tsx',
  ]) {
    assert.ok(read(f).includes('ENTITY_CONFIG'), f);
  }
});
