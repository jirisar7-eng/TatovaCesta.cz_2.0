import { Subjekt } from '../../types';
import ospodDataset from '../../data/ospodDataset.json';
import { nonOspodSubjekty } from '../../data/nonOspodSubjekty';
import { registrRozsireniSubjekty } from '../../data/registrRozsireni';
import { registrOdbornici } from '../../data/registrOdbornici';
import { registrPruchodSubjekty, registrOpravySubjektu } from '../../data/registr';
import { subjektDedupeKey } from '../../utils/registrSubjektu';

// Opravy prokazatelně chybných adres/souřadnic a pracovníci z
// oficiálních zdrojů (průchod registrem 19. 12. 2026) se ve
// fallbacku bez DB aplikují stejně jako v synchronizaci do DB,
// aby se seed, fallback a DB nerozcházely.
const opravyByKey = new Map(
  registrOpravySubjektu.map((o) => [subjektDedupeKey(o), o]),
);

const applyOprava = (subjekt: Subjekt): Subjekt => {
  const oprava = opravyByKey.get(subjektDedupeKey(subjekt));
  if (!oprava) return subjekt;
  const { type: _t, name: _n, city: _c, newName, newCity, pracovnici, sourceCheckedAt, ...rest } = oprava as any;
  return {
    ...subjekt,
    ...rest,
    ...(newName ? { name: newName } : {}),
    ...(newCity ? { city: newCity } : {}),
    ...(sourceCheckedAt ? { sourceCheckedAt: new Date(sourceCheckedAt) } : {}),
    ...(pracovnici?.length
      ? {
          pracovnici: pracovnici.map((p: any, i: number) => ({
            id: `prac-oprava-${subjekt.id}-${i + 1}`,
            jmeno: p.jmeno,
            pozice: p.pozice || null,
            telefon: p.telefon || null,
            email: p.email || null,
            sourceUrl: p.sourceUrl || null,
            sourceCheckedAt: p.sourceCheckedAt ? new Date(p.sourceCheckedAt) : null,
            subjektId: subjekt.id,
            createdAt: new Date('2026-12-19'),
          })),
        }
      : {}),
  };
};

export const defaultNonOspodSubjekty: Subjekt[] = nonOspodSubjekty.map((s, idx) => applyOprava({
  id: `subj-nonospod-${idx + 1}`,
  type: s.type as any,
  name: s.name,
  titleBefore: s.titleBefore,
  position: s.position,
  institution: s.institution,
  city: s.city,
  region: s.region,
  address: s.address,
  email: s.email,
  phone: s.phone,
  website: s.website,
  lat: (s as any).lat,
  lng: (s as any).lng,
  avgRating: 0.0,
  reviewCount: 0,
  isVerified: s.isVerified,
  status: (s.isVerified ? 'VERIFIED' : 'PENDING_VERIFICATION') as Subjekt['status'],
  createdAt: new Date('2025-01-15'),
  reviews: [],
}));

export const defaultOspodSubjekty: Subjekt[] = (ospodDataset as any[]).map((item) => {
  return applyOprava({
    id: item.id,
    type: 'OSPOD' as const,
    name: item.name,
    position: 'Oddělení sociálně-právní ochrany dětí',
    institution: item.rawName,
    city: item.city,
    region: item.region,
    address: item.address,
    website: item.officialWebsite || null,
    lat: item.lat,
    lng: item.lng,
    avgRating: 0.0,
    reviewCount: 0,
    isVerified: true,
    status: 'VERIFIED' as const,
    createdAt: new Date('2026-08-22'),
    pracovnici: [],
    reviews: [],
  });
});

// Initial Seed Data for "Táta má právo"

// Rozšíření registru 19. 12. 2026 (policie, státní zastupitelství,
// celostátní instituce) pro režim bez databáze; v produkci je do DB
// doplňuje ensureRegistrRozsireniSubjekty.
export const defaultRegistrRozsireniSubjekty: Subjekt[] = registrRozsireniSubjekty.map((s, idx) => applyOprava({
  id: `subj-rozsireni-${idx + 1}`,
  type: s.type,
  name: s.name,
  position: s.position,
  institution: s.institution,
  city: s.city,
  region: s.region,
  address: s.address,
  lat: (s as any).lat ?? null,
  lng: (s as any).lng ?? null,
  phone: (s as any).phone || null,
  email: (s as any).email || null,
  website: s.website,
  sourceUrl: (s as any).sourceUrl || s.website,
  sourceCheckedAt: new Date('2026-12-19'),
  avgRating: 0.0,
  reviewCount: 0,
  isVerified: true,
  status: 'VERIFIED' as const,
  createdAt: new Date('2026-12-19'),
  reviews: [],
}));

// Ověření odborníci (znalci, advokáti, poradny) se souřadnicemi pro
// mapu; v produkci je do DB doplňuje ensureRegistrRozsireniSubjekty.
export const defaultRegistrOdbornici: Subjekt[] = registrOdbornici.map((s, idx) => applyOprava({
  id: `subj-odbornik-${idx + 1}`,
  type: s.type,
  name: s.name,
  titleBefore: s.titleBefore || null,
  position: s.position,
  institution: s.institution,
  city: s.city,
  region: s.region,
  address: s.address,
  lat: s.lat,
  lng: s.lng,
  phone: s.phone || null,
  email: s.email || null,
  website: s.website,
  sourceUrl: s.website,
  sourceCheckedAt: new Date('2026-12-19'),
  avgRating: 0.0,
  reviewCount: 0,
  isVerified: true,
  status: 'VERIFIED' as const,
  createdAt: new Date('2026-12-19'),
  reviews: [],
}));

// Průchod registrem 19. 12. 2026: subjekty z oficiálních seznamů
// (státní zastupitelství, znalci, advokáti, MPSV, MŠMT) pro režim
// bez databáze; v produkci je do DB doplňuje synchronizace.
export const defaultRegistrPruchodSubjekty: Subjekt[] = registrPruchodSubjekty.map((s, idx) => ({
  id: `subj-pruchod-${idx + 1}`,
  type: s.type,
  name: s.name,
  titleBefore: s.titleBefore || null,
  position: s.position || null,
  institution: s.institution || null,
  city: s.city,
  region: s.region,
  address: s.address || null,
  lat: s.lat ?? null,
  lng: s.lng ?? null,
  phone: s.phone || null,
  email: s.email || null,
  website: s.website || null,
  sourceUrl: s.sourceUrl || null,
  sourceCheckedAt: s.sourceCheckedAt ? new Date(s.sourceCheckedAt) : null,
  avgRating: 0.0,
  reviewCount: 0,
  isVerified: true,
  status: 'VERIFIED' as const,
  createdAt: new Date('2026-12-19'),
  pracovnici: (s.pracovnici || []).map((p, i) => ({
    id: `prac-pruchod-${idx + 1}-${i + 1}`,
    jmeno: p.jmeno,
    pozice: p.pozice || null,
    telefon: p.telefon || null,
    email: p.email || null,
    sourceUrl: p.sourceUrl || null,
    sourceCheckedAt: p.sourceCheckedAt ? new Date(p.sourceCheckedAt) : null,
    subjektId: `subj-pruchod-${idx + 1}`,
    createdAt: new Date('2026-12-19'),
  })),
  reviews: [],
}));
