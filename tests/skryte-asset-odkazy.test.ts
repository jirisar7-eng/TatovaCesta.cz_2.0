import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8');
const vite = read('vite.config.ts');
const server = read('server.ts');
const loader = read('src/components/common/GlobalStartupLoader.tsx');

// Názvy build assetů jsou neutrální, jen hash obsahu: z přímého odkazu
// nesmí být poznat komponenta ani funkce (dřív UserDashboard-<hash>.js).
assert.match(vite, /entryFileNames: 'assets\/a-\[hash\]\.js'/);
assert.match(vite, /chunkFileNames: 'assets\/c-\[hash\]\.js'/);
assert.match(vite, /assetFileNames: 'assets\/f-\[hash\]\[extname\]'/);
assert.ok(!vite.includes('[name]'), 'žádný [name] v názvech assetů');

// Žádné sourcemapy do produkce.
assert.match(vite, /sourcemap: false/);

// Serverový bundle a sourcemapy se přes přímý odkaz neservírují,
// i když leží ve stejném dist/ jako veřejné soubory.
assert.match(server, /\/\^\\\/server\\\.js\(\?:\\\.map\)\?\$\//);
assert.match(server, /req\.path\.endsWith\("\.map"\)/);
assert.match(server, /res\.status\(404\)/);

// Chybová obrazovka při startu neukazuje surovou hlášku prohlížeče
// s přímým odkazem na asset, jen obecnou českou zprávu.
assert.match(loader, /PUBLIC_STARTUP_ERROR/);
assert.match(loader, /errorMessage: PUBLIC_STARTUP_ERROR/);
assert.match(loader, /showPreloaderError\(PUBLIC_STARTUP_ERROR\)/);
assert.ok(
  !loader.includes('errorMessage: error.message'),
  'surová chybová hláška se uživateli neukazuje',
);
assert.ok(
  !loader.includes('showPreloaderError(error.message'),
  'preloader neukazuje surovou chybovou hlášku',
);

console.log('skryte-asset-odkazy: PASS');
