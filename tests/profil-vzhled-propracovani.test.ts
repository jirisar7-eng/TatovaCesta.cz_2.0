import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  APPEARANCE_DEFAULTS, appearanceEquals, isDarkEffective,
  normalizeAppearance, previewStyle,
} from '../src/components/private/appearanceModel';

const tab = readFileSync('src/components/private/UserAppearanceTab.tsx', 'utf8');
const theme = readFileSync('src/context/ThemeContext.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');
const service = readFileSync('src/services/userDataService.ts', 'utf8');

// Normalizace: neznámé hodnoty -> výchozí, velikost oříznutá a zaokrouhlená.
assert.deepEqual(normalizeAppearance(null), APPEARANCE_DEFAULTS);
assert.deepEqual(normalizeAppearance({ themeMode: 'xxx', fontSize: 999 } as any),
  { ...APPEARANCE_DEFAULTS, fontSize: 130 });
assert.equal(normalizeAppearance({ fontSize: 85 } as any).fontSize, 90);
assert.equal(normalizeAppearance({ colorPreset: 'purple', density: 'compact' } as any).colorPreset, 'purple');
assert.ok(appearanceEquals(APPEARANCE_DEFAULTS, { ...APPEARANCE_DEFAULTS }));
assert.ok(!appearanceEquals(APPEARANCE_DEFAULTS, { ...APPEARANCE_DEFAULTS, highContrast: true }));

// Náhled odráží všechny volby, ne jen barvu a písmo jako dřív.
const dark = previewStyle(normalizeAppearance({ themeMode: 'dark', density: 'compact', borderRadius: 'round' } as any), false);
assert.equal(dark.dark, true);
assert.equal(dark.surface, '#0f172a');
assert.equal(dark.padding, '0.75rem');
assert.equal(dark.borderRadius, '1.5rem');
assert.equal(isDarkEffective(normalizeAppearance({ themeMode: 'system' } as any), true), true);
assert.equal(isDarkEffective(normalizeAppearance({ themeMode: 'light' } as any), true), false);
const contrast = previewStyle(normalizeAppearance({ highContrast: true } as any), false);
assert.equal(contrast.text, '#000000');
assert.equal(contrast.border, '#000000');

// Záložka: všechny sekce včetně dřív mrtvých voleb (hustota, zaoblení, kontrast).
for (const label of ['Barevný režim', 'Barevné téma', 'Písmo', 'Velikost textu',
  'Hustota zobrazení', 'Zaoblení rohů', 'Vysoký kontrast textu', 'Živý náhled',
  'Uložit nastavení', 'Zrušit změny', 'Obnovit výchozí', 'Neuložené změny']) {
  assert.ok(tab.includes(label), `Vzhled obsahuje „${label}“`);
}
assert.match(tab, /aria-pressed/, 'volby mají aria-pressed');
assert.match(tab, /min-h-11/, 'dotykové cíle min. 44 px');
assert.match(tab, /disabled=\{loading \|\| !dirty\}/, 'uložit jen při změně');
assert.match(tab, /role=\{status\.kind === 'error' \? 'alert' : 'status'\}/, 'pravdivý stav úspěch/chyba');
assert.doesNotMatch(tab, /text-xs font-semibold text-slate-700 text-center/, 'žádný drobný text témat');

// Aplikace preferencí: přepnutí tématu uklidí staré barvy i kontrast.
assert.match(theme, /removeProperty\('--color-primary'\)/, 'stará primární barva se maže');
assert.match(theme, /classList\.toggle\('high-contrast'/, 'kontrast i ze samostatného přepínače');
assert.match(theme, /addEventListener\?\.\('change', onScheme\)/, 'systémový režim reaguje za běhu');

// CSS: tmavá varianta podle třídy, hustota a zaoblení přes Tailwind proměnné.
assert.match(css, /@custom-variant dark/, 'dark: řídí třída .dark');
assert.match(css, /data-density="compact"\] \{ --spacing/, 'kompaktní hustota globálně');
assert.match(css, /data-density="spacious"\] \{ --spacing/, 'vzdušná hustota globálně');
assert.match(css, /data-radius="sharp"/, 'ostré rohy globálně');
assert.match(css, /data-radius="round"/, 'kulaté rohy globálně');
assert.match(css, /html\.high-contrast/, 'vysoký kontrast globálně');

// Server: neplatné hodnoty vzhledu se neuloží, velikost textu se ořízne.
assert.match(service, /Neplatná hodnota nastavení vzhledu/, 'server validuje volby');
assert.match(service, /Math\.min\(130, Math\.max\(90/, 'server ořezává velikost textu');

console.log('profil-vzhled-propracovani: PASS');
