// Sdílený model osobního vzhledu profilu: jediný zdroj voleb, výchozích
// hodnot a normalizace. Používá záložka Vzhled, náhled i testy, aby se
// nabídka, uložená data a skutečně aplikované styly nerozešly.

export interface AppearancePrefs {
  themeMode: string;
  colorPreset: string;
  fontFamily: string;
  fontSize: number;
  density: string;
  borderRadius: string;
  highContrast: boolean;
}

export const APPEARANCE_DEFAULTS: AppearancePrefs = {
  themeMode: 'system',
  colorPreset: 'default',
  fontFamily: 'default',
  fontSize: 100,
  density: 'standard',
  borderRadius: 'standard',
  highContrast: false,
};

export const THEME_MODES = [
  { id: 'light', label: 'Světlý', hint: 'Vždy světlé pozadí' },
  { id: 'dark', label: 'Tmavý', hint: 'Tmavé pozadí, kde ho portál podporuje' },
  { id: 'system', label: 'Systémový', hint: 'Podle nastavení zařízení' },
] as const;

export const COLOR_PRESETS = [
  { id: 'default', name: 'Výchozí (Táta má právo)', primary: '#1e3a8a', bg: '#f8fafc' },
  { id: 'blue', name: 'Modrá', primary: '#2563eb', bg: '#eff6ff' },
  { id: 'green', name: 'Zelená', primary: '#16a34a', bg: '#f0fdf4' },
  { id: 'purple', name: 'Fialová', primary: '#9333ea', bg: '#faf5ff' },
  { id: 'neutral', name: 'Neutrální', primary: '#475569', bg: '#f8fafc' },
  { id: 'high-contrast', name: 'Vysoký kontrast', primary: '#000000', bg: '#ffffff' },
] as const;

export const FONTS = [
  { id: 'default', name: 'Systémové výchozí', css: 'inherit', hint: 'Písmo zařízení' },
  { id: 'Plus Jakarta Sans', name: 'Plus Jakarta Sans', css: "'Plus Jakarta Sans', sans-serif", hint: 'Moderní bezpatkové' },
  { id: 'Playfair Display', name: 'Playfair Display', css: "'Playfair Display', serif", hint: 'Patkové, knižní' },
] as const;

export const FONT_SIZE_MIN = 90;
export const FONT_SIZE_MAX = 130;
export const FONT_SIZE_STEP = 10;

export const DENSITIES = [
  { id: 'compact', label: 'Kompaktní', hint: 'Méně mezer, víc obsahu' },
  { id: 'standard', label: 'Standardní', hint: 'Vyvážené mezery' },
  { id: 'spacious', label: 'Vzdušná', hint: 'Víc místa, klidnější' },
] as const;

export const RADII = [
  { id: 'sharp', label: 'Ostré', hint: 'Téměř hranaté rohy' },
  { id: 'standard', label: 'Standardní', hint: 'Mírně zaoblené' },
  { id: 'round', label: 'Kulaté', hint: 'Výrazně zaoblené' },
] as const;

const oneOf = (value: unknown, ids: readonly string[], fallback: string) =>
  typeof value === 'string' && ids.includes(value) ? value : fallback;

/** Neznámé/chybějící hodnoty nahradí výchozími, velikost textu ořízne na rozsah. */
export function normalizeAppearance(raw: Partial<AppearancePrefs> | null | undefined): AppearancePrefs {
  const size = Number(raw?.fontSize);
  return {
    themeMode: oneOf(raw?.themeMode, THEME_MODES.map(m => m.id), APPEARANCE_DEFAULTS.themeMode),
    colorPreset: oneOf(raw?.colorPreset, COLOR_PRESETS.map(p => p.id), APPEARANCE_DEFAULTS.colorPreset),
    fontFamily: oneOf(raw?.fontFamily, FONTS.map(f => f.id), APPEARANCE_DEFAULTS.fontFamily),
    fontSize: Number.isFinite(size)
      ? Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, Math.round(size / FONT_SIZE_STEP) * FONT_SIZE_STEP))
      : APPEARANCE_DEFAULTS.fontSize,
    density: oneOf(raw?.density, DENSITIES.map(d => d.id), APPEARANCE_DEFAULTS.density),
    borderRadius: oneOf(raw?.borderRadius, RADII.map(r => r.id), APPEARANCE_DEFAULTS.borderRadius),
    highContrast: raw?.highContrast === true,
  };
}

export const appearanceEquals = (a: AppearancePrefs, b: AppearancePrefs) =>
  (Object.keys(APPEARANCE_DEFAULTS) as (keyof AppearancePrefs)[]).every(k => a[k] === b[k]);

export const presetOf = (prefs: AppearancePrefs) =>
  COLOR_PRESETS.find(p => p.id === prefs.colorPreset) || COLOR_PRESETS[0];

export const fontOf = (prefs: AppearancePrefs) =>
  FONTS.find(f => f.id === prefs.fontFamily) || FONTS[0];

/** Efektivní tmavý režim pro náhled (systémový podle zařízení). */
export function isDarkEffective(prefs: AppearancePrefs, systemDark: boolean): boolean {
  return prefs.themeMode === 'dark' || (prefs.themeMode === 'system' && systemDark);
}

/** Styly živého náhledu: odráží všechny volby, ne jen barvu a písmo. */
export function previewStyle(prefs: AppearancePrefs, systemDark: boolean) {
  const dark = isDarkEffective(prefs, systemDark);
  const preset = presetOf(prefs);
  const contrast = prefs.highContrast || prefs.colorPreset === 'high-contrast';
  return {
    dark,
    contrast,
    surface: dark ? '#0f172a' : contrast ? '#ffffff' : preset.bg,
    card: dark ? '#1e293b' : '#ffffff',
    text: dark ? '#f1f5f9' : contrast ? '#000000' : '#1e293b',
    muted: dark ? '#cbd5e1' : contrast ? '#1e293b' : '#64748b',
    border: contrast ? (dark ? '#f1f5f9' : '#000000') : dark ? '#334155' : '#e2e8f0',
    primary: preset.primary,
    fontFamily: fontOf(prefs).css,
    fontSize: `${prefs.fontSize}%`,
    padding: prefs.density === 'compact' ? '0.75rem' : prefs.density === 'spacious' ? '1.75rem' : '1.25rem',
    gap: prefs.density === 'compact' ? '0.5rem' : prefs.density === 'spacious' ? '1.25rem' : '0.875rem',
    borderRadius: prefs.borderRadius === 'sharp' ? '0.125rem' : prefs.borderRadius === 'round' ? '1.5rem' : '0.75rem',
  };
}
