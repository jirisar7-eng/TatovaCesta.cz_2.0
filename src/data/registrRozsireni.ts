import type { EntityType } from '../types';

// Rozšíření registru subjektů (19. 12. 2026): policie, státní
// zastupitelství a celostátní instituce, které rodič v opatrovnickém
// řízení reálně potřebuje. Názvy, města a adresy ověřené živě přes
// oficiální ARES REST API (ares.gov.cz) 19. 12. 2026; weby jsou
// oficiální stránky institucí. Telefony ani e-maily neuvádíme, dokud
// nejsou ověřené z oficiálního zdroje — žádné vymyšlené kontakty.

export interface RegistrRozsireniSubjekt {
  type: EntityType;
  name: string;
  position: string;
  institution: string;
  city: string;
  region: string;
  address: string;
  website: string;
}

const policie = (
  name: string,
  city: string,
  region: string,
  address: string,
): RegistrRozsireniSubjekt => ({
  type: 'POLICIE',
  name,
  position: 'Krajské ředitelství Policie ČR — trestní oznámení, maření styku, domácí násilí; v ohrožení volejte 158 nebo 112',
  institution: 'Policie České republiky',
  city,
  region,
  address,
  website: 'https://www.policie.cz',
});

const zastupitelstvi = (
  name: string,
  city: string,
  region: string,
  address: string,
  position = 'Státní zastupitelství — dohled nad trestním řízením, podněty a stížnosti na postup policie',
): RegistrRozsireniSubjekt => ({
  type: 'STATNI_ZASTUPITELSTVI',
  name,
  position,
  institution: 'Soustava státního zastupitelství ČR',
  city,
  region,
  address,
  website: 'https://www.verejnazaloba.cz',
});

export const registrRozsireniSubjekty: RegistrRozsireniSubjekt[] = [
  // Policie — 14 krajských ředitelství (ARES 19. 12. 2026)
  policie('Krajské ředitelství policie hlavního města Prahy', 'Praha', 'Hlavní město Praha', 'Kongresová 1666/2, 140 00 Praha 4'),
  policie('Krajské ředitelství policie Středočeského kraje', 'Praha', 'Středočeský kraj', 'Na Baních 1535, 156 00 Praha 5'),
  policie('Krajské ředitelství policie Jihočeského kraje', 'České Budějovice', 'Jihočeský kraj', 'Lannova tř. 193/26, 370 01 České Budějovice'),
  policie('Krajské ředitelství policie Plzeňského kraje', 'Plzeň', 'Plzeňský kraj', 'Nádražní 2437/2, 301 00 Plzeň'),
  policie('Krajské ředitelství policie Karlovarského kraje', 'Karlovy Vary', 'Karlovarský kraj', 'Závodní 386/100, 360 06 Karlovy Vary'),
  policie('Krajské ředitelství policie Ústeckého kraje', 'Ústí nad Labem', 'Ústecký kraj', 'Lidické náměstí 899/9, 400 01 Ústí nad Labem'),
  policie('Krajské ředitelství policie Libereckého kraje', 'Liberec', 'Liberecký kraj', 'nám. Dr. E. Beneše 584/24, 460 01 Liberec'),
  policie('Krajské ředitelství policie Královéhradeckého kraje', 'Hradec Králové', 'Královéhradecký kraj', 'Ulrichovo náměstí 810/4, 500 02 Hradec Králové'),
  policie('Krajské ředitelství policie Pardubického kraje', 'Pardubice', 'Pardubický kraj', 'Na Spravedlnosti 2516, 530 02 Pardubice'),
  policie('Krajské ředitelství policie kraje Vysočina', 'Jihlava', 'Kraj Vysočina', 'Vrchlického 2627/46, 586 01 Jihlava'),
  policie('Krajské ředitelství policie Jihomoravského kraje', 'Brno', 'Jihomoravský kraj', 'Kounicova 687/24, 602 00 Brno'),
  policie('Krajské ředitelství policie Olomouckého kraje', 'Olomouc', 'Olomoucký kraj', 'tř. Kosmonautů 189/10, 779 00 Olomouc'),
  policie('Krajské ředitelství policie Zlínského kraje', 'Zlín', 'Zlínský kraj', 'J. A. Bati 5637, 760 01 Zlín'),
  policie('Krajské ředitelství policie Moravskoslezského kraje', 'Ostrava', 'Moravskoslezský kraj', '30. dubna 1682/24, 702 00 Ostrava'),

  // Státní zastupitelství — krajská, městské v Praze, vrchní, nejvyšší
  zastupitelstvi('Městské státní zastupitelství v Praze', 'Praha', 'Hlavní město Praha', 'náměstí 14. října 2188/9, 150 00 Praha 5'),
  zastupitelstvi('Krajské státní zastupitelství v Praze', 'Praha', 'Středočeský kraj', 'Husova 243/11, 110 00 Praha 1'),
  zastupitelstvi('Krajské státní zastupitelství v Českých Budějovicích', 'České Budějovice', 'Jihočeský kraj', 'Goethova 1949/2, 370 01 České Budějovice'),
  zastupitelstvi('Krajské státní zastupitelství v Plzni', 'Plzeň', 'Plzeňský kraj', 'Veleslavínova 27/38, 301 00 Plzeň'),
  zastupitelstvi('Krajské státní zastupitelství Ústí nad Labem', 'Ústí nad Labem', 'Ústecký kraj', 'Dlouhá 1/12, 400 01 Ústí nad Labem'),
  zastupitelstvi('Krajské státní zastupitelství v Hradci Králové', 'Hradec Králové', 'Královéhradecký kraj', 'Zieglerova 189/1, 500 03 Hradec Králové'),
  zastupitelstvi('Krajské státní zastupitelství v Brně', 'Brno', 'Jihomoravský kraj', 'Mozartova 18/3, 602 00 Brno'),
  zastupitelstvi('Krajské státní zastupitelství v Ostravě', 'Ostrava', 'Moravskoslezský kraj', 'Na Hradbách 1836/21, 702 00 Ostrava'),
  zastupitelstvi('Vrchní státní zastupitelství v Praze', 'Praha', 'Hlavní město Praha', 'náměstí Hrdinů 1300/11, 140 00 Praha 4'),
  zastupitelstvi('Vrchní státní zastupitelství v Olomouci', 'Olomouc', 'Olomoucký kraj', '17. listopadu 909/44, 779 00 Olomouc'),
  zastupitelstvi(
    'Nejvyšší státní zastupitelství',
    'Brno',
    'Jihomoravský kraj',
    'Jezuitská 585/4, 602 00 Brno',
    'Nejvyšší státní zastupitelství — vrchol soustavy, podněty k přezkoumání postupu nižších zastupitelství',
  ),

  // Celostátní instituce pro rodiče a děti
  {
    type: 'STATNI_INSTITUCE',
    name: 'Úřad pro mezinárodněprávní ochranu dětí',
    position: 'ÚMPOD — mezinárodní únosy dětí, přeshraniční styk a výživné ze zahraničí (Haagská úmluva)',
    institution: 'Úřad pro mezinárodněprávní ochranu dětí (ÚMPOD)',
    city: 'Brno',
    region: 'Jihomoravský kraj',
    address: 'Kounicova 683/14, 602 00 Brno',
    website: 'https://www.umpod.cz',
  },
  {
    type: 'STATNI_INSTITUCE',
    name: 'Kancelář veřejného ochránce práv a ochránce práv dětí',
    position: 'Ombudsman — stížnosti na postup úřadů včetně OSPOD; ochránce práv dětí',
    institution: 'Veřejný ochránce práv',
    city: 'Brno',
    region: 'Jihomoravský kraj',
    address: 'Údolní 658/39, 602 00 Brno',
    website: 'https://www.ochrance.cz',
  },
  {
    type: 'STATNI_INSTITUCE',
    name: 'Probační a mediační služba',
    position: 'Mediace mezi obětí a pachatelem, probační dohled a programy pro rodiče v konfliktu',
    institution: 'Probační a mediační služba ČR',
    city: 'Praha',
    region: 'Hlavní město Praha',
    address: 'Senovážné náměstí 995/1, 110 00 Praha 1',
    website: 'https://www.pmscr.cz',
  },
];
