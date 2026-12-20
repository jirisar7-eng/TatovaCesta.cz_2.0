// Publikační brána veřejného obsahu (noční směna 20. 12. 2026).
// Koncept smí obsahovat pracovní placeholder, publikovaná stránka ne.
// Bez této brány šlo jedním přepnutím published=true zveřejnit
// „Stránka je připravena pro budoucí obsah“ i další nedokončené texty.

export const PUBLIC_PLACEHOLDER_MARKERS = [
  'stránka je připravena pro budoucí obsah',
  'čeká na napojení finálního obsahu',
  'sekce se připravuje',
  'obsah bude doplněn',
  'obsah připravujeme',
  'lorem ipsum',
  '[to verify',
  '[requires_admin_input]',
  'working draft — not for publication',
  'pracovní návrh — nepublikováno',
] as const;

function textOf(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return String(value);
  }
}

export function findPublicPlaceholderMarker(...values: unknown[]): string | null {
  const haystack = values.map(textOf).join('\n').toLocaleLowerCase('cs-CZ');
  return PUBLIC_PLACEHOLDER_MARKERS.find((marker) => haystack.includes(marker)) ?? null;
}

export function assertPublishablePublicContent(...values: unknown[]): void {
  const marker = findPublicPlaceholderMarker(...values);
  if (marker) {
    throw new Error(
      `Stránku nelze publikovat: obsahuje nedokončený placeholder („${marker}“). ` +
      'Nejdřív doplňte skutečný obsah, nebo stránku ponechte jako koncept.',
    );
  }
}
