import assert from 'node:assert';
import fs from 'node:fs';
import { isLegacyLongHomepage } from '../src/puck/homepageGuard';
import { DEFAULT_HOMEPAGE_PUCK_DATA } from '../src/puck/defaultPageData';

assert.equal(DEFAULT_HOMEPAGE_PUCK_DATA.content.length, 4, 'krátká homepage má 4 bloky včetně novinek');
assert.equal(isLegacyLongHomepage(DEFAULT_HOMEPAGE_PUCK_DATA), false, 'krátká se nepřepisuje');
const long = { content: Array.from({ length: 12 }, (_, i) => ({ type: 'TextBlock', props: { id: String(i) } })), root: { props: {} } };
assert.equal(isLegacyLongHomepage(long), true, '12 bloků je stará dlouhá');
assert.equal(isLegacyLongHomepage(JSON.stringify(long)), true, 'i jako JSON string z DB');
assert.equal(isLegacyLongHomepage({ content: [{ type: 'WorkspaceSectionBlock', props: {} }] }), true, 'legacy blok');
assert.equal(isLegacyLongHomepage(null), true, 'chybějící obsah');
assert.equal(isLegacyLongHomepage({ content: [{ type: 'HeroBlock', props: {} }] }), false, 'krátká ruční úprava zůstává');

const server = fs.readFileSync('server.ts', 'utf8');
assert.ok(server.includes('ensureShortHomepage()'), 'migrace běží při startu');
const renderer = fs.readFileSync('src/components/public/CmsPageRenderer.tsx', 'utf8');
assert.ok(renderer.includes('isLegacyLongHomepage'), 'renderer starou dlouhou nevykreslí');
console.log('homepage-kratka-migrace PASS');
