export type AvatarGender = 'MALE' | 'FEMALE' | '' | null | undefined;

const SKIN = ['#f8d7b8', '#f1c69d', '#e3aa7d', '#c98a5e', '#a96b45', '#7c4a2d'];
const HAIR = ['#241a14', '#3d2817', '#5a3a1e', '#7a4e24', '#9c6b32', '#c49a52', '#e3c07a', '#6b7280', '#9a3412'];
const SHIRT = ['#1e3a8a', '#2563eb', '#0f766e', '#15803d', '#7c3aed', '#be185d', '#c2410c', '#334155', '#0e7490'];
const BG: [string, string][] = [
  ['#dbeafe', '#93c5fd'], ['#e0e7ff', '#a5b4fc'], ['#ccfbf1', '#5eead4'],
  ['#fce7f3', '#f9a8d4'], ['#fef3c7', '#fcd34d'], ['#e2e8f0', '#94a3b8'],
  ['#dcfce7', '#86efac'], ['#ffedd5', '#fdba74'],
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
const pick = <T,>(items: T[], n: number) => items[Math.abs(n) % items.length];

/**
 * Hezký avatar podle pohlaví jako vlastní SVG (data URI) — funguje i offline.
 * Muž: 5 krátkých účesů (+ někdy vousy/brýle), žena: 5 dlouhých účesů
 * (rovné, vlnité, bob, drdol, culík), neuvedeno: neutrální střih.
 * Seed určuje kombinaci, stejný seed = stejný avatar.
 */
export interface AvatarOptions {
  skin?: string; hairColor?: string; shirtColor?: string;
  bg?: [string, string]; style?: number;
  glasses?: boolean; beard?: boolean; earrings?: boolean;
}

export function generateAvatar(gender: AvatarGender, seed = Math.random().toString(36).slice(2), options: AvatarOptions = {}): string {
  const g = gender === 'MALE' || gender === 'FEMALE' ? gender : '';
  const h = hashSeed(`${g}|${seed}`);
  const skin = options.skin || pick(SKIN, h);
  const hair = options.hairColor || pick(HAIR, h >> 3);
  const shirt = options.shirtColor || pick(SHIRT, h >> 6);
  const [bg1, bg2] = options.bg || pick(BG, h >> 9);
  const style = options.style !== undefined ? Math.abs(options.style) % 5 : (h >> 12) % 5;
  const glasses = options.glasses ?? ((h >> 15) % 4 === 0);
  const beard = g === 'MALE' && (options.beard ?? ((h >> 17) % 3 === 0));
  const earrings = g === 'FEMALE' && (options.earrings ?? ((h >> 17) % 2 === 0));
  const uid = h.toString(36);

  // Zadní vlasy (žena / neutrální) podle stylu
  let backHair = '';
  if (g === 'FEMALE') {
    if (style === 0) backHair = `<path d="M58 122c0-54 26-88 70-88s70 34 70 88v84c0 12-10 18-20 15l-12-3V122H90v96l-12 3c-10 3-20-3-20-15z" fill="${hair}"/>`;
    else if (style === 1) backHair = `<path d="M56 118c2-52 28-84 72-84s70 32 72 84c6 30-2 52 4 78 3 14-10 22-20 16-10-6-8-20-10-34H82c-2 14 0 28-10 34-10 6-23-2-20-16 6-26-2-48 4-78z" fill="${hair}"/>`;
    else if (style === 2) backHair = `<path d="M64 116c0-50 26-82 64-82s64 32 64 82l6 52c1 12-10 20-20 15l-10-5V116H88v62l-10 5c-10 5-21-3-20-15z" fill="${hair}"/>`;
    else if (style === 3) backHair = `<circle cx="128" cy="30" r="24" fill="${hair}"/><path d="M66 112c2-46 26-76 62-76s60 30 62 76l2 34c1 10-8 16-16 12l-8-4V112H88v42l-8 4c-8 4-17-2-16-12z" fill="${hair}"/>`;
    else backHair = `<path d="M172 52c26 8 38 34 34 70l-6 66c-1 12-16 14-22 4-8-14-4-34-6-54z" fill="${hair}"/><path d="M66 112c2-46 26-76 62-76s60 30 62 76l2 30c1 10-8 16-16 12l-8-4V112H88v38l-8 4c-8 4-17-2-16-12z" fill="${hair}"/>`;
  } else if (g === '') {
    backHair = `<path d="M68 112c2-48 26-78 60-78s58 30 60 78l4 46c1 10-8 16-16 12l-8-4V112H88v54l-8 4c-8 4-17-2-16-12z" fill="${hair}"/>`;
  }

  // Přední vlasy / účes
  let topHair = '';
  if (g === 'MALE') {
    if (style === 0) topHair = `<path d="M74 106c-3-44 20-72 54-72s57 28 54 72c-8-26-19-37-32-41-17 9-40 9-56-2-9 9-16 24-20 43z" fill="${hair}"/>`;
    else if (style === 1) topHair = `<path d="M74 108c-4-46 22-76 58-74 30 2 50 26 50 64-14-22-34-32-58-30-22 2-38 14-50 40z" fill="${hair}"/>`;
    else if (style === 2) topHair = `<path d="M78 96c2-36 22-58 50-58s48 22 50 58c-14-16-30-24-50-24s-36 8-50 24z" fill="${hair}" opacity="0.92"/>`;
    else if (style === 3) topHair = `<circle cx="92" cy="62" r="20" fill="${hair}"/><circle cx="118" cy="48" r="24" fill="${hair}"/><circle cx="146" cy="50" r="22" fill="${hair}"/><circle cx="166" cy="66" r="18" fill="${hair}"/><path d="M76 104c0-30 14-48 34-54h36c20 6 34 24 34 54-12-20-28-30-52-30s-40 10-52 30z" fill="${hair}"/>`;
    else topHair = `<path d="M76 108l8-44 14 18 10-30 14 22 12-26 12 24 14-16 8 34c2 8 0 14-4 18-10-22-24-32-44-32-20 0-36 12-44 32z" fill="${hair}"/>`;
  } else {
    topHair = `<path d="M70 110c0-46 25-76 58-76s58 30 58 76c-11-30-26-45-45-49-21 11-48 9-64-4-4 15-6 33-7 53z" fill="${hair}"/>`
      + `<path d="M84 78c14-22 34-32 56-30" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.18"/>`;
  }

  const beardShape = beard
    ? `<path d="M90 138c3 34 18 50 38 50s35-16 38-50c-11 13-24 20-38 20s-27-7-38-20z" fill="${hair}" opacity="0.9"/>`
    : '';
  const glassesShape = glasses
    ? '<g stroke="#1e293b" stroke-width="4" fill="rgba(255,255,255,0.12)"><rect x="84" y="106" width="38" height="30" rx="10"/><rect x="134" y="106" width="38" height="30" rx="10"/><path d="M122 116h12M84 114l-10-4M172 114l10-4" fill="none"/></g>'
    : '';
  const earringShape = earrings
    ? '<circle cx="74" cy="140" r="5" fill="#f59e0b"/><circle cx="182" cy="140" r="5" fill="#f59e0b"/>'
    : '';
  const collar = (h >> 19) % 3 === 0
    ? `<path d="M104 196l24 30 24-30 12 8-36 44-36-44z" fill="#ffffff" opacity="0.9"/>`
    : (h >> 19) % 3 === 1
      ? `<path d="M100 192q28 22 56 0l-6 18q-22 14-44 0z" fill="#ffffff" opacity="0.35"/>`
      : `<path d="M60 232h136" stroke="#ffffff" stroke-width="10" opacity="0.25"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" data-gender="${g || 'NEUTRAL'}">`
    + `<defs><linearGradient id="bg${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>`
    + `<rect width="256" height="256" fill="url(#bg${uid})"/>`
    + `<circle cx="128" cy="122" r="96" fill="#ffffff" opacity="0.35"/>`
    + backHair
    + `<path d="M36 256c7-48 44-72 92-72s85 24 92 72z" fill="${shirt}"/>`
    + collar
    + `<path d="M111 172h34v38c0 12-34 12-34 0z" fill="${skin}"/><path d="M111 172h34v16q-17 10-34 0z" fill="#000000" opacity="0.12"/>`
    + `<circle cx="75" cy="124" r="10" fill="${skin}"/><circle cx="181" cy="124" r="10" fill="${skin}"/>`
    + earringShape
    + `<ellipse cx="128" cy="118" rx="53" ry="62" fill="${skin}"/>`
    + topHair + beardShape
    + '<path d="M93 107q11-7 22-1M141 106q11-6 22 1" stroke="#3f2d20" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
    + '<ellipse cx="104" cy="121" rx="6" ry="7" fill="#ffffff"/><ellipse cx="152" cy="121" rx="6" ry="7" fill="#ffffff"/>'
    + '<circle cx="104" cy="122" r="3.6" fill="#1e293b"/><circle cx="152" cy="122" r="3.6" fill="#1e293b"/>'
    + '<circle cx="105.5" cy="120.5" r="1.2" fill="#ffffff"/><circle cx="153.5" cy="120.5" r="1.2" fill="#ffffff"/>'
    + (g === 'FEMALE' ? '<path d="M97 115l-6-5M159 115l6-5" stroke="#334155" stroke-width="3" stroke-linecap="round"/>' : '')
    + glassesShape
    + '<path d="M128 126v13q0 6-7 6" stroke="#b97a56" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + (beard
      ? '<path d="M114 154q14 10 28 0" stroke="#7c2d12" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : `<path d="M109 152q19 16 38 0q-19 6-38 0z" fill="${g === 'FEMALE' ? '#be185d' : '#9a3412'}" opacity="0.85"/>`)
    + '<circle cx="91" cy="143" r="9" fill="#f9a8d4" opacity="0.4"/><circle cx="165" cy="143" r="9" fill="#f9a8d4" opacity="0.4"/>'
    + '</svg>';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export interface AvatarVariant { id: string; label: string; src: string }

/** Galerie 25 variant pro dané pohlaví (deterministické, všechny odlišné). */
export function avatarGallery(gender: 'MALE' | 'FEMALE'): AvatarVariant[] {
  const who = gender === 'FEMALE' ? 'Ženský' : 'Mužský';
  return Array.from({ length: 25 }, (_, i) => ({
    id: `${gender.toLowerCase()}-${i + 1}`,
    label: `${who} avatar ${i + 1}`,
    src: generateAvatar(gender, `galerie-${gender}-${i + 1}`),
  }));
}

/** Je avatar jen generovaný/ukázkový? Pak ho smí přepsat foto z Google/Microsoftu. */
export function isGeneratedAvatar(avatar?: string | null): boolean {
  if (!avatar) return true;
  return avatar.startsWith('data:image/svg+xml') || avatar.includes('api.dicebear.com');
}

/** Barvy rozpoznávané v českém zadání avataru (text se porovnává bez diakritiky). */
const COLOR_WORDS: [RegExp, string][] = [
  [/cern/, '#241a14'], [/hned/, '#5a3a1e'], [/blond|zlut/, '#e3c07a'],
  [/zrzav|cerven/, '#9a3412'], [/sediv|sed/, '#6b7280'], [/modr/, '#2563eb'],
  [/zelen/, '#15803d'], [/fialov/, '#7c3aed'], [/ruzov/, '#be185d'],
  [/oranzov/, '#c2410c'], [/tyrkys/, '#0f766e'], [/bil/, '#f8fafc'],
];
const BG_BY_COLOR: Record<string, [string, string]> = {
  '#2563eb': ['#dbeafe', '#93c5fd'], '#15803d': ['#dcfce7', '#86efac'],
  '#be185d': ['#fce7f3', '#f9a8d4'], '#e3c07a': ['#fef3c7', '#fcd34d'],
  '#7c3aed': ['#e0e7ff', '#a5b4fc'],
};

export interface AvatarPromptResult {
  gender: 'MALE' | 'FEMALE' | '';
  options: AvatarOptions;
  recognized: string[];
}

/**
 * Rozpozná české zadání avataru, např. „žena, dlouhé hnědé vlasy, brýle,
 * zelené tričko, růžové pozadí“ nebo „muž s vousy a krátkými černými vlasy“.
 * Nerozpoznané části se doplní náhodně podle seedu — nic se nevymýšlí jako AI.
 */
export function parseAvatarPrompt(prompt: string, fallbackGender: AvatarGender = ''): AvatarPromptResult {
  const text = ` ${prompt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')} `;
  const has = (re: RegExp) => re.test(text);
  const recognized: string[] = [];
  let gender: 'MALE' | 'FEMALE' | '' = fallbackGender === 'MALE' || fallbackGender === 'FEMALE' ? fallbackGender : '';
  if (has(/\b(zena|matka|divka|holka|maminka)\b/)) { gender = 'FEMALE'; recognized.push('žena'); }
  else if (has(/\b(muz|otec|chlap|kluk|tatinek|tata)\b/)) { gender = 'MALE'; recognized.push('muž'); }

  const options: AvatarOptions = {};
  // Účes
  if (has(/drdol/)) { options.style = 3; recognized.push('drdol'); }
  else if (has(/culik/)) { options.style = 4; recognized.push('culík'); }
  else if (has(/bob|kratke vlasy.*zena|polodlouh/)) { options.style = 2; recognized.push('bob'); }
  else if (has(/vlnit|kudrnat/)) { options.style = gender === 'MALE' ? 3 : 1; recognized.push('vlnité/kudrnaté vlasy'); }
  else if (has(/dlouh[a-z]* (?:[a-z]+ )?vlasy/)) { options.style = 0; recognized.push('dlouhé vlasy'); }
  else if (has(/kratk[a-z]* (?:[a-z]+ )?vlasy|na kratko/)) { options.style = gender === 'FEMALE' ? 2 : 0; recognized.push('krátké vlasy'); }
  else if (has(/cepic|rozcuchan|stojate vlasy/)) { options.style = 4; recognized.push('rozcuchané vlasy'); }
  else if (has(/holou hlavu|bez vlasu|lys/)) { options.style = 2; recognized.push('velmi krátké vlasy'); }
  // Barvy podle toho, co po nich následuje: vlasy / tričko / pozadí
  for (const [re, hex] of COLOR_WORDS) {
    const m = text.match(new RegExp(re.source + '[a-z]*'));
    if (!m || m.index === undefined) continue;
    const after = text.slice(m.index, m.index + 34);
    const near = [['vlas', after.search(/vlas/)], ['pozadi', after.search(/pozadi/)], ['shirt', after.search(/trick|kosil|mikin|sat|svetr|oblecen/)]]
      .filter(([, i]) => (i as number) >= 0).sort((a, b) => (a[1] as number) - (b[1] as number))[0]?.[0];
    if (near === 'vlas' || /blond|zrzav|sediv/.test(m[0])) {
      if (!options.hairColor) { options.hairColor = hex; recognized.push('barva vlasů'); }
    } else if (near === 'pozadi') {
      if (!options.bg && BG_BY_COLOR[hex]) { options.bg = BG_BY_COLOR[hex]; recognized.push('pozadí'); }
    } else if (near === 'shirt') {
      if (!options.shirtColor) { options.shirtColor = hex; recognized.push('barva oblečení'); }
    }
  }
  if (has(/bryl/)) { options.glasses = true; recognized.push('brýle'); }
  if (has(/bez bryli/)) { options.glasses = false; }
  if (has(/vous|bradk/)) { options.beard = true; recognized.push('vousy'); }
  if (has(/bez vousu|oholeny/)) { options.beard = false; }
  if (has(/nausnic/)) { options.earrings = true; recognized.push('náušnice'); }
  if (has(/tmav.*plet|tmavsi plet/)) { options.skin = '#a96b45'; recognized.push('tmavší pleť'); }
  else if (has(/svetl.*plet/)) { options.skin = '#f8d7b8'; recognized.push('světlá pleť'); }
  return { gender, options, recognized };
}

/** Avatar podle textového zadání; seed = zadání, takže stejné zadání dá stejný avatar. */
export function generateAvatarFromPrompt(prompt: string, fallbackGender: AvatarGender = ''): { src: string; recognized: string[]; gender: 'MALE' | 'FEMALE' | '' } {
  const parsed = parseAvatarPrompt(prompt, fallbackGender);
  return {
    src: generateAvatar(parsed.gender, `zadani-${prompt.trim().toLowerCase()}`, parsed.options),
    recognized: parsed.recognized,
    gender: parsed.gender,
  };
}
