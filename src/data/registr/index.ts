import type { EntityType } from '../../types';
import statniZastupitelstvi from './statni-zastupitelstvi.json';
import znalci from './znalci.json';
import advokati1 from './advokati-1.json';
import advokati2 from './advokati-2.json';
import advokati3 from './advokati-3.json';
import advokati4 from './advokati-4.json';
import mpsvIntervencniKrizova from './mpsv-intervencni-krizova.json';
import mpsvAzyloveDomy from './mpsv-azylove-domy.json';
import mpsvSluzbyRodiny from './mpsv-sluzby-rodiny.json';
import mpsvPoradny from './mpsv-poradny.json';
import msmtPppSpc from './msmt-ppp-spc.json';
import msmtSvp from './msmt-svp.json';
import msmtDetskeDomovy from './msmt-detske-domovy.json';
import soudyNove from './soudy-nove.json';
import opravy from './opravy.json';

// Systematický průchod registrem (19. 12. 2026): subjekty z oficiálních
// seznamů — státní zastupitelství (verejnazaloba.cz, všech 97),
// advokáti rodinné právo (ČAK zaměření 33, aktivní), sociální služby
// (registr MPSV) a školská zařízení (rejstřík MŠMT). Úplný seznam
// znalců MSp (seznat.justice.cz) se z CLI nepodařilo získat —
// znalci.json je proto prázdný a v registru zůstává 11 ověřených
// znalců z registrOdbornici.ts (NOT_VERIFIED úplnost). Každý záznam
// nese zdroj ověření a datum; souřadnice z RÚIAN (ČÚZK) podle
// adresního místa, případně geokódování adresy (OSM Nominatim).
// Subjekty s utajenou adresou (MPSV) souřadnice záměrně nemají.
// Generováno skripty z oficiálních dat, ručně needitovat — opravy
// adres/souřadnic/pracovníků stávajících subjektů jsou v opravy.json.

export interface RegistrSeedPracovnik {
  jmeno: string;
  pozice?: string | null;
  telefon?: string | null;
  email?: string | null;
  sourceUrl?: string | null;
  sourceCheckedAt?: string | null;
}

export interface RegistrSeedSubjekt {
  type: EntityType;
  name: string;
  titleBefore?: string | null;
  position?: string | null;
  institution?: string | null;
  city: string;
  region: string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  sourceUrl?: string | null;
  sourceCheckedAt?: string | null;
  pracovnici?: RegistrSeedPracovnik[];
}

export interface RegistrOpravaSubjektu {
  type: EntityType;
  name: string;
  city: string;
  // Oprava prokazatelně chybného názvu/města (oficiální tvar).
  newName?: string;
  newCity?: string;
  address?: string;
  lat?: number;
  lng?: number;
  phone?: string;
  email?: string;
  website?: string;
  sourceUrl?: string;
  sourceCheckedAt?: string;
  pracovnici?: RegistrSeedPracovnik[];
}

const asSeed = (rows: unknown): RegistrSeedSubjekt[] => rows as RegistrSeedSubjekt[];

export const registrPruchodSubjekty: RegistrSeedSubjekt[] = [
  ...asSeed(statniZastupitelstvi),
  ...asSeed(znalci),
  ...asSeed(advokati1),
  ...asSeed(advokati2),
  ...asSeed(advokati3),
  ...asSeed(advokati4),
  ...asSeed(mpsvIntervencniKrizova),
  ...asSeed(mpsvAzyloveDomy),
  ...asSeed(mpsvSluzbyRodiny),
  ...asSeed(mpsvPoradny),
  ...asSeed(msmtPppSpc),
  ...asSeed(msmtSvp),
  ...asSeed(msmtDetskeDomovy),
  ...asSeed(soudyNove),
];

export const registrOpravySubjektu: RegistrOpravaSubjektu[] =
  (opravy as { subjekty: RegistrOpravaSubjektu[] }).subjekty;
