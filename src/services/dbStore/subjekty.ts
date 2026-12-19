import { Subjekt } from '../../types';
import ospodDataset from '../../data/ospodDataset.json';
import { nonOspodSubjekty } from '../../data/nonOspodSubjekty';
import { registrRozsireniSubjekty } from '../../data/registrRozsireni';
import { registrOdbornici } from '../../data/registrOdbornici';

export const defaultNonOspodSubjekty: Subjekt[] = nonOspodSubjekty.map((s, idx) => ({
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
  status: (s.isVerified ? 'VERIFIED' : 'PENDING_VERIFICATION') as const,
  createdAt: new Date('2025-01-15'),
  reviews: [],
}));

export const defaultOspodSubjekty: Subjekt[] = (ospodDataset as any[]).map((item) => {
  const isPrelouc = item.city === 'Přelouč' || item.name.includes('Přelouč');
  return {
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
    pracovnici: isPrelouc
      ? [
          {
            id: 'prac-1',
            jmeno: 'Bc. Pavelková',
            pozice: 'Sociální pracovnice OSPOD',
            telefon: '+420 469 605 122',
            email: 'pavelkova@muprelouc.cz',
            kancelar: 'Kancelář č. 214',
            subjektId: item.id,
            createdAt: new Date(),
          },
          {
            id: 'prac-2',
            jmeno: 'Šejnová',
            pozice: 'Sociální pracovnice / Kurátorka',
            telefon: '+420 469 605 125',
            email: 'sejnova@muprelouc.cz',
            kancelar: 'Kancelář č. 216',
            subjektId: item.id,
            createdAt: new Date(),
          },
        ]
      : [],
    reviews: [],
  };
});

// Initial Seed Data for "Táta má právo"

// Rozšíření registru 19. 12. 2026 (policie, státní zastupitelství,
// celostátní instituce) pro režim bez databáze; v produkci je do DB
// doplňuje ensureRegistrRozsireniSubjekty.
export const defaultRegistrRozsireniSubjekty: Subjekt[] = registrRozsireniSubjekty.map((s, idx) => ({
  id: `subj-rozsireni-${idx + 1}`,
  type: s.type,
  name: s.name,
  position: s.position,
  institution: s.institution,
  city: s.city,
  region: s.region,
  address: s.address,
  website: s.website,
  avgRating: 0.0,
  reviewCount: 0,
  isVerified: true,
  status: 'VERIFIED' as const,
  createdAt: new Date('2026-12-19'),
  reviews: [],
}));

// Ověření odborníci (znalci, advokáti, poradny) se souřadnicemi pro
// mapu; v produkci je do DB doplňuje ensureRegistrRozsireniSubjekty.
export const defaultRegistrOdbornici: Subjekt[] = registrOdbornici.map((s, idx) => ({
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
  avgRating: 0.0,
  reviewCount: 0,
  isVerified: true,
  status: 'VERIFIED' as const,
  createdAt: new Date('2026-12-19'),
  reviews: [],
}));
