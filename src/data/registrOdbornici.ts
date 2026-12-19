import type { EntityType } from '../types';

// Ověření odborníci do registru (19. 12. 2026): soudní znalci
// (seznam MSp seznat.justice.cz / oficiální weby pracovišť), advokáti
// se zaměřením 33 rodinné právo (detail v ČAK, stav Aktivní) a
// rodinné poradny (oficiální weby provozovatelů). Souřadnice
// geokódované z přesné adresy přes OpenStreetMap Nominatim
// 19. 12. 2026 a zkontrolované, že padnou do uvedeného města —
// bez souřadnic se subjekt na mapě nezobrazí.
//
// Důvod vzniku: dosavadní seed (nonOspodSubjekty) obsahoval
// 16 znalců, 14 advokátů a 14 poraden bez ověření. Kontrola
// 19. 12. 2026: žádný z 16 znalců nebyl v seznamu MSp nalezen,
// 3/3 kontrolovaní advokáti měli cizí evidenční číslo ČAK a
// 3/5 kontrolovaných adres poraden nesedělo. Proto se staré
// záznamy při synchronizaci vrací do PENDING_VERIFICATION
// (viz neovereneSeedJmena) a nahrazují je ověřené níže.

export interface RegistrOdbornik {
  type: Extract<EntityType, 'ZNALEC' | 'ADVOKAT' | 'PORADNA_CHARITA'>;
  name: string;
  titleBefore?: string;
  position: string;
  institution: string;
  city: string;
  region: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  email?: string;
  website: string;
}

const znalec = (
  name: string, titleBefore: string, position: string, institution: string,
  city: string, region: string, address: string, lat: number, lng: number,
  website: string, phone?: string, email?: string,
): RegistrOdbornik => ({ type: 'ZNALEC', name, titleBefore, position, institution, city, region, address, lat, lng, website, phone, email });

const advokat = (
  name: string, titleBefore: string, evCislo: string,
  city: string, region: string, address: string, lat: number, lng: number,
  website: string, phone?: string, email?: string,
): RegistrOdbornik => ({
  type: 'ADVOKAT', name, titleBefore,
  position: `Advokát — zaměření dle ČAK: rodinné právo, výchova, výživné (ev. č. ČAK ${evCislo})`,
  institution: 'Advokátní kancelář', city, region, address, lat, lng, website, phone, email,
});

const poradna = (
  name: string, institution: string, city: string, region: string,
  address: string, lat: number, lng: number, website: string,
  phone?: string, email?: string,
): RegistrOdbornik => ({
  type: 'PORADNA_CHARITA', name,
  position: 'Manželské a rodinné poradenství, pomoc při rozchodu a péči o děti',
  institution, city, region, address, lat, lng, website, phone, email,
});

export const registrOdbornici: RegistrOdbornik[] = [
  // Soudní znalci — psychologie/psychiatrie, děti a rodina (11 krajů)
  znalec('Lucie Skalíková', 'PhDr.', 'Soudní znalkyně — psychologie dítěte, rodiny a výchovy', 'ANALYSE Group s.r.o.', 'Praha', 'Hlavní město Praha', 'Královická 1079/7, 100 00 Praha', 50.0660516, 14.5079711, 'https://www.soudniexperti.cz/znalec/lucie-skalikova', '+420 777 159 524', 'lucie@skalik.cz'),
  znalec('Jaroslava Fabíková', 'PhDr.', 'Soudní znalkyně — zdravotnictví, psychiatrie, dětská psychologie', 'FN Motol, oddělení klinické psychologie', 'Ořech', 'Středočeský kraj', 'Karlštejnská 64, 252 25 Ořech', 50.0180201, 14.2952913, 'https://www.fnmotol.cz/kliniky-a-ambulance/oddeleni-klinicke-psychologie/', '+420 603 257 728', 'jaroslava.fabikova@fnmotol.cz'),
  znalec('Martina Rezková', 'PhDr. Bc.', 'Soudní znalkyně — psychologie, problematika rodinných vztahů a střídavé péče', 'Psychologická ordinace, Poliklinika Slovany', 'Plzeň', 'Plzeňský kraj', 'Francouzská třída 2080/4, 326 00 Plzeň', 49.7307764, 13.4008013, 'https://www.psychologrezkova.cz/soudni-posudky/', '+420 603 923 951', 'martina.rezkova@seznam.cz'),
  znalec('Libor Pytel', 'PhDr. Mgr.', 'Soudní znalec — psychologie dětí, mládeže a dospělých', 'Adia', 'České Budějovice', 'Jihočeský kraj', 'Riegrova 2668/6c, 370 01 České Budějovice', 48.9782438, 14.4766089, 'https://www.adia.cz/', '+420 734 785 487', 'pytel@adia.cz'),
  znalec('Ludmila Houdková', 'PhDr. PaedDr. Mgr.', 'Soudní znalkyně — klinická a forenzní psychologie, psychologie rodiny a dítěte', 'Psychologie Louny', 'Louny', 'Ústecký kraj', 'Purkyňova 1384, 440 01 Louny', 50.3530922, 13.7953053, 'https://www.psychologielouny.cz/', '+420 723 189 440'),
  znalec('Václav Mrštík', 'PhDr.', 'Soudní znalec — školství, dětská psychologie', 'Soudní znalec', 'Hradec Králové', 'Královéhradecký kraj', 'Severní 740/17, 500 03 Hradec Králové', 50.2210465, 15.8441918, 'https://www.soudniexperti.cz/znalec/vaclav-mrstik', '+420 724 064 913', 'MrstikVaclav@seznam.cz'),
  znalec('Štěpánka Havlíková', 'PhDr. Mgr.', 'Soudní znalkyně — klinická psychologie, pedopsychologie, rodinné právo', 'Psychologická ordinace', 'Třebíč', 'Kraj Vysočina', 'Palachova 227/16, 674 01 Třebíč', 49.2240816, 15.8746270, 'http://www.psychologsh.cz/sluzby-soudni-znalectvi.php', '+420 603 835 503', 'havlikovas@centrum.cz'),
  znalec('Ivana Greplová', 'MUDr.', 'Soudní znalkyně — psychiatrie a pedopsychiatrie', 'Privátní psychiatr pro děti a dospělé', 'Brno', 'Jihomoravský kraj', 'Údolní 392/16, 602 00 Brno', 49.1976235, 16.5997842, 'https://psychiatr-brno.cz/', '+420 542 215 732', 'ivana.greplova@seznam.cz'),
  znalec('Radko Obereignerů', 'doc. PhDr.', 'Soudní znalec — psychologie dětí, mládeže, rodiny, výchovy a vzdělávání', 'Psychologická diagnostika a psychoterapie', 'Olomouc', 'Olomoucký kraj', 'Fischerova 697/22, 779 00 Olomouc', 49.5728160, 17.2546086, 'https://www.psychologieolomouc.cz/profil/', '+420 606 890 240', 'psychologieolomouc@seznam.cz'),
  znalec('Anna Černohorská', 'PhDr.', 'Soudní znalkyně — klinická psychologie dětí a dospělých', 'Psychologie Vsetín', 'Vsetín', 'Zlínský kraj', 'Smetanova 1244, 755 01 Vsetín', 49.3351643, 17.9977981, 'https://psycholog-vsetin.webnode.cz/', '+420 606 552 127', 'cernohorska13@seznam.cz'),
  znalec('Jaroslav Matýs', 'MUDr.', 'Soudní znalec — dětská a dorostová psychiatrie', 'Ambulance dětské psychiatrie', 'Ostrava', 'Moravskoslezský kraj', 'Na Tabulkách 441/55, 711 00 Ostrava', 49.8985103, 18.3107035, 'https://www.jaroslavmatys.cz/detska-psychiatrie/soudni-znalec', undefined, 'pedopsychiatriematysj@seznam.cz'),

  // Advokáti se zaměřením 33 dle ČAK, stav Aktivní (12 krajů)
  advokat('Alexandra Floriánová', 'Mgr.', '16374', 'Praha', 'Hlavní město Praha', 'Štefánikova 75/48, 150 00 Praha', 50.0776259, 14.4043778, 'https://vyhledavac.cak.cz/Contact/Details/39068292-6523-e711-80d5-00155d040b0c', undefined, 'florianova@akflorianova.cz'),
  advokat('Kateřina Králíková', 'Mgr.', '21777', 'České Budějovice', 'Jihočeský kraj', 'Široká 432/11, 370 01 České Budějovice', 48.9730562, 14.4745623, 'https://vyhledavac.cak.cz/Contact/Details/93e09334-f103-f011-b812-00155deecf2e', '+420 601 385 562', 'kralikova@advokatibudejovice.cz'),
  advokat('Daniela Kovářová', 'JUDr.', '00312', 'Štěnovice', 'Plzeňský kraj', 'Čižická 515, 332 09 Štěnovice', 49.6694613, 13.4001826, 'https://vyhledavac.cak.cz/Contact/Details/3e4c5684-6723-e711-80d5-00155d040b0c', '+420 602 414 550', 'kovarova@akkovarova.cz'),
  advokat('Jan Horych', 'JUDr.', '19460', 'Karlovy Vary', 'Karlovarský kraj', 'Bělehradská 1094/4, 360 01 Karlovy Vary', 50.2289878, 12.8672620, 'https://vyhledavac.cak.cz/Contact/Details/5b41124a-a912-eb11-80e8-00155dde7d3e', '+420 353 222 038', 'jhorych@advokatkv.cz'),
  advokat('Eva Řeháčková Gruzovská', 'Mgr.', '12381', 'Ústí nad Labem', 'Ústecký kraj', 'Dobětická 2333/10, 400 01 Ústí nad Labem', 50.6619885, 14.0457837, 'https://www.cak.cz/advokat-detail/836a7e32-6223-e711-80d5-00155d040b0c', '+420 604 580 904', 'gruzovskaeva@seznam.cz'),
  advokat('Jan Šourek', 'Mgr.', '21455', 'Liberec', 'Liberecký kraj', 'U Soudu 363/10, 460 01 Liberec', 50.7704186, 15.0470649, 'https://www.cak.cz/advokat-detail/6e1cb6de-402d-ef11-b80f-00155deecf13', '+420 485 252 150', 'jan.sourek@spolak.cz'),
  advokat('Klára Francová', 'Mgr.', '16708', 'Dvůr Králové nad Labem', 'Královéhradecký kraj', 'Sadová 1771, 544 01 Dvůr Králové nad Labem', 50.4345888, 15.8201663, 'https://www.cak.cz/advokat-detail/be1d2402-6523-e711-80d5-00155d040b0c', '+420 602 402 890', 'francova@akfrancova.cz'),
  advokat('Tomáš Hemerka', 'Mgr.', '20845', 'Polička', 'Pardubický kraj', 'Tyršova 169, 572 01 Polička', 49.7161450, 16.2655063, 'https://www.cak.cz/advokat-detail/0e106361-7bf5-ed11-80f7-00155d64235b', '+420 607 271 696', 'tomas@advokathemerka.cz'),
  advokat('Veronika Robotková', 'Mgr.', '19467', 'Velké Meziříčí', 'Kraj Vysočina', 'Náměstí 13/15, 594 01 Velké Meziříčí', 49.3539251, 16.0132475, 'https://vyhledavac.cak.cz/Contact/Details/e35766a6-b412-eb11-80e8-00155dde7d3e', '+420 734 259 101', 'robotkova@advokatkavm.cz'),
  advokat('Martina Grochová', 'Mgr.', '20533', 'Brno', 'Jihomoravský kraj', 'Jezuitská 14/13, 602 00 Brno', 49.1972331, 16.6108608, 'https://vyhledavac.cak.cz/Contact/Details/c526d02e-9f4f-ed11-80f2-00155dde7d3e', '+420 604 774 447', 'grochova@akgrochova.cz'),
  advokat('Veronika Grebeňová', 'JUDr.', '17205', 'Zlín', 'Zlínský kraj', 'Zahradní 1297, 763 02 Zlín', 49.2079283, 17.5933271, 'https://www.cak.cz/advokat-detail/d8cb3cfa-6323-e711-80d5-00155d040b0c', '+420 734 789 255', 'info@grebenova.cz'),
  advokat('Adam Taraba', 'Mgr.', '20394', 'Opava', 'Moravskoslezský kraj', 'Dolní náměstí 304/22, 746 01 Opava', 49.9394604, 17.9053624, 'https://www.cak.cz/advokat-detail/55b15552-3aed-ec11-80f2-00155dde7d3e', '+420 778 887 331', 'taraba.advokat@gmail.com'),

  // Rodinné poradny — jeden ověřený zástupce za každý kraj
  poradna('Poradna pro rodinu, manželství a mezilidské vztahy – Praha 6', 'Centrum sociálních služeb Praha', 'Praha', 'Hlavní město Praha', 'Dejvická 255/18, 160 00 Praha 6', 50.0979175, 14.4021671, 'https://www.csspraha.cz/poradna-dejvicka', '+420 731 056 164', 'magdalena.zuzankova@csspraha.cz'),
  poradna('Centrum psychologicko-sociálního poradenství – Kolín', 'Centrum psychologicko-sociálního poradenství Středočeského kraje, p. o.', 'Kolín', 'Středočeský kraj', 'Školská 60, 280 02 Kolín', 50.0276649, 15.2046953, 'https://www.cpspsk.cz/seznam-poraden', '+420 321 725 151'),
  poradna('Středisko pro rodinu a mezilidské vztahy České Budějovice', 'Středisko pro rodinu a mezilidské vztahy a Linka důvěry ČB o. p. s.', 'České Budějovice', 'Jihočeský kraj', 'Nádražní 105/47, 370 01 České Budějovice', 48.9763152, 14.4867592, 'https://www.rodinnaporadnacb.cz/kontakt', '+420 387 438 703', 'spramv@gmail.com'),
  poradna('Poradna pro rodinu, manželství a mezilidské vztahy Plzeň', 'Poradna pro rodinu, manželství a mezilidské vztahy, o. p. s.', 'Plzeň', 'Plzeňský kraj', 'Denisovo nábřeží 1000/4, 301 00 Plzeň', 49.7450790, 13.3830598, 'https://www.poradnaplzen.cz/kontakt/', '+420 775 263 426', 'info@poradnaplzen.cz'),
  poradna('Manželská a rodinná poradna Res vitae', 'Res vitae, z. s.', 'Karlovy Vary', 'Karlovarský kraj', 'Blahoslavova 659/18, 360 09 Karlovy Vary', 50.2357523, 12.8875462, 'https://resvitae.cz/manzelska-rodinna-poradna', '+420 353 226 296', 'poradna@resvitae.cz'),
  poradna('Poradna pro rodinu a mezilidské vztahy Ústí nad Labem', 'Poradna pro rodinu a mezilidské vztahy, o. p. s.', 'Ústí nad Labem', 'Ústecký kraj', 'Prokopa Diviše 1605/5, 400 01 Ústí nad Labem', 50.6632936, 14.0323478, 'https://www.poradna-unl.cz/kontakt/', '+420 775 234 159', 'poradna.ul@centrum.cz'),
  poradna('Poradna pro rodinu, manželství a mezilidské vztahy Liberec', 'Centrum intervenčních a psychosociálních služeb Libereckého kraje, p. o.', 'Liberec', 'Liberecký kraj', 'Dvorská 445/10, 460 05 Liberec', 50.7655811, 15.0719461, 'https://www.rpliberec.cz/kontakty.html', '+420 485 108 866', 'info@rpliberec.cz'),
  poradna('Manželská a rodinná poradna Hradec Králové', 'Centrum sociální pomoci a služeb o. p. s.', 'Hradec Králové', 'Královéhradecký kraj', 'Jeronýmova 814, 500 02 Hradec Králové', 50.2096690, 15.8232054, 'https://csps-hk.cz/manzelska-a-rodinna-poradna/', '+420 607 248 533', 'poradna.hk@csps-hk.cz'),
  poradna('Poradna pro rodinu Pardubického kraje – Pardubice', 'Poradna pro rodinu Pardubického kraje, p. o.', 'Pardubice', 'Pardubický kraj', 'Mozartova 449, 530 09 Pardubice', 50.0440662, 15.7488007, 'https://poradnapardubice.cz/kontakty/', '+420 603 273 948', 'pardubice@poradnapardubice.cz'),
  poradna('Psychocentrum – manželská a rodinná poradna Jihlava', 'Psychocentrum – manželská a rodinná poradna Kraje Vysočina, p. o.', 'Jihlava', 'Kraj Vysočina', 'Pod Příkopem 934/4, 586 01 Jihlava', 49.3931314, 15.5862756, 'https://www.psychocentrum.cz/kontakty', '+420 567 308 855', 'poradna.ji@psychocentrum.cz'),
  poradna('Manželská a rodinná poradna Starobrněnská (Bethesda)', 'Centrum sociálních služeb, p. o. Brno', 'Brno', 'Jihomoravský kraj', 'Starobrněnská 7, 602 00 Brno', 49.1922971, 16.6071172, 'https://css.brno.cz/poradenske-sluzby/nase-sluzby/mrp-behesda', '+420 724 837 831', 'mrpbethesda@cssbrno.cz'),
  poradna('Poradna pro rodinu Olomouc', 'Středisko sociální prevence Olomouc, p. o.', 'Olomouc', 'Olomoucký kraj', 'Na Vozovce 622/26, 779 00 Olomouc', 49.5927394, 17.2395622, 'https://www.ssp-ol.cz/poradny-pro-rodinu/poradny-pro-rodinu-1/poradna-pro-rodinu-olomouc', '+420 585 413 540', 'ppr.olomouc@ssp-ol.cz'),
  poradna('Rodinná poradna Ostrava', 'Centrum sociálních služeb Ostrava, o. p. s.', 'Ostrava', 'Moravskoslezský kraj', 'Jahnova 867/12, 709 00 Ostrava', 49.8254632, 18.2512784, 'https://csso.cz/rodinne-poradenstvi', '+420 605 292 252', 'poradnaostrava@css-ostrava.cz'),
  poradna('Poradenské centrum Zlín', 'Poradenské a krizové centrum, p. o.', 'Zlín', 'Zlínský kraj', 'U Náhonu 5208, 760 01 Zlín', 49.2292376, 17.6760375, 'https://pkcentrum.cz/nase-sluzby/poradenske-centrum/', '+420 777 219 150', 'pc@pkcentrum.cz'),
];

// Staré neověřené seed záznamy (nonOspodSubjekty): při synchronizaci
// se jim v DB stáhne falešné VERIFIED na PENDING_VERIFICATION.
// Nic se nemaže — záznam může administrátor ověřit a vrátit zpět.
export const neovereneSeedJmena: Record<string, string[]> = {
  ZNALEC: ['Marie Svobodová', 'Petr Dvořák', 'Jana Veselá', 'Alena Malá', 'Karel Šimůnek', 'Zuzana Nováková', 'Hana Kučerová', 'Věra Horáková', 'Marcela Tichá', 'Jaroslav Beneš', 'Eva Procházková', 'Petr Říčan', 'Radka Svobodová', 'Martina Vlková', 'Daniela Růžičková', 'Robert Horák'],
  ADVOKAT: ['Tomáš Novotný', 'Martin Procházka', 'Petr Havlíček', 'Lenka Kučerová', 'Jan Svoboda', 'Radek Veselý', 'David Král', 'Pavel Soukup', 'Roman Kovář', 'Aleš Novák', 'Hana Dvořáková', 'Kamil Beneš', 'Stanislav Valenta', 'Vít Černý'],
  PORADNA_CHARITA: ['Poradna pro rodinu Středočeského kraje', 'Centrum intervenční a sociální pomoci Liberec', 'Poradna pro rodinu Vysočina', 'Poradna pro rodinu Zlín', 'Poradna pro rodinu Ostrava', 'Oblastní charita Karlovy Vary - Poradna', 'Diecézní charita Hradec Králové - Rodinná poradna', 'Krizové centrum Pardubice'],
};

// Opravy adres skutečných organizací ze starého seedu podle
// oficiálních webů (19. 12. 2026) včetně souřadnic pro mapu.
export const opravyAdresPoraden = [
  { name: 'Centrum LOCIKA, z.ú.', address: 'Umělecká 588/6, 170 00 Praha 7', lat: 50.1020667, lng: 14.4279044, phone: '+420 734 441 233', email: 'info@centrumlocika.cz', website: 'https://www.centrumlocika.cz/kontakt' },
  { name: 'Krizové centrum pro děti a rodinu v Jihočeském kraji', address: 'Nová 1871/5, 370 01 České Budějovice', lat: 48.9779637, lng: 14.4788662, phone: '+420 776 763 176', email: 'pomoc@ditevkrizi.cz', website: 'https://kccb.cz/kontakt/' },
  { name: 'Diecézní charita Plzeň - Rodinná poradna', address: 'Cukrovarská 16, 301 00 Plzeň', lat: 49.7364895, lng: 13.3807692, website: 'https://www.dchp.cz/adresar-pro-verejnost/?targetGroup=rdm' },
  { name: 'Centrum pro rodinu a sociální péči Brno', address: 'Biskupská 280/7, 602 00 Brno', lat: 49.1918004, lng: 16.6067855, phone: '+420 542 217 464', email: 'info@crsp.cz', website: 'https://www.crsp.cz/' },
  { name: 'Charitní poradna Olomouc', address: 'Wurmova 588/5, 779 00 Olomouc', lat: 49.59656, lng: 17.26156, phone: '+420 605 073 732', email: 'info@olomouc.charita.cz', website: 'https://www.olomouc.charita.cz/o-nas/adresa-a-sidlo/' },
  { name: 'Poradna pro rodinu Ústí nad Labem', address: 'Sociální péče 3316/12, 400 11 Ústí nad Labem', lat: 50.6812545, lng: 14.0223620 },
];
