import assert from 'node:assert/strict';
import test from 'node:test';
import { registrPruchodSubjekty, registrOpravySubjektu } from '../src/data/registr';
import {
  defaultOspodSubjekty,
  defaultNonOspodSubjekty,
  defaultRegistrRozsireniSubjekty,
  defaultRegistrOdbornici,
  defaultRegistrPruchodSubjekty,
} from '../src/services/dbStore/subjekty';
import { cleanSubjekty, subjektDedupeKey } from '../src/utils/registrSubjektu';

// Průchod registrem 19. 12. 2026: data z oficiálních seznamů
// (verejnazaloba.cz, ČAK zaměření 33, registr MPSV, rejstřík MŠMT,
// justice.cz) a jeden zdroj pravdy pro registr, mapu i API.

test('seed průchodu: počty podle kategorií, zdroj a datum u každého', () => {
  assert.equal(registrPruchodSubjekty.length, 3207);
  const byType: Record<string, number> = {};
  for (const s of registrPruchodSubjekty) {
    byType[s.type] = (byType[s.type] || 0) + 1;
    assert.ok(s.name && s.city && s.region, JSON.stringify(s));
    assert.ok(s.sourceUrl && s.sourceCheckedAt === '2026-12-19', s.name);
    if (s.lat != null && s.lng != null) {
      assert.ok(s.lat > 48.5 && s.lat < 51.1 && s.lng > 12 && s.lng < 18.9, `${s.name} ${s.lat},${s.lng}`);
    }
  }
  assert.deepEqual(byType, {
    STATNI_ZASTUPITELSTVI: 86,
    ADVOKAT: 1318,
    INTERVENCNI_CENTRUM: 55,
    KRIZOVE_CENTRUM: 117,
    AZYLOVY_DUM: 133,
    SOCIALNE_AKTIVIZACNI_SLUZBA: 467,
    PORADNA_CHARITA: 380,
    PEDAGOGICKO_PSYCHOLOGICKA_PORADNA: 355,
    STREDISKO_VYCHOVNE_PECE: 99,
    DETSKY_DOMOV: 195,
    SOUD: 2,
  });
  // bez souřadnic jen utajené adresy MPSV a 2 dětské domovy
  assert.equal(registrPruchodSubjekty.filter((s) => s.lat == null).length, 32);
});

test('seed nemá duplicitní dedupe klíče (registr = mapa = API)', () => {
  const keys = registrPruchodSubjekty.map((s) => subjektDedupeKey(s as any));
  assert.equal(new Set(keys).size, keys.length);
});

test('fallback = jeden zdroj pravdy: 3606 ověřených, 3574 na mapě', () => {
  const all = [
    ...defaultOspodSubjekty,
    ...defaultNonOspodSubjekty,
    ...defaultRegistrRozsireniSubjekty,
    ...defaultRegistrOdbornici,
    ...defaultRegistrPruchodSubjekty,
  ];
  const verified = cleanSubjekty(all.filter((s: any) => s.status === 'VERIFIED') as any);
  assert.equal(verified.length, 3606);
  const byType: Record<string, number> = {};
  for (const s of verified) byType[s.type] = (byType[s.type] || 0) + 1;
  assert.deepEqual(byType, {
    OSPOD: 227,
    SOUD: 109,
    POLICIE: 14,
    STATNI_ZASTUPITELSTVI: 97,
    STATNI_INSTITUCE: 3,
    ZNALEC: 11,
    ADVOKAT: 1330,
    PORADNA_CHARITA: 394,
    INTERVENCNI_CENTRUM: 55,
    KRIZOVE_CENTRUM: 117,
    AZYLOVY_DUM: 133,
    SOCIALNE_AKTIVIZACNI_SLUZBA: 467,
    PEDAGOGICKO_PSYCHOLOGICKA_PORADNA: 355,
    STREDISKO_VYCHOVNE_PECE: 99,
    DETSKY_DOMOV: 195,
  });
  // mapa zobrazí podmnožinu se souřadnicemi, registr všechny
  assert.equal(verified.filter((s: any) => s.lat && s.lng).length, 3574);
  // starý neověřený seed zůstává mimo veřejný registr
  assert.equal(all.filter((s: any) => s.status !== 'VERIFIED').length, 44);
});

test('opravy: 28 subjektů bez polohy má souřadnice, Přelouč a KSZ Ústí opravené', () => {
  assert.equal(registrOpravySubjektu.length, 276);
  const rozsireni = cleanSubjekty(defaultRegistrRozsireniSubjekty as any);
  assert.equal(rozsireni.length, 28);
  assert.ok(rozsireni.every((s: any) => s.lat && s.lng));
  const prelouc = defaultOspodSubjekty.find((s) => s.name.includes('Přelouč'));
  assert.equal(prelouc?.address, 'Československé armády 1665, 535 33 Přelouč');
  assert.equal(prelouc?.pracovnici?.length, 5);
  assert.equal(prelouc?.pracovnici?.[0].jmeno, 'Mgr. Svatava Baladová');
  const ksz = rozsireni.find((s: any) => s.name.includes('Ústí nad Labem'));
  assert.equal(ksz?.name, 'Krajské státní zastupitelství v Ústí nad Labem');
});

test('pracovníci z oficiálních zdrojů se zdrojem a datem', () => {
  const pracovnici = registrPruchodSubjekty.flatMap((s) => s.pracovnici || []);
  assert.equal(pracovnici.length, 1662);
  for (const p of pracovnici) {
    assert.ok(p.jmeno && p.sourceUrl && p.sourceCheckedAt === '2026-12-19', JSON.stringify(p));
  }
});
