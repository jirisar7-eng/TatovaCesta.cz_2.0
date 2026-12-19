// Tipy na načítací obrazovce — jen funkce, které portál skutečně má.
// Stejné tipy jsou i v index.html (statický preloader před načtením
// aplikace); test hlídá, že se seznamy nerozejdou. Krizová čísla sem
// nepatří (Jiří 19. 12. 2026) — krizová pomoc zůstává v tlačítku
// „Potřebuji pomoc“, na krizových stránkách a v patičce.

export interface LoadingTip {
  title: string;
  desc: string;
}

export const LOADING_TIPS: LoadingTip[] = [
  { title: 'CoParent Hub', desc: 'Společný prostor obou rodičů: kalendář péče, deník předávání, výdaje, dohody a pozvánka druhého rodiče e-mailem.' },
  { title: 'Můj případ', desc: 'Osobní spis s dětmi, dokumenty a důkazy, časovou osou, úkoly a lhůtami na jednom místě.' },
  { title: 'Import rozsudku', desc: 'Nahrajte PDF rozsudku nebo dohody — údaje z výroku se předvyplní ke kontrole a nový dokument přepíše aktuální úpravu, původní zůstane v historii.' },
  { title: 'Registr a mapa subjektů', desc: 'Soudy, OSPOD, poradny a další instituce z oficiálních seznamů; registr i mapa počítají ze stejných dat.' },
  { title: 'Kalkulačka výživného', desc: 'Orientační výpočet výživného podle příjmů a režimu péče. Výsledek je orientační, rozhoduje soud.' },
  { title: 'Generátor formulářů', desc: 'Vzory návrhů a podání k soudu i OSPOD, které si vyplníte a stáhnete.' },
  { title: 'Soukromé zprávy', desc: 'Zprávy mezi uživateli portálu přímo v aplikaci, s upozorněním na nové zprávy.' },
  { title: 'Notifikace', desc: 'V profilu si zapnete e-mailová i systémová upozornění na termíny, CoParent a odpovědi — bez obsahu zpráv a částek.' },
  { title: 'Jazyky a národnosti', desc: 'Přehled jazyků portálu a informací pro cizince v českém opatrovnickém řízení.' },
  { title: 'Manuál portálu', desc: 'Návod ke všem funkcím portálu s vyhledáváním — když nevíte, kde co najít.' },
];

/** Tip se ukáže vždy, když načítání trvá déle než krátký okamžik. */
export const LOADING_TIP_DELAY_MS = 400;
/** Střídání tipů — dost pomalu na přečtení. */
export const LOADING_TIP_ROTATE_MS = 5500;
/** Po této době loading pravdivě řekne, že to trvá déle, a nabídne obnovení. */
export const LOADING_LONG_MS = 12000;
