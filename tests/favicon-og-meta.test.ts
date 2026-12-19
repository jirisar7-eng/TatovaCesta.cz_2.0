import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const pngSize = (p: string) => {
  const b = readFileSync(p);
  assert.equal(b.subarray(1, 4).toString(), 'PNG', `${p} neni PNG`);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};
const jpgSize = (p: string) => {
  const b = readFileSync(p);
  assert.equal(b[0], 0xff); assert.equal(b[1], 0xd8);
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`${p}: rozmery nenalezeny`);
};

for (const [p, s] of [['public/favicon-16x16.png', 16], ['public/favicon-32x32.png', 32],
  ['public/apple-touch-icon.png', 180], ['public/icon-192x192.png', 192],
  ['public/icon-512x512.png', 512], ['public/icon-maskable-192x192.png', 192],
  ['public/icon-maskable-512x512.png', 512]] as const)
  assert.deepEqual(pngSize(p), [s, s], p);

const ico = readFileSync('public/favicon.ico');
assert.equal(ico.readUInt16LE(2), 1, 'ICO typ');
assert.ok(ico.readUInt16LE(4) >= 3, 'ICO ma mit aspon 3 rozmery');

for (const p of ['public/images/og-default.jpg', 'public/images/og-krizova-pomoc.jpg', 'public/images/og-pravni-pomoc.jpg'])
  assert.deepEqual(jpgSize(p), [1200, 630], p);
assert.deepEqual(jpgSize('public/images/og-square.jpg'), [1200, 1200]);

const html = readFileSync('index.html', 'utf8');
assert.match(html, /property="og:image" content="https:\/\/tatovacesta\.cz\/images\/og-default\.jpg"/);
assert.match(html, /og:image:width" content="1200"/);
assert.match(html, /og:image:height" content="630"/);
assert.match(html, /og:image:alt"/);
assert.match(html, /twitter:card" content="summary_large_image"/);
assert.match(html, /twitter:image" content="https:\/\//);
assert.match(html, /name="robots" content="index, follow, max-image-preview:large/);
assert.match(html, /rel="apple-touch-icon" sizes="180x180"/);
assert.match(html, /rel="icon" type="image\/x-icon" sizes="16x16 32x32 48x48"/);
const ld = JSON.parse(html.match(/application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
assert.equal(ld['@graph'][0]['@type'], 'Organization');
assert.match(ld['@graph'][0].logo, /^https:\/\//);

const manifest = JSON.parse(readFileSync('public/manifest.json', 'utf8'));
assert.equal(manifest.lang, 'cs');
assert.ok(manifest.icons.some((i: any) => i.purpose === 'maskable' && i.sizes === '512x512'));
for (const icon of manifest.icons) assert.ok(existsSync('public' + icon.src), icon.src);
for (const shot of manifest.screenshots) assert.ok(existsSync('public' + shot.src), shot.src);

const theme = readFileSync('src/context/ThemeContext.tsx', 'utf8');
assert.doesNotMatch(theme, /ogImage\.setAttribute/, 'OG obrazek se nesmi prepisovat data-URL');
assert.doesNotMatch(theme, /twitterImage\.setAttribute/);
assert.match(theme, /icon-maskable-512x512\.png/);
console.log('favicon-og-meta OK');
