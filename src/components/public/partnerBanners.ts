/** Bannery pro partnery: katalog rozměrů a stylů, kód pro vložení na cizí web. */

export type BannerTheme = 'svetly' | 'tmavy' | 'srdce' | 'foto' | 'pomoc' | 'spravedlnost';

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

export interface BannerThemeInfo {
  id: BannerTheme;
  label: string;
  description: string;
  /** Kam banner odkazuje. */
  href: string;
  alt: string;
}

export const BANNER_THEMES: BannerThemeInfo[] = [
  {
    id: 'svetly', label: 'Klasický světlý',
    description: 'Logo a název projektu na světlém pozadí, hodí se všude.',
    href: 'https://tatovacesta.cz/',
    alt: 'Táta má právo – pro nejlepší zájem dítěte',
  },
  {
    id: 'tmavy', label: 'Klasický tmavý',
    description: 'Tmavě modrý s oranžovým tlačítkem, výrazný na světlých webech.',
    href: 'https://tatovacesta.cz/',
    alt: 'Táta má právo – pro nejlepší zájem dítěte',
  },
  {
    id: 'srdce', label: 'Dítě potřebuje oba rodiče',
    description: 'Červený emotivní banner, odkazuje na stránku Podpořte nás.',
    href: 'https://tatovacesta.cz/podporte-nas',
    alt: 'Dítě potřebuje oba rodiče – podpořte projekt Táta má právo',
  },
  {
    id: 'foto', label: 'Fotka otce se synem',
    description: 'Fotorealistický banner s otcem a synem při západu slunce.',
    href: 'https://tatovacesta.cz/',
    alt: 'Táta má právo – pro nejlepší zájem dítěte',
  },
  {
    id: 'pomoc', label: 'Nejsi v tom sám',
    description: 'Zelený banner s nabídkou praktické pomoci otcům.',
    href: 'https://tatovacesta.cz/',
    alt: 'Nejsi v tom sám – praktická pomoc otcům, Táta má právo',
  },
  {
    id: 'spravedlnost', label: 'Spravedlnost pro děti i rodiče',
    description: 'Žlutý nepřehlédnutelný banner o spravedlnosti pro rodiny.',
    href: 'https://tatovacesta.cz/',
    alt: 'Spravedlnost pro děti i rodiče – projekt Táta má právo',
  },
];

export const bannerThemeInfo = (theme: BannerTheme): BannerThemeInfo =>
  BANNER_THEMES.find(t => t.id === theme) ?? BANNER_THEMES[0];

export const bannerPath = (b: PartnerBanner, theme: BannerTheme) =>
  `/banners/banner-${b.width}x${b.height}-${theme}.png`;

export const bannerUrl = (b: PartnerBanner, theme: BannerTheme) =>
  `https://tatovacesta.cz${bannerPath(b, theme)}`;

/** HTML kód, který si partner vloží na svůj web. Obrázek se načítá z tatovacesta.cz. */
export const bannerEmbedCode = (b: PartnerBanner, theme: BannerTheme) => {
  const info = bannerThemeInfo(theme);
  return `<a href="${info.href}" target="_blank" rel="noopener">` +
    `<img src="${bannerUrl(b, theme)}" width="${b.width}" height="${b.height}" ` +
    `alt="${info.alt}" loading="lazy" style="max-width:100%;height:auto;border:0"></a>`;
};
