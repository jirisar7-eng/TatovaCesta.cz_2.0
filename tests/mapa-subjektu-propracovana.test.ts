import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import {
  distanceKm,
  formatDistanceKm,
  matchesSearchQuery,
  escapeHtml,
  safeHttpUrl,
  directionsUrl,
  sortSubjekty,
  hasValidCoords,
} from '../src/utils/mapaSubjektu';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

test('vzdálenost a formátování česky', () => {
  const praha = { lat: 50.0755, lng: 14.4378 };
  const brno = { lat: 49.1951, lng: 16.6068 };
  const d = distanceKm(praha, brno);
  assert.ok(d > 180 && d < 195, `Praha–Brno ${d}`);
  assert.equal(formatDistanceKm(0.45), '450 m');
  assert.equal(formatDistanceKm(3.26), '3,3 km');
  assert.equal(formatDistanceKm(42.4), '42 km');
});

test('hledání bez diakritiky, všechna slova', () => {
  const s = { name: 'Okresní soud v Přelouči', city: 'Přelouč', region: 'Pardubický kraj' };
  assert.ok(matchesSearchQuery(s, 'prelouc'));
  assert.ok(matchesSearchQuery(s, 'soud prelouc'));
  assert.ok(!matchesSearchQuery(s, 'soud brno'));
  assert.ok(matchesSearchQuery(s, ''));
});

test('bezpečné odkazy a escapování značky', () => {
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpUrl('https://example.cz'), 'https://example.cz/');
  assert.equal(escapeHtml('<img src=x onerror="1">'), '&lt;img src=x onerror=&quot;1&quot;&gt;');
  const map = read('src/components/public/SubjektyMap.tsx');
  assert.ok(map.includes('escapeHtml(name'));
  assert.ok(map.includes('safeHttpUrl(subjekt.website)'));
});

test('navigace a souřadnice jen v ČR', () => {
  assert.ok(directionsUrl({ lat: 50.07, lng: 14.43 })?.includes('destination=50.07,14.43'));
  assert.ok(directionsUrl({ name: 'OSPOD Přelouč', city: 'Přelouč' })?.includes(encodeURIComponent('OSPOD Přelouč, Přelouč')));
  assert.equal(hasValidCoords({ lat: 0, lng: 0 }), false);
  assert.equal(hasValidCoords({ lat: 50.07, lng: 14.43 }), true);
});

test('řazení: nejbližší, hodnocení, název česky', () => {
  const items = [
    { name: 'Žďár', lat: 49.56, lng: 15.94, avgRating: 5, reviewCount: 1 },
    { name: 'Praha', lat: 50.07, lng: 14.43, avgRating: 4, reviewCount: 9 },
    { name: 'Bez polohy', avgRating: 4.5, reviewCount: 2 },
  ];
  const near = sortSubjekty(items, 'nejblizsi', { lat: 50.07, lng: 14.43 });
  assert.equal(near[0].name, 'Praha');
  assert.equal(near[2].name, 'Bez polohy');
  assert.equal(sortSubjekty(items, 'hodnoceni', null)[0].name, 'Žďár');
  assert.equal(sortSubjekty(items, 'nazev', null)[0].name, 'Bez polohy');
});

test('mapa: jedno načtení, klientské filtry, poloha jen na kliknutí, URL filtry', () => {
  const hook = read('src/components/public/mapa/useMapaSubjektu.ts');
  assert.ok(hook.includes("apiFetch('/api/subjekty')"));
  assert.ok(!hook.includes('params.append'));
  assert.ok(hook.includes('matchesSearchQuery(s, searchQuery)'));
  assert.ok(hook.includes('typeCounts'));
  assert.ok(hook.includes('navigator.geolocation.getCurrentPosition'));
  assert.ok(hook.includes('window.history.replaceState'));
  assert.ok(hook.includes('loadError'));
  const header = read('src/components/public/mapa/MapaHeader.tsx');
  assert.ok(header.includes('Najít nejbližší podle polohy'));
  assert.ok(header.includes('typeCounts[typeKey]'));
  const main = read('src/components/public/mapa/MapaMainContent.tsx');
  assert.ok(main.includes('visibleSubjekty'));
  assert.ok(main.includes('Zobrazit dalších'));
  assert.ok(main.includes('role="button"'));
  const map = read('src/components/public/SubjektyMap.tsx');
  assert.ok(map.includes('ClusterMarker'));
  assert.ok(map.includes('Navigovat sem'));
});
