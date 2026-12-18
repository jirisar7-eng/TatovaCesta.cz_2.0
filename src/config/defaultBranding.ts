/**
 * Výchozí branding portálu (zdroj pravdy v kódu).
 *
 * Když v DB není uložená žádná vlastní verze brandingu, web používá
 * rastrové logo `public/images/logo.webp` (Logo.tsx, favicony a PWA
 * ikony z něj odvozené). Tyto SVG konstanty slouží jen jako výchozí
 * bod pro editor v administraci, když si správce chce logo nahradit
 * vlastním SVG; výchozí zobrazení webu už SVG nepoužívá.
 */

/** Štít z Logo.tsx (bez textu) jako samostatné SVG. */
export const DEFAULT_LOGO_SVG = `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M50 6 C74 6, 88 15, 88 38 C88 66, 62 86, 50 94 C38 86, 12 66, 12 38 C12 15, 26 6, 50 6 Z" fill="#1E3A8A" stroke="#1D4ED8" stroke-width="3.5"/><path d="M26 48 C26 27, 74 27, 74 48" stroke="#0D9488" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M33 55 C33 40, 67 40, 67 55" stroke="#2DD4BF" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.9"/><circle cx="50" cy="38" r="5" fill="#FFFFFF"/><circle cx="50" cy="49" r="3.5" fill="#F59E0B"/><path d="M50 56 C50 53.5, 46.5 51, 44 53.5 C41.5 56, 50 64, 50 64 C50 64, 58.5 56, 56 C53.5, 50 53.5, 50 56 Z" fill="#F59E0B"/></svg>`;

/** Původní štít jako SVG výchozí bod pro editor faviconu. */
export const DEFAULT_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><linearGradient id="bg-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1e3a8a" /><stop offset="100%" stop-color="#2563eb" /></linearGradient></defs><rect width="512" height="512" fill="url(#bg-grad)" /><g transform="translate(96, 96) scale(13.333)" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></g></svg>`;

export const DEFAULT_BRANDING_SVG: Record<'primary' | 'dark' | 'favicon', string> = {
  primary: DEFAULT_LOGO_SVG,
  dark: DEFAULT_LOGO_SVG,
  favicon: DEFAULT_FAVICON_SVG,
};
