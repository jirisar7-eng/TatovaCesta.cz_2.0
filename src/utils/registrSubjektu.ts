// Jeden zdroj pravdy pro veřejný registr, mapu i API (19. 12. 2026):
// stejné čištění textů (mezera za titulem „Mgr. Adam“), stejné
// slučování duplicit téhož subjektu a stejné řazení podle hodnocení
// používají server (subjektCore), registr i mapa. Díky tomu se počty
// v přehledu kategorií, registru a na mapě nemohou rozcházet
// (dřívější chyba 408 vs „Zobrazeno 24 z 405“).

export const cleanRegistrText = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/�+/g, '')
    .replace(/\b(PhDr|JUDr|Mgr|Ing|MUDr|Bc|DiS|RNDr|PaedDr|ThDr|doc|prof)\.(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/g, '$1. ')
    .replace(/,(\S)/g, ', $1')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const normKey = (value: unknown): string =>
  cleanRegistrText(value)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export const subjektDedupeKey = (item: { type?: unknown; name?: unknown; city?: unknown }): string =>
  `${normKey(item.type)}|${normKey(item.name)}|${normKey(item.city)}`;

const validEmail = (value: unknown): string => {
  const email = cleanRegistrText(value);
  return /^[^\s@]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ? email : '';
};

// Vyčistí textová pole subjektu i jeho pracovníků (jména s tituly).
export const cleanSubjekt = <T extends Record<string, any>>(raw: T): T => ({
  ...raw,
  name: cleanRegistrText(raw.name),
  titleBefore: cleanRegistrText(raw.titleBefore) || null,
  position: cleanRegistrText(raw.position) || null,
  institution: cleanRegistrText(raw.institution) || null,
  city: cleanRegistrText(raw.city),
  region: cleanRegistrText(raw.region),
  address: cleanRegistrText(raw.address) || null,
  phone: cleanRegistrText(raw.phone) || null,
  email: validEmail(raw.email) || null,
  ...(Array.isArray(raw.pracovnici)
    ? {
        pracovnici: raw.pracovnici.map((p: any) => ({
          ...p,
          jmeno: cleanRegistrText(p.jmeno),
          pozice: cleanRegistrText(p.pozice) || null,
          telefon: cleanRegistrText(p.telefon) || null,
          email: validEmail(p.email) || null,
        })),
      }
    : {}),
});

// Sloučí duplicitní záznamy téhož subjektu ve stejném městě do
// nejúplnějšího (kontakty, souřadnice, recenze, pracovníci).
export const cleanSubjekty = <T extends Record<string, any>>(items: T[]): T[] => {
  const byKey = new Map<string, T>();
  for (const raw of Array.isArray(items) ? items : []) {
    const item = cleanSubjekt(raw);
    if (!item.name) continue;
    const key = subjektDedupeKey(item);
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      continue;
    }
    const score = (x: T) =>
      [x.email, x.phone, x.address, x.website, x.lat != null && x.lng != null ? 'geo' : '']
        .filter(Boolean).length * 10 +
      Math.min(Number(x.reviewCount) || 0, 9);
    const winner = score(item) > score(existing) ? item : existing;
    const loser = winner === item ? existing : item;
    const pracovnici = [...(winner.pracovnici || []), ...(loser.pracovnici || [])].filter(
      (p: any, i: number, arr: any[]) =>
        arr.findIndex((q: any) => normKey(q.jmeno) === normKey(p.jmeno)) === i,
    );
    byKey.set(key, {
      ...loser,
      ...winner,
      email: winner.email || loser.email,
      phone: winner.phone || loser.phone,
      address: winner.address || loser.address,
      website: winner.website || loser.website,
      lat: winner.lat ?? loser.lat,
      lng: winner.lng ?? loser.lng,
      reviewCount: Math.max(Number(winner.reviewCount) || 0, Number(loser.reviewCount) || 0),
      avgRating:
        (Number(winner.reviewCount) || 0) >= (Number(loser.reviewCount) || 0)
          ? winner.avgRating
          : loser.avgRating,
      ...(pracovnici.length ? { pracovnici } : {}),
    });
  }
  return [...byKey.values()];
};

// Řazení podle hodnocení: subjekt bez recenzí (0) nemá hodnocení,
// proto se mezi sebou řadí podle názvu a nikdy nepředběhne hodnocený
// jen kvůli zastaralému průměru.
export const compareSubjektyByRating = (
  a: { avgRating?: number | null; reviewCount?: number | null; name?: string },
  b: { avgRating?: number | null; reviewCount?: number | null; name?: string },
): number => {
  const aRated = (a.reviewCount || 0) > 0;
  const bRated = (b.reviewCount || 0) > 0;
  if (aRated !== bRated) return aRated ? -1 : 1;
  if (aRated && bRated) {
    const byRating = (b.avgRating || 0) - (a.avgRating || 0);
    if (byRating !== 0) return byRating;
    const byCount = (b.reviewCount || 0) - (a.reviewCount || 0);
    if (byCount !== 0) return byCount;
  }
  return String(a.name || '').localeCompare(String(b.name || ''), 'cs');
};
