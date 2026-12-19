import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isChunkLoadError, shouldAutoRecover, CHUNK_RECOVERY_WINDOW_MS } from '../src/utils/chunkRecovery';

const read = (p: string) => readFileSync(p, 'utf8');

// Rozpoznání chyby ze screenshotu i variant jiných prohlížečů.
assert.equal(isChunkLoadError(new Error(
  'Failed to fetch dynamically imported module: https://tatovacesta.cz/assets/UserDashboard-Buv3LYs8.js',
)), true);
assert.equal(isChunkLoadError(new Error('Importing a module script failed')), true);
assert.equal(isChunkLoadError(new Error('Loading chunk 42 failed')), true);
assert.equal(isChunkLoadError(new Error('Network request failed')), false);
assert.equal(isChunkLoadError(null), false);

// Pojistka proti smyčce obnov.
assert.equal(shouldAutoRecover(null, 1000), true);
assert.equal(shouldAutoRecover(1000, 1000 + CHUNK_RECOVERY_WINDOW_MS - 1), false);
assert.equal(shouldAutoRecover(1000, 1000 + CHUNK_RECOVERY_WINDOW_MS + 1), true);

// Zapojení: globální handlery, error boundary i ruční tlačítko.
assert.match(read('src/main.tsx'), /installChunkRecoveryHandlers\(\)/);
const boundary = read('src/components/common/GlobalStartupLoader.tsx');
assert.match(boundary, /isChunkLoadError\(error\)\) void recoverFromStaleChunk\(\)/);
assert.match(boundary, /recoverFromStaleChunk\(true\)/);
assert.doesNotMatch(boundary, /window\.location\.reload\(\)/);
const recovery = read('src/utils/chunkRecovery.ts');
assert.match(recovery, /vite:preloadError/);
assert.match(recovery, /CHUNK_MISSING/);
assert.match(recovery, /caches\.delete/);
assert.match(recovery, /searchParams\.set\('_v'/);

// Service worker: čerstvý index, hlášení chybějícího chunku, nová cache.
const sw = read('public/sw.js');
assert.match(sw, /CACHE_VERSION = 'v7'/);
assert.match(sw, /fetch\(request, \{ cache: 'no-store' \}\)/);
assert.match(sw, /CHUNK_MISSING/);

// Server: index/sw/version bez cache, hashované assety immutable.
const server = read('server.ts');
assert.match(server, /immutable: true/);
assert.match(server, /no-cache, no-store, must-revalidate/);
assert.match(server, /index\\\.html\|sw\\\.js\|version\\\.json/);

console.log('chunk-recovery-po-nasazeni: PASS');
