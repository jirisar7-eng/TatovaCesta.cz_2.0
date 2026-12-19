// Čisté pomocné funkce mapy subjektů (/mapa-subjektu).
// Bez vedlejších účinků — testovatelné v tests/mapa-subjektu-propracovana.test.ts.

export interface GeoPoint {
  lat: number;
  lng: number;
}

export const hasValidCoords = (s: { lat?: number | null; lng?: number | null }): boolean =>
  typeof s.lat === 'number' &&
  typeof s.lng === 'number' &&
  Number.isFinite(s.lat) &&
  Number.isFinite(s.lng) &&
  s.lat >= 48.4 &&
  s.lat <= 51.2 &&
  s.lng >= 12.0 &&
  s.lng <= 18.9;

// Vzdálenost vzdušnou čarou v km (haversine).
export const distanceKm = (a: GeoPoint, b: GeoPoint): number => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

export const formatDistanceKm = (km: number): string => {
  if (!Number.isFinite(km)) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
};

export const normalizeSearchText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

interface SearchableSubjekt {
  name?: string;
  city?: string;
  region?: string;
  institution?: string;
  position?: string;
  address?: string;
}

// Hledání bez diakritiky, všechna slova dotazu musí sedět.
export const matchesSearchQuery = (s: SearchableSubjekt, query: string): boolean => {
  const q = normalizeSearchText(query);
  if (!q) return true;
  const haystack = normalizeSearchText(
    [s.name, s.city, s.region, s.institution, s.position, s.address]
      .filter(Boolean)
      .join(' ')
  );
  return q.split(/\s+/).every((word) => haystack.includes(word));
};

// Escapování do HTML šablony značky na mapě (název subjektu je data z DB).
export const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Jen http/https odkazy; javascript: a podobné se nezobrazí.
export const safeHttpUrl = (value?: string | null): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
};

// Odkaz na navigaci (otevře mapovou aplikaci zařízení / Google Maps).
export const directionsUrl = (s: { lat?: number | null; lng?: number | null; name?: string; address?: string; city?: string }): string | null => {
  if (hasValidCoords(s)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`;
  }
  const target = [s.name, s.address, s.city].filter(Boolean).join(', ');
  return target
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`
    : null;
};

export type MapaSort = 'nazev' | 'hodnoceni' | 'nejblizsi';

export const sortSubjekty = <T extends SearchableSubjekt & { avgRating?: number; reviewCount?: number; lat?: number | null; lng?: number | null }>(
  items: T[],
  sort: MapaSort,
  userLocation: GeoPoint | null
): T[] => {
  const copy = [...items];
  if (sort === 'hodnoceni') {
    copy.sort(
      (a, b) =>
        (b.avgRating || 0) - (a.avgRating || 0) ||
        (b.reviewCount || 0) - (a.reviewCount || 0) ||
        String(a.name || '').localeCompare(String(b.name || ''), 'cs')
    );
  } else if (sort === 'nejblizsi' && userLocation) {
    const dist = (s: T) =>
      hasValidCoords(s) ? distanceKm(userLocation, { lat: s.lat!, lng: s.lng! }) : Infinity;
    copy.sort((a, b) => dist(a) - dist(b));
  } else {
    copy.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'cs'));
  }
  return copy;
};
