import { Scale, Award, Briefcase, HeartHandshake, Building2, Shield, Landmark, Globe2, ShieldAlert, LifeBuoy, Home, GraduationCap, Sprout, Baby, Users, HandHeart } from 'lucide-react';
import React from 'react';
import { EntityType } from '../types';

export interface EntityConfigItem {
  label: string;
  icon: React.FC<{ className?: string }>;
  badgeBg: string;
  badgeText: string;
  pinColorHex: string;
  pinColorBgClass: string;
  desc: string;
  svgPath: string;
}

export const ENTITY_CONFIG: Record<EntityType, EntityConfigItem> = {
  SOUD: {
    label: 'Opatrovnické soudy',
    icon: Scale,
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-200',
    badgeText: 'Soud',
    pinColorHex: '#4338ca', // Indigo 700
    pinColorBgClass: 'bg-indigo-600',
    desc: 'Okresní, obvodní a krajské soudy rozhodující o péči a výživném',
    svgPath: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>'
  },
  OSPOD: {
    label: 'Orgány OSPOD',
    icon: Building2,
    badgeBg: 'bg-blue-100 text-blue-900 border-blue-200',
    badgeText: 'OSPOD',
    pinColorHex: '#b91c1c', // Red 700
    pinColorBgClass: 'bg-red-600',
    desc: 'Oddělení sociálně-právní ochrany dětí vykonávající kolizní opatrovnictví',
    svgPath: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>'
  },
  ZNALEC: {
    label: 'Soudní znalci & Psychologové',
    icon: Award,
    badgeBg: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    badgeText: 'Znalec',
    pinColorHex: '#7c3aed', // Purple 600
    pinColorBgClass: 'bg-purple-600',
    desc: 'Certifikovaní znalci pro dětskou a klinickou psychologii a psychiatrii',
    svgPath: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>'
  },
  ADVOKAT: {
    label: 'Advokáti pro rodinné právo',
    icon: Briefcase,
    badgeBg: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    badgeText: 'Advokát',
    pinColorHex: '#0284c7', // Sky 600
    pinColorBgClass: 'bg-sky-600',
    desc: 'Advokáti se specializací na střídavou péči, mediaci a úpravu poměrů',
    svgPath: '<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>'
  },
  PORADNA_CHARITA: {
    label: 'Rodinné poradny',
    icon: HeartHandshake,
    badgeBg: 'bg-purple-100 text-purple-900 border-purple-200',
    badgeText: 'Poradna / Mediace',
    pinColorHex: '#059669', // Emerald 600
    pinColorBgClass: 'bg-emerald-600',
    desc: 'Manželské a rodinné poradny, krizové centrum a akreditovaní mediátoři',
    svgPath: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08v0c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66"/><path d="m18 15-2-2"/><path d="m15 18-2-2"/>'
  },
  POLICIE: {
    label: 'Policie ČR',
    icon: Shield,
    badgeBg: 'bg-sky-100 text-sky-900 border-sky-200',
    badgeText: 'Policie',
    pinColorHex: '#0369a1',
    pinColorBgClass: 'bg-sky-700',
    desc: 'Krajská ředitelství policie — trestní oznámení, maření styku, domácí násilí; v ohrožení 158 / 112',
    svgPath: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'
  },
  STATNI_ZASTUPITELSTVI: {
    label: 'Státní zastupitelství',
    icon: Landmark,
    badgeBg: 'bg-stone-200 text-stone-900 border-stone-300',
    badgeText: 'Státní zastupitelství',
    pinColorHex: '#44403c',
    pinColorBgClass: 'bg-stone-700',
    desc: 'Krajská, vrchní a Nejvyšší státní zastupitelství — dohled nad trestním řízením a postupem policie',
    svgPath: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>'
  },
  STATNI_INSTITUCE: {
    label: 'Státní instituce pro rodinu',
    icon: Globe2,
    badgeBg: 'bg-teal-100 text-teal-900 border-teal-200',
    badgeText: 'Státní instituce',
    pinColorHex: '#0f766e',
    pinColorBgClass: 'bg-teal-700',
    desc: 'ÚMPOD (mezinárodní únosy a styk), veřejný ochránce práv a Probační a mediační služba',
    svgPath: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'
  },
  INTERVENCNI_CENTRUM: {
    label: 'Intervenční centra (domácí násilí)',
    icon: ShieldAlert,
    badgeBg: 'bg-rose-100 text-rose-900 border-rose-200',
    badgeText: 'Intervenční centrum',
    pinColorHex: '#be123c',
    pinColorBgClass: 'bg-rose-700',
    desc: 'Pomoc obětem domácího násilí po vykázání násilné osoby policií i bez něj',
    svgPath: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4"/><path d="M12 16h.01"/>'
  },
  KRIZOVE_CENTRUM: {
    label: 'Krizová centra a linky pomoci',
    icon: LifeBuoy,
    badgeBg: 'bg-orange-100 text-orange-900 border-orange-200',
    badgeText: 'Krizová pomoc',
    pinColorHex: '#c2410c',
    pinColorBgClass: 'bg-orange-700',
    desc: 'Krizová pomoc a telefonická krizová pomoc pro rodiče i děti v akutní situaci',
    svgPath: '<circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="4"/>'
  },
  AZYLOVY_DUM: {
    label: 'Azylové domy pro rodiče s dětmi',
    icon: Home,
    badgeBg: 'bg-lime-100 text-lime-900 border-lime-200',
    badgeText: 'Azylový dům',
    pinColorHex: '#4d7c0f',
    pinColorBgClass: 'bg-lime-700',
    desc: 'Přechodné ubytování a podpora pro rodiče s dětmi v tíživé situaci',
    svgPath: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>'
  },
  PEDAGOGICKO_PSYCHOLOGICKA_PORADNA: {
    label: 'Pedagogicko-psychologické poradny',
    icon: GraduationCap,
    badgeBg: 'bg-cyan-100 text-cyan-900 border-cyan-200',
    badgeText: 'PPP / SPC',
    pinColorHex: '#0e7490',
    pinColorBgClass: 'bg-cyan-700',
    desc: 'Pedagogicko-psychologické poradny a speciálně pedagogická centra — vyšetření dítěte, doporučení pro školu',
    svgPath: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>'
  },
  STREDISKO_VYCHOVNE_PECE: {
    label: 'Střediska výchovné péče',
    icon: Sprout,
    badgeBg: 'bg-green-100 text-green-900 border-green-200',
    badgeText: 'Středisko výchovné péče',
    pinColorHex: '#15803d',
    pinColorBgClass: 'bg-green-700',
    desc: 'Pomoc dětem s výchovnými problémy a jejich rodičům, ambulantně i pobytově',
    svgPath: '<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>'
  },
  DETSKY_DOMOV: {
    label: 'Dětské domovy a ústavy',
    icon: Baby,
    badgeBg: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-200',
    badgeText: 'Dětský domov / ústav',
    pinColorHex: '#a21caf',
    pinColorBgClass: 'bg-fuchsia-700',
    desc: 'Dětské domovy, dětské domovy se školou, diagnostické a výchovné ústavy',
    svgPath: '<path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>'
  },
  SOCIALNE_AKTIVIZACNI_SLUZBA: {
    label: 'Služby pro rodiny s dětmi',
    icon: Users,
    badgeBg: 'bg-violet-100 text-violet-900 border-violet-200',
    badgeText: 'Služba pro rodiny',
    pinColorHex: '#6d28d9',
    pinColorBgClass: 'bg-violet-700',
    desc: 'Sociálně aktivizační služby pro rodiny s dětmi — podpora v domácím prostředí',
    svgPath: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'
  },
  MEDIATOR: {
    label: 'Zapsaní mediátoři',
    icon: HeartHandshake,
    badgeBg: 'bg-teal-100 text-teal-900 border-teal-200',
    badgeText: 'Mediátor',
    pinColorHex: '#0f766e',
    pinColorBgClass: 'bg-teal-700',
    desc: 'Mediátoři zapsaní v seznamu Ministerstva spravedlnosti — rodinná mediace a první setkání nařízené soudem',
    svgPath: '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/>'
  },
  PROBACNI_STREDISKO: {
    label: 'Probační a mediační střediska',
    icon: HandHeart,
    badgeBg: 'bg-amber-100 text-amber-900 border-amber-200',
    badgeText: 'PMS středisko',
    pinColorHex: '#b45309',
    pinColorBgClass: 'bg-amber-700',
    desc: 'Střediska Probační a mediační služby — mediace, probace a pomoc obětem',
    svgPath: '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 12.5c1.7 0 3-1.3 3-3 0-1.3-.8-2.4-2-2.8-.3-.1-.7-.2-1-.2-1.1 0-2.1.6-2.6 1.5-.5-.9-1.5-1.5-2.6-1.5-.3 0-.7.1-1 .2-1.2.4-2 1.5-2 2.8 0 1.7 1.3 3 3 3"/>'
  },
};

export const ALL_SUBJECTS_ICON_SVG = '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>';