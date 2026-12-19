import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import {
  LOADING_TIPS,
  LOADING_TIP_DELAY_MS,
  LOADING_TIP_ROTATE_MS,
  LOADING_LONG_MS,
} from '../src/components/common/loadingTips';

// Načítací obrazovka (19. 12. 2026): tipy se dřív ukázaly jen občas,
// protože je plnil až React, který preloader zároveň hned odstraňoval.
// Nově tipy plní inline skript v index.html od začátku načítání.

const read = (p: string) => fs.readFileSync(p, 'utf8');
const html = read('index.html');
const preloader = html.slice(html.indexOf('id="app-preloader"'), html.indexOf('id="root"'));

test('tipy jsou jen na skutečné funkce a shodné v HTML i Reactu', () => {
  const titles = LOADING_TIPS.map((t) => t.title);
  assert.deepStrictEqual(titles, [
    'CoParent Hub', 'Můj případ', 'Import rozsudku', 'Registr a mapa subjektů',
    'Kalkulačka výživného', 'Generátor formulářů', 'Soukromé zprávy',
    'Notifikace', 'Jazyky a národnosti', 'Manuál portálu',
  ]);
  for (const tip of LOADING_TIPS) {
    assert.ok(html.includes(`'${tip.title}'`), `tip chybí v index.html: ${tip.title}`);
    assert.ok(html.includes(tip.desc), `popis tipu se liší: ${tip.title}`);
  }
});

test('na loadingu nejsou krizová čísla ani staré vymyšlené tipy', () => {
  assert.ok(!/\b112\b|\b116\s?111\b|\b116\s?006\b|\b150\b|\b155\b|\b158\b/.test(preloader), preloader);
  const loader = read('src/components/common/GlobalStartupLoader.tsx');
  assert.ok(!loader.includes('LOADING_INFOS'), 'staré náhodné tipy zůstaly');
  assert.ok(!loader.includes('Krizová pomoc & SOS'));
  assert.ok(!html.includes('VERZE 2.0.2'), 'verze na loadingu zastarává');
});

test('tip vždy po krátkém okamžiku, pomalé střídání, dlouhé načítání s obnovením', () => {
  assert.ok(LOADING_TIP_DELAY_MS <= 500);
  assert.ok(LOADING_TIP_ROTATE_MS >= 5000, 'tip musí jít přečíst');
  assert.ok(LOADING_LONG_MS >= 10000 && LOADING_LONG_MS <= 20000);
  assert.match(html, /sp-visible/);
  assert.ok(html.includes(`}, ${LOADING_TIP_DELAY_MS}));`));
  assert.ok(html.includes(`}, ${LOADING_TIP_ROTATE_MS}));`));
  assert.ok(html.includes(`}, ${LOADING_LONG_MS}));`));
  assert.match(html, /Načítání trvá déle než obvykle/);
  assert.match(html, /Obnovit stránku/);
  const screen = read('src/components/common/LoadingScreen.tsx');
  assert.match(screen, /LOADING_TIP_DELAY_MS/);
  assert.match(screen, /LOADING_LONG_MS/);
  assert.match(screen, /min-h-\[44px\]/);
});

test('vzhled jako portál: logo, typografie, světlý i tmavý režim, text min. 14 px', () => {
  assert.match(html, /\/images\/logo\.webp/);
  assert.match(html, /Plus Jakarta Sans/);
  assert.match(html, /Playfair Display/);
  assert.match(html, /border-radius: 24px/);
  // Téma podle uložené volby uživatele, jinak podle systému.
  assert.match(html, /tatovacesta_theme_mode/);
  assert.match(html, /prefers-color-scheme: dark/);
  assert.match(html, /data-sp-theme="dark"/);
  assert.match(read('src/context/ThemeContext.tsx'), /localStorage\.setItem\('tatovacesta_theme_mode'/);
  // Žádný text preloaderu pod 14 px (0.875rem).
  const sizes = [...html.matchAll(/font-size:\s*([\d.]+)rem/g)].map((m) => Number(m[1]));
  assert.ok(sizes.length > 0 && Math.min(...sizes) >= 0.875, `malý text: ${sizes}`);
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.match(html, /\.sp-retry-btn \{\s*\n?\s*min-height: 44px/);
});

test('React loading používá stejnou obrazovku a preloader se uklízí', () => {
  assert.match(read('src/App.tsx'), /Suspense fallback=\{<LoadingScreen \/>\}/);
  const loader = read('src/components/common/GlobalStartupLoader.tsx');
  assert.match(loader, /__spStopTimers/);
  const screen = read('src/components/common/LoadingScreen.tsx');
  assert.match(screen, /dark:bg-slate-900/);
  assert.match(screen, /text-sm/);
  assert.ok(!screen.includes('text-xs'));
  assert.match(read('src/config/userManual.ts'), /Načítací obrazovka a tipy na funkce/);
});
