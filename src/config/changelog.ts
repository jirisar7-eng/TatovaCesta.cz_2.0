// Veřejný changelog portálu Táta má právo — jediný zdroj textů pro
// stránku /changelog. Pravdivost: uvádíme jen funkce, které portál
// skutečně má; hranice (AI model, právní poradenství, revize obsahu)
// jsou uvedené výslovně v CHANGELOG_NOTES, ne schované.

export const CHANGELOG_PATH = '/changelog';
export const CHANGELOG_ALIASES = ['changelog', 'historie-verzi', 'co-je-noveho'] as const;

export interface ChangelogGroup {
  title: string;
  items: string[];
}

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  summary: string;
  groups: ChangelogGroup[];
}

export const CHANGELOG_NOTES: string[] = [
  'Informace na portálu nejsou právní poradenství a nenahrazují advokáta ani odbornou pomoc.',
  'Okamžité odpovědi v chatu dává AI asistent portálu, ne Sofie osobně — v okně je to vždy pravdivě označené. Sofie osobně odpovídá přes frontu dotazů.',
  'Citlivé AI funkce pracují jen se schváleným AI modelem. Bez něj portál pravdivě hlásí nedostupnost místo vymyšlené odpovědi.',
  'Právní obsah prochází odbornou revizí; do jejího dokončení berte texty jako orientační.',
  'Changelog sledujeme od verze 2.0.1. Starší vývoj shrnuje příběh zakladatele.',
];

export const CHANGELOG_RELEASES: ChangelogRelease[] = [
  {
    version: '2.0.2',
    date: '19. 12. 2026',
    title: 'Všechny funkce na jednom místě',
    summary:
      'Verze 2.0.2 sjednocuje číslování s ostatními projekty Synthesis, přidává mobilní aplikaci, offline režim, systémové notifikace a veřejný přehled všech funkcí portálu.',
    groups: [
      {
        title: 'Pomoc a právní orientace',
        items: [
          'Krizová pomoc a SOS plán — první kroky v akutní situaci, linky pomoci a krizová čísla',
          'Právní poradna a dotazy',
          'Průvodce opatrovnickým řízením, OSPOD, soudním jednáním a nahlížením do spisu',
          'Práva otců a rodičovská odpovědnost',
          'Znalecké posudky, odvolání a ústavní stížnosti, výkon rozhodnutí a maření péče',
          'Mezinárodní spory a únosy dětí',
          'Judikatura Ústavního a Nejvyššího soudu',
          'Zákony a e-Sbírka předpisů, kalendář zákonných procesních lhůt',
          'Registr a hodnocení subjektů rozšířený o policii, státní zastupitelství a celostátní instituce (ÚMPOD, ombudsman, Probační a mediační služba) včetně počtů podle kategorie, řazení, hledání bez diakritiky a sdílitelných odkazů na kategorii',
          'Mapa subjektů propracovaná: hledání bez diakritiky, pravdivé počty kategorií, řazení a nejbližší instituce podle polohy (jen po kliknutí, poloha se nikam neposílá), shlukování značek, navigace k subjektu a sdílitelná adresa s filtry',
          'Registr odborníků ověřený: 11 soudních znalců z psychologie a psychiatrie, 12 advokátů se zaměřením na rodinné právo dle ČAK a 14 rodinných poraden (jeden zástupce za každý kraj) včetně souřadnic pro mapu; staré neověřené záznamy jsou označené jako čekající na ověření a adresy poraden opravené podle oficiálních webů',
          'Registr subjektů po systematickém průchodu oficiálními seznamy: přes 3 600 ověřených subjektů — všech 97 státních zastupitelství, 1 330 aktivních advokátů se zaměřením na rodinné právo dle ČAK, intervenční a krizová centra, azylové domy pro rodiny s dětmi, sociálně aktivizační služby, pedagogicko-psychologické poradny a speciálně pedagogická centra, střediska výchovné péče a dětské domovy z registrů MPSV a MŠMT; každý záznam má zdroj ověření a datum, souřadnice z RÚIAN a u úřadů i veřejně dohledatelné pracovníky (vedení zastupitelství, vedoucí zařízení, ředitelé). Registr, mapa, přehled kategorií i API počítají ze stejného seznamu, takže počty sedí; subjekty s utajenou adresou jsou v registru bez polohy na mapě. Úplný seznam znalců Ministerstva spravedlnosti se zatím nepodařilo strojově získat, v registru je 11 ověřených znalců',
          'Memento otců',
        ],
      },
      {
        title: 'Dítě a spolurodičovství',
        items: [
          'Psychologický vývoj a emoce dítěte, péče o novorozence a malé děti',
          'Škola, školka a informovanost rodiče; lékařská péče, OČR a dokumentace',
          'Výzkumy citové vazby a přespávání',
          'CoParent Hub — společný nástroj rodičů: zprávy, žádosti, výdaje, dohody a pozvánky',
          'Nový rozsudek nebo dohoda přepíše aktuální údaje v CoParentu i Mém případě (péče, rozvrh, výživné) bez duplicitního dítěte; původní dohody, rozsudky, plány péče i výživné zůstávají v historii s datem platnosti a nahrazení. Jméno dítěte už nikdy neobsahuje větu z výroku rozsudku',
          'Naplánovaná předání v CoParentu vznikají z rozvrhu rozsudku/dohody (začátky a konce péče, sudý/lichý týden) jen do budoucna a bez duplicit; dřívější vymyšlené datum „dnes + 3 dny“ už nevzniká a uplynulý nepotvrzený termín je v deníku označený jako uplynulý',
          'Trezor tajemství vyžaduje otisk prstu: otevření trezoru (zobrazení hodnot, přidání i úprava) vyžaduje čerstvé ověření otiskem, obličejem nebo PINem zařízení na 5 minut jen pro trezor, i na tabletu; passkey se registruje zvlášť per zařízení v profilu se seznamem zařízení a odebráním, bez passkey trezor hodnoty neukáže a nabídne registraci po 2FA, při ztrátě zařízení je nouzová cesta heslo + kód 2FA. Každé odemčení i selhání se audituje bez hodnot',
          'Mapy.cz API a všechna tajemství do trezoru: geokódování adres, reverzní geokódování a našeptávač míst přes Mapy.cz s klíčem z trezoru (MAPY_API_KEY), bez klíče pravdivý fallback OpenStreetMap/Nominatim, cache a stav konektoru v administraci. Všechny klíče portálu patří do trezoru majitele podle aliasů a backend si je čte sám (přehled nastaveno/chybí, poslední použití/ověření, přesun z .env uvnitř serveru bez vypsání hodnoty); v .env zůstává jen bootstrap minimum SECRET_VAULT_KEY, DATABASE_URL a JWT_SECRET. Sofie do trezoru dál jen zapisuje a nikdy ho nečte',
          'Externí právní zdroje EUR-Lex, HUDOC a ověření datové schránky: předpisy EU k rodičovské odpovědnosti a výživnému z CELLARu Úřadu pro publikace EU s odkazem na originál v EUR-Lexu, rozsudky Evropského soudu pro lidská práva k článku 8 z HUDOCu (volitelně jen ČR) a ověření ID datové schránky orgánu veřejné moci ze Seznamu datových schránek; vše bezplatně bez klíče, s cache, pravdivým stavem v administraci Státní data & API Hub a označením externího zdroje',
          'Načítací obrazovka ve vzhledu portálu (světlá i tmavá podle nastavení uživatele a zařízení) se střídajícími se tipy na skutečné funkce — tip se ukáže vždy, když načítání trvá déle než krátký okamžik, a při dlouhém načítání nabídne obnovení stránky',
          'CoParent pozvánky chodí pozvanému e-mailem s kódem, rolí (rodič/otec/matka/mediátor/advokát) a platností 48 hodin; kód má 20 znaků, ukazuje se jen jednorázově při vytvoření/znovuposlání a v databázi je jen jeho hash a portál pravdivě hlásí, když se e-mail neodeslal',
          'CoParent bezpečnost po Auditu 01: kód pozvánky jen jako hash v databázi a jednorázové zobrazení, atomické přijetí pozvánky, audit log bez e-mailů/částek/jmen dětí, export jen pro rodiče, synchronizace rozsudku z Mého případu jen do prostoru rodiče, ruční předání ne v minulosti ani duplicitně a opakovaný import téhož rozsudku bez duplicit',
          'CoParent role s omezenými právy: mediátor a advokát mají jen čtení a komunikaci, správu členů, pozvánek, dětí a dohod i rozhodování mají jen rodiče; čekající pozvánku lze poslat znovu s novým kódem (starý přestane platit)',
          'Majitel portálu už není odmítaný u akcí pro administrátory (například ruční synchronizace e-Sbírky) — role v administraci fungují jako hierarchie, vyšší zahrnuje nižší',
          'Kalkulačka výživného',
          'Finanční a majetkové vypořádání (SJM)',
          'Deeskalační komunikace podle metody B.I.F.F.',
          'Simulátor modelů péče a předávání dítěte',
        ],
      },
      {
        title: 'Dokumenty, knihovna a vzdělávání',
        items: [
          'Vzory návrhů a podání ke stažení',
          'Generátor formulářů',
          'Encyklopedie a právní slovník (wiki)',
          'Katalog odborných studií a výzkumů',
          'Odborné články a analýzy, časté dotazy (FAQ)',
          'Statistiky a data ČR',
          'Kurzy a akademie pro rodiče, videotéka a webináře',
          'Kvízy a opatrovnický trenažér',
          'Novinky dělené na vývoj portálu, témata, právo a komunitu',
        ],
      },
      {
        title: 'Komunita a projekt',
        items: [
          'Komunitní fórum a příběhy a zkušenosti otců',
          'O projektu, příběh zakladatele a veřejný profil Sofie',
          'Projekty ekosystému Synthesis — přehled všech 14 projektů se stavem a verzemi',
          'Dobrovolnictví: hledáme dobrovolníky, kodex dobrovolníka a e-dohoda o spolupráci',
          'Podpořte nás a vznik připravovaného spolku',
          'Sponzoři a partneři a sekce bannerů na stránce Podpořte nás: 6 stylů (klasický světlý/tmavý, Dítě potřebuje oba rodiče, fotka otce se synem, Nejsi v tom sám, Spravedlnost pro děti i rodiče) v 8 rozměrech s kódem pro vložení',
          'Kontakt, uživatelský manuál všech funkcí s hledáním bez diakritiky (včetně bannerů pro partnery) a mapa stránek',
          'Oficiální Facebook stránka Táta má právo propojená s portálem — odkaz v patičce, na stránce Kontakt a v manuálu, spolu s komunitní skupinou Tátova cesta',
          'Přepracované hlavní menu: hledání bez diakritiky, kategorie se rozbalují po jedné na mobilu i tabletu, rychlý přístup bez duplicit a odhlášení jen jednou',
          'Opravený přístup majitele do administrace: GitHub Publisher a další nástroje už majitele (nejvyšší roli) nezamykají venku chybou 403',
          'Jazyky pro národnosti žijící v ČR: stránka /jazyky (ikona zeměkoule v hlavičce) se základními informacemi v ukrajinštině, slovenštině, vietnamštině, ruštině, polštině, němčině, angličtině, rumunštině, bulharštině, maďarštině a mongolštině; celý portál zůstává český',
          'Veřejný changelog všech funkcí (tato stránka)',
        ],
      },
      {
        title: 'Účet, profil a soukromí',
        items: [
          'Registrace a přihlášení e-mailem, přes Google i Microsoft',
          'Profil s přehledem účtu, rozšířenými údaji a nastavením vzhledu (hustota, zaoblení, kontrast)',
          'Avatary: galerie 25 mužských a 25 ženských, generátor podle zadání, vlastní foto i foto z Google/Microsoftu',
          'Dvoufázové ověření (2FA) účtu',
          'Přihlášení otiskem prstu, obličejem nebo PINem zařízení (passkey) samo splňuje dvoufázové ověření — po otisku portál znovu nevyžaduje kód z ověřovací aplikace; heslo a Google/Microsoft kód dál vyžadují',
          'Soukromé zprávy na samostatné stránce oddělené od profilu — odpovědi Sofie i vzájemné zprávy mezi přihlášenými uživateli podle přesného e-mailu, s odpovědí přímo ze zprávy',
          'Uživatelská podpora a tikety',
          'Notifikace: 11 kategorií zvlášť pro e-mail a systémové Web Push, zkušební systémová notifikace i zkušební e-mail',
          'Upozornění na skutečné události systémově i e-mailem podle nastavení kategorií: připomínky termínů a lhůt 24 hodin předem, CoParent události, odpověď Sofie a nová soukromá zpráva (bez obsahu zpráv a částek)',
        ],
      },
      {
        title: 'Můj případ',
        items: [
          'Osobní spis: přehled s dalšími kroky a úplností spisu',
          'Děti ve spisu, soud a OSPOD, účastníci řízení a režim péče',
          'Časová osa propojená s úkoly a důkazy',
          'Péče a harmonogram, kalendář péče',
          'Trezor dokumentů a katalog důkazů, nahrávání dokumentů a import rozsudku',
          'Deník a incidenty, úkoly a lhůty, strategické zápisy',
          'Zabezpečení a export spisu, offline trezor a synchronizace',
          'Fiktivní ukázkový spis jedním tlačítkem — všechny záložky naplněné vymyšlenými údaji',
          'Propojení kalendáře péče s Rodinným kalendářem a rituály: export termínů ve zvoleném rozsahu a import rituálů zpět do spisu bez duplicit',
        ],
      },
      {
        title: 'Sofie a AI',
        items: [
          'Chatovací okno „Zeptat se Sofie“ na celém portálu',
          'Dva režimy chatu: okamžitá odpověď AI asistenta portálu (pravdivě označená, že to není Sofie) a předání složitějšího dotazu Sofii do fronty',
          'Odpověď Sofie přihlášenému tazateli do soukromých zpráv, dotaz i odpověď se po 7 dnech mažou',
          'AI právní asistent, AI průvodce procesními kroky a AI analýza spisu (Case Manager)',
          'Kontextová nabídka pomoci podle stránky, na které právě jste',
          'Import rozsudku čte údaje z výroku (péče včetně společné, rozvrh sudý/lichý týden i přes noc, předání, výživné i dlužné výživné, informační povinnost), ne z odůvodnění s návrhy rodičů; celý výrok se ukládá k dohodě',
          'Import rozsudku má lokální ML fallback: když externí AI selže, malé strojové učení na serveru doplní chybějící údaje ke kontrole (bez odeslání dokumentu dalšímu poskytovateli a bez učení z dokumentů uživatelů)',
        ],
      },
      {
        title: 'Mobil, aplikace a offline',
        items: [
          'Android aplikace (APK) Táta má právo 2.0.2 — nahrávání dokumentů, stahování a externí odkazy',
          'PWA: instalace na plochu telefonu, ikony a offline režim',
          'Offline veřejný obsah: úvod, články, FAQ a krizová čísla fungují i bez připojení; osobní stránky se do offline cache nikdy neukládají',
          'Automatická obnova po nasazení nové verze, když prohlížeč drží starou verzi stránky',
          'Mobilní rozložení s dotykovými cíli minimálně 44 px',
          'Vysouvací patička: výchozí kompaktní lišta s krizovým tlačítkem a sponzory ve viditelné části, plné odkazy a ekosystém Synthesis po rozbalení tlačítkem',
          'Tlačítko Zeptat se Sofie sedí výš — nad patičkou, cookie bannerem i výzvou k instalaci aplikace, aby nikdy nezakrývalo obsah, který nejde posunout',
          'Opravy po simulaci reálného návštěvníka: validace kalkulačky a generátoru formulářů, fórum jen pro přihlášené, cookie banner a nastavení cookies v patičce, stránkování registru, sjednocené novinky, pravdivé označení studijních záznamů bez videa a rychlejší start bez úvodní obrazovky',
          'Knihovna studií opravená: publikované studie se synchronizují do databáze, veřejný seznam už není prázdný',
          'Mobilní vzhled opravený podle fotky z telefonu: hlavička už nepřetéká a profil se neořezává (menší logo, podtitul až od tabletu, jazyky na úzkém mobilu v menu), úvodní část je na mobilu kratší a tlačítko Sofie je menší pilulka, aby nezakrývalo hlavní tlačítko pomoci',
        ],
      },
      {
        title: 'Administrace a provoz (pro tým projektu)',
        items: [
          'Administrace obsahu (CMS) bez duplicit, správa uživatelů a rolí (RBAC)',
          'QA, Sofie a audit: registr prvků s pravdivými stavy, nálezy, historie běhů a E2E testy',
          'Detailní statistiky návštěvnosti a používaných služeb bez osobních údajů',
          'Správa partnerů a sponzorů, modulů a témat',
          'Trezor tajemství jen pro majitele, chráněný dvoufázovým ověřením',
          'Diagnostika pošty, DNS a GitHubu přímo v administraci',
          'Napojení na status a Synthesis Control včetně rozcestníku projektů',
          'Agentní napojení Sofie na oblasti administrace podle oprávnění (scopes) s auditem',
          'Státní data jedou přes přímá oficiální API úřadů (rozhodnutí MSp, katalog ČSÚ DataStat, ARES, e-Sbírka), takže výpadek katalogu NKOD na data.gov.cz je už nezablokuje',
          'Obsah & Projekt opravený: majitel vidí evidenci obsahu a backlog (dřív prázdné nuly), srovnání „co máme vs. co chybí“ ukazuje pravdivý stav místo zastaralých fází',
          'Přehled administrace vylepšený: živý stav portálu a databáze ověřený při otevření, verze, pravdivé počty modulů a textů, upozornění na to, co potřebuje pozornost, rychlé akce a oblasti jen podle oprávnění role; zastaralé texty o fázích pryč',
        ],
      },
    ],
  },
  {
    version: '2.0.1',
    date: '18.–19. 12. 2026',
    title: 'Portál opravený do funkčního stavu',
    summary:
      'Kompletní průchod celým portálem: stránky, menu i administrace byly opravené tak, aby portál skutečně uměl to, co slibuje.',
    groups: [
      {
        title: 'Co se změnilo',
        items: [
          'Krátká a přehledná úvodní stránka, opravená hlavička a menu bez duplicit',
          'CoParent opravený: členství, pozvánky, schvalování, deník a export',
          'Můj případ opravený: ukládání spisu, časová osa, úkoly a důkazy',
          'Administrace sloučená a zpřehledněná, všechny její prvky funkční',
          'Veřejný chat se Sofií a fronta dotazů pro složitější otázky',
          'Stránka partnerů a sponzorů, publikované články o opravách portálu',
          'AI identity sjednocené: hlavní AI je Sofie, okamžité odpovědi pravdivě označené',
          'Provozovatel a právní dokumenty uvedené pravdivě, upozornění na probíhající revizi',
        ],
      },
    ],
  },
];

export function changelogFeatureCount(): number {
  return CHANGELOG_RELEASES.reduce(
    (sum, release) =>
      sum + release.groups.reduce((groupSum, group) => groupSum + group.items.length, 0),
    0,
  );
}
