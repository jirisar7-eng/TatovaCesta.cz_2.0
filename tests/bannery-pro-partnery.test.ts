import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { PARTNER_BANNERS, BANNER_THEMES, bannerPath, bannerEmbedCode } from '../src/components/public/partnerBanners';

assert.equal(PARTNER_BANNERS.length, 8, 'osm rozměrů bannerů');
assert.deepEqual(BANNER_THEMES.map(t => t.id), ['svetly', 'tmavy']);

for (const b of PARTNER_BANNERS) {
  for (const theme of BANNER_THEMES) {
    const file = `public${bannerPath(b, theme.id)}`;
    assert.ok(existsSync(file), `banner existuje: ${file}`);
    assert.ok(statSync(file).size > 1000, `banner není prázdný: ${file}`);
    // PNG hlavička + rozměry z IHDR
    const buf = readFileSync(file);
    assert.equal(buf.readUInt32BE(16), b.width, `šířka ${file}`);
    assert.equal(buf.readUInt32BE(20), b.height, `výška ${file}`);

    const code = bannerEmbedCode(b, theme.id);
    assert.match(code, /href="https:\/\/tatovacesta\.cz\/"/, 'kód odkazuje na úvodní stránku');
    assert.ok(code.includes(`src="https://tatovacesta.cz/banners/banner-${b.width}x${b.height}-${theme.id}.png"`), 'kód načítá obrázek z tatovacesta.cz');
    assert.ok(code.includes(`width="${b.width}"`) && code.includes(`height="${b.height}"`), 'kód uvádí rozměry');
    assert.match(code, /alt="Táta má právo/, 'kód má alternativní text');
    assert.match(code, /max-width:100%/, 'kód je responzivní');
  }
}

const view = readFileSync('src/components/public/PartnersView.tsx', 'utf8');
assert.match(view, /<PartnerBanners \/>/, 'stránka partnerů ukazuje bannery');

const section = readFileSync('src/components/public/PartnerBanners.tsx', 'utf8');
assert.match(section, /Kopírovat kód/, 'tlačítko pro kopírování kódu');
assert.match(section, /Stáhnout obrázek/, 'stažení obrázku');
assert.match(section, /min-h-11/, 'dotykové cíle alespoň 44 px');
assert.match(section, /neznamená partnerskou dohodu/, 'pravdivá poznámka o dohodě');

const config = readFileSync('src/puck/config.tsx', 'utf8');
assert.match(config, /PartnerBannersBlock/, 'blok v editoru stránek');

console.log('bannery-pro-partnery PASS');
