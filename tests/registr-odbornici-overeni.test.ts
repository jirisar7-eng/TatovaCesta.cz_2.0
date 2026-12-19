import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { registrOdbornici, neovereneSeedJmena, opravyAdresPoraden } from '../src/data/registrOdbornici';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

test('ověření odborníci: znalci, advokáti a poradny se souřadnicemi pro mapu', () => {
  const byType = (t: string) => registrOdbornici.filter((s) => s.type === t);
  assert.equal(byType('ZNALEC').length, 11);
  assert.equal(byType('ADVOKAT').length, 12);
  assert.equal(byType('PORADNA_CHARITA').length, 14);
  // poradna v každém kraji, znalci a advokáti napříč kraji
  assert.equal(new Set(byType('PORADNA_CHARITA').map((s) => s.region)).size, 14);
  assert.ok(new Set(byType('ZNALEC').map((s) => s.region)).size >= 11);
  assert.ok(new Set(byType('ADVOKAT').map((s) => s.region)).size >= 12);

  const emails = new Set<string>();
  for (const s of registrOdbornici) {
    assert.ok(s.name && s.city && s.region && s.address, `chybí údaj u ${s.name}`);
    // souřadnice v ČR — jinak se subjekt na mapě nezobrazí
    assert.ok(s.lat >= 48.4 && s.lat <= 51.2, `lat mimo ČR u ${s.name}`);
    assert.ok(s.lng >= 12.0 && s.lng <= 18.9, `lng mimo ČR u ${s.name}`);
    assert.match(s.website, /^https?:\/\//, `web u ${s.name}`);
    if (s.email) {
      assert.ok(!emails.has(s.email), `duplicitní e-mail ${s.email}`);
      emails.add(s.email);
    }
  }
  // advokáti mají evidenční číslo ČAK v popisu
  for (const s of byType('ADVOKAT')) assert.match(s.position, /ev\. č\. ČAK \d{5}/);
});

test('starý neověřený seed se vrací do PENDING_VERIFICATION a adresy poraden se opravují', () => {
  assert.equal(neovereneSeedJmena.ZNALEC.length, 16);
  assert.equal(neovereneSeedJmena.ADVOKAT.length, 14);
  const sync = read('src/services/subjektySync.ts');
  assert.ok(sync.includes('registrOdbornici'));
  assert.ok(sync.includes('PENDING_VERIFICATION'));
  assert.ok(sync.includes('opravyAdresPoraden'));
  // opravené adresy podle oficiálních webů, ne staré seed adresy
  const locika = opravyAdresPoraden.find((o) => o.name.includes('LOCIKA'));
  assert.ok(locika?.address.includes('Umělecká 588/6'));
  for (const o of opravyAdresPoraden) {
    assert.ok(o.lat >= 48.4 && o.lat <= 51.2 && o.lng >= 12.0 && o.lng <= 18.9, o.name);
  }
  // režim bez databáze má odborníky taky
  assert.ok(read('src/services/dbStore.ts').includes('defaultRegistrOdbornici'));
});
