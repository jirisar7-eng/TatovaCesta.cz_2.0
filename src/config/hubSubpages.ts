// Podstránky hubů, které mají hotový obsah. Huby na ně dřív neodkazovaly,
// takže byly dostupné jen přímou adresou. Titulky a popisy odpovídají
// MENU_MODULE_PAGES v PageService.
export interface HubSubpage { slug: string; title: string; description: string }

export const HUB_SUBPAGES: Record<string, HubSubpage[]> = {
  'ospod-a-z': [
    { slug: 'ospod-a-z/prvni-jednani', title: 'První jednání na OSPOD', description: 'Jak se chovat na úvodní schůzce a vytvořit dobrý dojem.' },
    { slug: 'ospod-a-z/co-si-pripravit', title: 'Co si připravit na OSPOD', description: 'Kompletní checklist dokumentů a podkladů na schůzku.' },
    { slug: 'ospod-a-z/zapis-a-protokol', title: 'Zápis a protokol na OSPOD', description: 'Jak pracovat s protokolem, kontrolovat text a uplatňovat výhrady.' },
    { slug: 'ospod-a-z/co-rict', title: 'Co říct na OSPOD', description: 'Vhodné věcné formulace zaměřené na zájem dítěte.' },
    { slug: 'ospod-a-z/co-nerikat', title: 'Co nikdy neříkat na OSPOD', description: 'Komunikační tabu, která spolehlivě poškodí vaši pozici.' },
    { slug: 'ospod-a-z/jak-reagovat', title: 'Jak reagovat na podjatost OSPOD', description: 'Jak čelit případné neobjektivitě a postupovat v mezích zákona.' },
    { slug: 'ospod-a-z/kolizni-opatrovnik', title: 'Kolizní opatrovník u soudu', description: 'Procesní úloha a vliv OSPOD na soudní rozhodnutí.' },
  ],
  'dokumentace-a-dokazy': [
    { slug: 'dokumentace-a-dokazy/chronologie', title: 'Vytvoření chronologie případu', description: 'Návod na sestavení přehledné časové osy událostí pro soud.' },
    { slug: 'dokumentace-a-dokazy/komunikace', title: 'Dokumentace zpráv a chatu', description: 'Jak strukturovat a předkládat písemnou komunikaci jako důkaz.' },
    { slug: 'dokumentace-a-dokazy/predavani', title: 'Dokumentace předávání dítěte', description: 'Jak evidovat předávání, zpoždění a průběh styku.' },
    { slug: 'dokumentace-a-dokazy/platby', title: 'Dokumentace plateb a výživného', description: 'Jak doložit úhrady a náklady na dítě.' },
    { slug: 'dokumentace-a-dokazy/skola-a-lekar', title: 'Škola a lékař v dokumentaci', description: 'Jak evidovat školní a zdravotní záležitosti dítěte.' },
    { slug: 'dokumentace-a-dokazy/svedci', title: 'Svědectví třetích osob', description: 'Jak zapojit svědky, učitele, lékaře a sousedy do dokazování.' },
    { slug: 'dokumentace-a-dokazy/udalosti', title: 'Evidence událostí', description: 'Jak zaznamenávat podstatné události věcně a ověřitelně.' },
    { slug: 'dokumentace-a-dokazy/co-nedelat', title: 'Čeho se vyvarovat u důkazů', description: 'Zákonné hranice dokazování a ochrana před trestním stíháním.' },
  ],
  'tvrzeni-druheho-rodice': [
    { slug: 'tvrzeni-druheho-rodice/dite-nechce-k-otci', title: 'Tvrzení: „Dítě k otci nechce“', description: 'Jak reagovat na argumenty, že dítě odmítá styk z vlastní vůle.' },
    { slug: 'tvrzeni-druheho-rodice/otec-se-nestara', title: 'Tvrzení: „Otec se dříve nestaral“', description: 'Jak doložit kontinuitu své péče a rodičovskou způsobilost.' },
    { slug: 'tvrzeni-druheho-rodice/otec-nema-cas', title: 'Tvrzení: „Otec nemá čas“', description: 'Jak obhájit pracovní flexibilitu a časovou kapacitu pro péči.' },
    { slug: 'tvrzeni-druheho-rodice/otec-nema-bydleni', title: 'Tvrzení: „Otec nemá bydlení“', description: 'Jak doložit materiální zázemí a připravit se na šetření.' },
    { slug: 'tvrzeni-druheho-rodice/stridava-pece-skodi', title: 'Tvrzení: „Střídavka dítěti škodí“', description: 'Jak argumentovat vědeckými studiemi ve prospěch střídavé péče.' },
    { slug: 'tvrzeni-druheho-rodice/otec-neplati-vyzivne', title: 'Tvrzení: „Otec neplatí výživné“', description: 'Jak doložit úhrady nákladů a plnění vyživovací povinnosti.' },
    { slug: 'tvrzeni-druheho-rodice/otec-manipuluje-dite', title: 'Tvrzení: „Otec manipuluje dítě“', description: 'Jak věcně reagovat na obvinění z manipulace.' },
  ],
  'dite-v-konfliktu': [
    { slug: 'dite-v-konfliktu/konflikt-loajality', title: 'Konflikt loajality dětí', description: 'Jak chránit dítě před pocitem viny a zrady jednoho z rodičů.' },
    { slug: 'dite-v-konfliktu/predavani', title: 'Tranzitní stres dětí', description: 'Jak zvládat pláč a nervozitu dítěte při přechodu mezi rodiči.' },
    { slug: 'dite-v-konfliktu/dite-odmita-jit', title: 'Když dítě odmítá jít k otci', description: 'Krizová doporučení a deeskalační postup při odporu dítěte.' },
    { slug: 'dite-v-konfliktu/skola', title: 'Komunikace se školou', description: 'Jak uplatnit svá rodičovská práva na informace ve škole.' },
    { slug: 'dite-v-konfliktu/psycholog', title: 'Zapojení psychologa', description: 'Kdy vyhledat odbornou psychologickou pomoc a jak s ní pracovat.' },
    { slug: 'dite-v-konfliktu/co-rikat', title: 'Co dítěti říkat', description: 'Věku přiměřené formulace bez zatěžování dítěte sporem.' },
    { slug: 'dite-v-konfliktu/co-nerikat', title: 'Co dítěti neříkat', description: 'Věty, které dítě staví mezi rodiče.' },
  ],
  'co-nedelat': [
    { slug: 'co-nedelat/komunikace', title: 'Jak (ne)komunikovat', description: 'Metodika bezpečné a věcné komunikace s bývalou partnerkou.' },
    { slug: 'co-nedelat/predavani', title: 'Jak (ne)předávat dítě', description: 'Bezpečné a klidné předávání dítěte bez partnerských střetů.' },
    { slug: 'co-nedelat/dite', title: 'Jak (ne)jednat před dítětem', description: 'Ochrana dětského bezpečí a psychiky před partnerským sporem.' },
    { slug: 'co-nedelat/osp', title: 'Jak (ne)jednat s OSPOD', description: 'Jak se chovat na úřadě a prokázat svou rodičovskou kapacitu.' },
    { slug: 'co-nedelat/soud', title: 'Jak se (ne)chovat u soudu', description: 'Procesní taktika, sebekontrola a věcné vystupování v soudní síni.' },
    { slug: 'co-nedelat/socialni-site', title: 'Co (ne)dávat na internet', description: 'Právní rizika a dopady veřejného komentování sporu.' },
    { slug: 'co-nedelat/ai', title: 'Jak (ne)využívat AI', description: 'Zásady odpovědné a bezpečné práce s AI asistenty bez chyb.' },
  ],
};
