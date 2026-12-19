/** Bannery pro partnery: katalog rozměrů a kód pro vložení na cizí web. */

export type BannerTheme = 'svetly' | 'tmavy';

export interface PartnerBanner {
  width: number;
  height: number;
  label: string;
  usage: string;
}

export const PARTNER_BANNERS: PartnerBanner[] = [
  { width: 728, height: 90, label: '728 × 90', usage: 'Široký banner do hlavičky nebo pod článek' },
  { width: 970, height: 250, label: '970 × 250', usage: 'Velký banner na široké weby' },
  { width: 468, height: 60, label: '468 × 60', usage: 'Klasický banner do obsahu' },
  { width: 320, height: 100, label: '320 × 100', usage: 'Mobilní banner' },
  { width: 300, height: 250, label: '300 × 250', usage: 'Čtverec do postranního sloupce' },
  { width: 336, height: 280, label: '336 × 280', usage: 'Větší čtverec do obsahu' },
  { width: 160, height: 600, label: '160 × 600', usage: 'Úzký vysoký banner do postranního sloupce' },
  { width: 300, height: 600, label: '300 × 600', usage: 'Velký vysoký banner do postranního sloupce' },
];

export const BANNER_THEMES: { id: BannerTheme; label: string }[] = [
  { id: 'svetly', label: 'Světlý' },
  { id: 'tmavy', label: 'Tmavý' },
];

export const bannerPath = (b: PartnerBanner, theme: BannerTheme) =>
  `/banners/banner-${b.width}x${b.height}-${theme}.png`;

export const bannerUrl = (b: PartnerBanner, theme: BannerTheme) =>
  `https://tatovacesta.cz${bannerPath(b, theme)}`;

/** HTML kód, který si partner vloží na svůj web. Obrázek se načítá z tatovacesta.cz. */
export const bannerEmbedCode = (b: PartnerBanner, theme: BannerTheme) =>
  `<a href="https://tatovacesta.cz/" target="_blank" rel="noopener">` +
  `<img src="${bannerUrl(b, theme)}" width="${b.width}" height="${b.height}" ` +
  `alt="Táta má právo – pro nejlepší zájem dítěte" loading="lazy" style="max-width:100%;height:auto;border:0"></a>`;
