import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const nav = readFileSync('src/components/private/profile/ProfileTabsNav.tsx', 'utf8');

// Všech 8 sekcí profilu je v liště přítomných.
for (const label of [
  'Přehled účtu',
  'Osobní & Kontaktní údaje',
  'Vzhled',
  'Změna hesla',
  'Dvoufázové ověření (2FA)',
  'Bezpečnostní klíče (Passkeys)',
  'Propojené sociální účty',
  'Notifikace',
]) {
  assert.ok(nav.includes(label), `lišta obsahuje záložku „${label}“`);
}

// Žádný vodorovný posun: na mobilu a tabletu nesmí být záložky schované
// mimo obrazovku (dřív overflow-x-auto ukazovalo na tabletu jen 4 z 8).
assert.doesNotMatch(nav, /className="[^"]*overflow-x-auto/, 'lišta se vodorovně neposouvá');

// Mřížka: mobil 2 sloupce, širší mobil 3, tablet a desktop 4 (2 řady po 4).
assert.match(nav, /grid grid-cols-2/, 'mobil: 2 sloupce');
assert.match(nav, /min-\[480px\]:grid-cols-3/, 'širší mobil: 3 sloupce');
assert.match(nav, /lg:grid-cols-4/, 'tablet a desktop: 4 sloupce');

// Jednotný vzhled všech záložek (dřív měla „Vzhled“ jiné třídy než ostatní),
// dotykový cíl alespoň 44 px a čitelný text 14 px.
assert.match(nav, /min-h-11/, 'dotykový cíl alespoň 44 px');
assert.match(nav, /text-sm/, 'text záložek 14 px');
assert.doesNotMatch(nav, /text-xs/, 'žádný drobný 12px text v liště');

// Přístupnost: pojmenovaná navigace, aktivní záložka označená, viditelný fokus.
assert.match(nav, /aria-label="Sekce profilu"/);
assert.match(nav, /aria-current=\{isActive \? 'page' : undefined\}/);
assert.match(nav, /focus-visible:ring-2/);

console.log('profil-lista-zalozek PASS');
