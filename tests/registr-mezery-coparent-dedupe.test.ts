import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  childDedupeKey, eventDedupeKey, dailyUpdateDedupeKey, handoverDedupeKey,
} from '../src/services/coparent/dedupe';
import { registrOpravySubjektu } from '../src/data/registr';
import { ENTITY_CONFIG } from '../src/config/entityConfig';

// Noční směna 20. 12. 2026: registr mezery + CoParent duplicity.
// Počty pravdivě z dat, nic vymyšleného; duplicity řeší DB unikátní
// dedupeKey, ne jen aplikační kontrola.

const read = (p: string) => fs.readFileSync(p, 'utf8');

test('dedupe klíče: normalizace jména, prostor a obsah rozhodují', () => {
  assert.equal(
    childDedupeKey('s1', 'Jan', 'Novák', '2020-01-01'),
    childDedupeKey('s1', ' jan ', 'NOVÁK', '2020-01-01'),
  );
  assert.notEqual(
    childDedupeKey('s1', 'Jan', 'Novák', '2020-01-01'),
    childDedupeKey('s2', 'Jan', 'Novák', '2020-01-01'),
  );
  assert.notEqual(
    childDedupeKey('s1', 'Jan', 'Novák', '2020-01-01'),
    childDedupeKey('s1', 'Jan', 'Novák', '2021-01-01'),
  );
  const start = new Date('2026-12-24T10:00:00Z');
  assert.equal(
    eventDedupeKey('s1', 'Lékař', start, null, 'DOCTOR'),
    eventDedupeKey('s1', ' lékař ', start, null, 'DOCTOR'),
  );
  assert.notEqual(
    dailyUpdateDedupeKey('s1', 'c1', start, 'CALM', 'ok', null),
    dailyUpdateDedupeKey('s1', 'c1', start, 'CALM', 'jiné', null),
  );
  // Generované předání z rozsudku musí kolidovat s ručním záznamem.
  assert.match(handoverDedupeKey('s1', start, 'Praha', 'SCHEDULED'), /^[0-9a-f]{64}$/);
});

test('schéma a migrace: dedupeKey unikátní, MEDIATOR v enumu', () => {
  const schema = read('prisma/schema.prisma');
  assert.match(schema, /enum EntityType \{[\s\S]*?MEDIATOR/);
  assert.equal((schema.match(/dedupeKey\s+String\?\s+@unique/g) || []).length, 4);
  const migration = read(
    'prisma/migrations/20261220_registr_mediator_coparent_dedupe/migration.sql');
  assert.match(migration, /ADD VALUE IF NOT EXISTS 'MEDIATOR'/);
  for (const table of ['CoParentChild', 'CoParentEvent', 'CoParentDailyUpdate']) {
    assert.match(migration, new RegExp(`CREATE UNIQUE INDEX "${table}_dedupeKey_key"`));
  }
  assert.doesNotMatch(migration, /DELETE|DROP TABLE/);
});

test('zápisy nastavují dedupeKey a P2002 mění na 409', () => {
  const sharing = read('src/services/coparentSharing.ts');
  for (const fn of ['childDedupeKey(', 'eventDedupeKey(', 'dailyUpdateDedupeKey(', 'handoverDedupeKey(']) {
    assert.ok(sharing.includes(fn), fn);
  }
  assert.match(sharing, /Stejné dítě už je v prostoru/);
  const judgment = read('src/services/coparent/judgmentSetup.ts');
  assert.ok(judgment.includes('existingHandoverKeys'));
  assert.ok(judgment.includes('existingEventKeys'));
  const svc = read('src/services/coparentService.ts');
  assert.match(svc, /Stejný výdaj už byl právě zaznamenán/);
  assert.match(svc, /Dohoda se stejným názvem už v prostoru existuje/);
  assert.match(svc, /Revize této dohody už existuje/);
});

test('registr: MEDIATOR typ, předsedové 8, vedoucí OSPOD 50', () => {
  assert.equal(ENTITY_CONFIG.MEDIATOR.badgeText, 'Mediátor');
  assert.equal(ENTITY_CONFIG.PORADNA_CHARITA.label, 'Rodinné poradny');
  const soudy = registrOpravySubjektu.filter((x) => x.type === 'SOUD');
  const predsedove = soudy.filter((x) => (x.pracovnici || [])
    .some((p) => /předsed/i.test(p.pozice || '')));
  assert.equal(predsedove.length, 8);
  for (const name of [
    'Krajský soud v Hradci Králové', 'Krajský soud v Plzni', 'Krajský soud v Brně',
  ]) {
    const court = predsedove.find((x) => x.name === name);
    assert.ok(court, name);
    assert.match(court!.pracovnici![0].sourceUrl || '', /^https:\/\/msp\.gov\.cz\//);
    assert.equal(court!.pracovnici![0].sourceCheckedAt, '2026-12-20');
  }
  const ospod = registrOpravySubjektu.filter((x) => x.type === 'OSPOD');
  assert.equal(ospod.filter((x) => (x.pracovnici || []).length > 0).length, 50);
  const doc = read('docs/registr-mezery-2026-12-20.md');
  assert.match(doc, /NOT_VERIFIED/);
  assert.match(doc, /seznat\.justice\.cz/);
});
