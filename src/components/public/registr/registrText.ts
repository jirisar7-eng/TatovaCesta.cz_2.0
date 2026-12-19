// Čištění veřejných textů registru: poškozené znaky z importů se
// návštěvníkovi neukazují, chybějící mezery se doplní a duplicitní
// záznamy téhož subjektu ve stejném městě se sloučí do nejúplnějšího.
export const cleanRegistrText = (value: unknown): string => {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\uFFFD+/g, '')
    .replace(/\b(PhDr|JUDr|Mgr|Ing|MUDr|Bc|DiS)\.(?=[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/g, '$1. ')
    .replace(/,(\S)/g, ', $1')
    .replace(/\s{2,}/g, ' ')
    .trim();
};

const normKey = (value: unknown): string =>
  cleanRegistrText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const validEmail = (value: unknown): string => {
  const email = cleanRegistrText(value);
  return /^[^\s@]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) ? email : '';
};

export const cleanSubjekty = <T extends Record<string, any>>(items: T[]): T[] => {
  const byKey = new Map<string, T>();
  for (const raw of Array.isArray(items) ? items : []) {
    const item: T = {
      ...raw,
      name: cleanRegistrText(raw.name),
      titleBefore: cleanRegistrText(raw.titleBefore),
      position: cleanRegistrText(raw.position),
      institution: cleanRegistrText(raw.institution),
      city: cleanRegistrText(raw.city),
      region: cleanRegistrText(raw.region),
      address: cleanRegistrText(raw.address),
      phone: cleanRegistrText(raw.phone),
      email: validEmail(raw.email),
    };
    if (!item.name) continue;
    const key = `${normKey(item.type)}|${normKey(item.name)}|${normKey(item.city)}`;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, item);
      continue;
    }
    // Sloučit duplicity: ponechat nejúplnější kontakty a součty recenzí.
    const score = (x: T) => [x.email, x.phone, x.address, x.website].filter(Boolean).length;
    const winner = score(item) > score(existing) ? item : existing;
    const loser = winner === item ? existing : item;
    byKey.set(key, {
      ...loser,
      ...winner,
      email: winner.email || loser.email,
      phone: winner.phone || loser.phone,
      address: winner.address || loser.address,
      website: winner.website || loser.website,
      reviewCount: Math.max(Number(winner.reviewCount) || 0, Number(loser.reviewCount) || 0),
    });
  }
  return [...byKey.values()];
};
