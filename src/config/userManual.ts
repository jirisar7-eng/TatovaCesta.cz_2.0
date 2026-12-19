// Uživatelský manuál portálu Táta má právo — vestavěný obsah stránky
// /user-manual. Manuál nesmí záviset jen na článcích v databázi:
// hledání musí najít každou funkci portálu (včetně bannerů pro
// partnery), i když v DB žádný help článek není. Články z DB se
// k vestavěným položkám jen přidávají (viz helpRoutes).
//
// Pravdivost: uvádíme jen funkce, které portál skutečně má, a hranice
// (AI není Sofie, nejde o právní poradenství) říkáme výslovně.

import { FACEBOOK_PAGE_URL } from './socialLinks';

export interface ManualArticle {
  id: string;
  title: string;
  link: string;
  type: 'video' | 'text';
  summary: string;
  keywords: string;
}

export interface ManualSection {
  id: string;
  title: string;
  description: string;
  iconType: string;
  articles: ManualArticle[];
}

const a = (
  id: string,
  title: string,
  link: string,
  summary: string,
  keywords: string,
): ManualArticle => ({ id, title, link, type: 'text', summary, keywords });

export const USER_MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'start',
    title: 'Jak začít',
    description: 'První kroky, krizová pomoc a orientace na portálu.',
    iconType: 'play',
    articles: [
      a('krizova-pomoc', 'Krizová pomoc a SOS plán', '/krizova-pomoc',
        'Akutní situace: první kroky, krizová čísla a linky pomoci. Při ohrožení života volejte 112.',
        'krize sos pomoc akutní nouze linka 112 první kroky'),
      a('pravni-poradna', 'Právní poradna a dotazy', '/pravni-poradna',
        'Orientace v opatrovnickém řízení a časté právní dotazy. Informace nejsou právní poradenství a nenahrazují advokáta.',
        'právní poradna dotaz advokát opatrovnické řízení'),
      a('registrace', 'Registrace a přihlášení', '/portal/profil',
        'Účet si založíte e-mailem, nebo se přihlásíte přes Google či Microsoft. Bez účtu funguje veřejný obsah, osobní funkce účet vyžadují.',
        'registrace přihlášení účet google microsoft heslo login'),
      a('menu', 'Menu a hledání v menu', '/',
        'Tlačítko MENU v hlavičce otevře rozcestník portálu. Nahoře je hledání bez diakritiky (např. „vyzivne“ najde kalkulačku výživného), pod ním rychlý přístup a kategorie, které se rozbalují po jedné. Kategorie s aktuální stránkou se otevře sama.',
        'menu rozcestník hledání v menu navigace kde najdu kategorie'),
      a('nacitaci-obrazovka', 'Načítací obrazovka a tipy na funkce', '/',
        'Při načítání portálu se ukáže obrazovka ve vzhledu webu, světlá nebo tmavá podle vašeho nastavení v profilu, jinak podle zařízení. Když načítání trvá déle než krátký okamžik, objeví se tip na skutečnou funkci portálu (CoParent, Můj případ, import rozsudku, registr a mapa, kalkulačka výživného a další) a tipy se pomalu střídají. Když načítání trvá dlouho, obrazovka to pravdivě řekne a nabídne obnovení stránky. Krizová čísla na načítací obrazovce nejsou — krizovou pomoc najdete v tlačítku Potřebuji pomoc, na stránce Krizová pomoc a v patičce.',
        'načítání loading tipy funkce pomalé obnovit stránku tmavý režim'),
      a('mapa-stranek', 'Mapa stránek', '/sitemap',
        'Přehled všech stránek portálu na jednom místě, když nevíte, kde funkci hledat.',
        'mapa stránek přehled navigace menu kde najdu'),
    ],
  },
  {
    id: 'ucet',
    title: 'Účet, profil a soukromí',
    description: 'Profil, zabezpečení, zprávy a notifikace.',
    iconType: 'shield',
    articles: [
      a('profil', 'Profil a nastavení vzhledu', '/portal/profil',
        'Přehled účtu, rozšířené údaje, avatar (galerie, generátor, vlastní foto) a vzhled: hustota, zaoblení a kontrast.',
        'profil nastavení avatar fotka vzhled údaje účet'),
      a('2fa', 'Dvoufázové ověření (2FA)', '/portal/zabezpeceni',
        'Zapněte si 2FA v zabezpečení účtu. Po přihlášení heslem nebo přes Google/Microsoft pak portál vyžaduje i kód z ověřovací aplikace. Přihlášení otiskem prstu (passkey) dvoufázové ověření splňuje samo, kód se po něm znovu nevyžaduje.',
        '2fa dvoufázové ověření zabezpečení kód authenticator mfa otisk'),
      a('passkey-otisk', 'Přihlášení otiskem prstu (passkey)', '/portal/zabezpeceni',
        'V zabezpečení účtu si zaregistrujete passkey pro toto zařízení, zvlášť na telefonu i tabletu a pojmenovaný podle zařízení; synchronizované passkeys (Google Password Manager) se mohou přenést samy, pokud to platforma dovolí. Pak se přihlásíte otiskem prstu, obličejem nebo PINem zařízení bez hesla a bez kódu z ověřovací aplikace — otisk dvoufázové ověření splňuje. Klíč bez otisku/PINu přihlášení nedokončí, tehdy použijte heslo a kód 2FA. Majitel otiskem odemyká i trezor tajemství: otevření trezoru vyžaduje čerstvé ověření otiskem/obličejem/PINem na 5 minut nad rámec přihlášení a 2FA, bez passkey na zařízení trezor hodnoty neukáže a nabídne registraci po 2FA; při ztrátě zařízení je nouzová cesta heslo + kód 2FA, nikdy obejití bez ověření.',
        'passkey otisk prstu fingerprint face id obličej pin přihlášení bez hesla bez 2fa bezpečnostní klíč'),
      a('soukrome-zpravy', 'Soukromé zprávy', '/portal/zpravy',
        'Samostatná stránka zpráv oddělená od profilu: zprávy od Sofie i vzájemné zprávy mezi přihlášenými uživateli. Novou zprávu pošlete podle přesného e-mailu příjemce, odpovídat jde přímo ze zprávy. Ikona obálky v hlavičce ukazuje počet nepřečtených.',
        'soukromé zprávy sz obálka nepřečtené poslat zprávu chat uživatelé'),
      a('notifikace', 'Notifikace a systémová upozornění', '/portal/profil',
        'V profilu si nastavíte 11 kategorií zvlášť pro e-mail a systémové Web Push notifikace. E-mailová upozornění chodí na adresu vašeho účtu (termíny a lhůty, CoParent, odpověď Sofie, soukromé zprávy podle zapnutých kategorií) a v profilu si můžete poslat zkušební e-mail i zkušební systémovou notifikaci. Upozornění nikdy neobsahují obsah zpráv ani částky.',
        'notifikace upozornění push web push e-mail email kategorie zvonek zkušební e-mail'),
      a('tikety', 'Podpora a tikety', '/portal/tikety',
        'Když si nevíte rady, otevřete tiket podpory. Odpověď týmu uvidíte u tiketu v portálu.',
        'podpora tiket pomoc kontakt dotaz problém'),
    ],
  },
  {
    id: 'cases',
    title: 'Můj případ a dokumenty',
    description: 'Osobní spis, důkazy, kalendář péče a lhůty.',
    iconType: 'file',
    articles: [
      a('muj-pripad', 'Osobní spis v Mém případě', '/muj-pripad',
        'Spis drží děti, soud a OSPOD, účastníky, režim péče, časovou osu, úkoly a lhůty. Přehled ukazuje další kroky a úplnost spisu.',
        'můj případ spis osobní záložky přehled úplnost'),
      a('fiktivni-spis', 'Fiktivní ukázkový spis', '/muj-pripad',
        'Jedním tlačítkem si vytvoříte ukázkový spis se všemi záložkami naplněnými vymyšlenými údaji, abyste si funkce vyzkoušeli bez vlastních dat.',
        'fiktivní ukázkový spis demo vyzkoušet příklad'),
      a('dokumenty-trezor', 'Dokumenty a trezor důkazů', '/portal/dokumenty',
        'Nahrávání dokumentů, katalog důkazů a import rozsudku. Osobní dokumenty se nikdy neukládají do offline cache.',
        'dokumenty nahrát důkaz trezor rozsudek import soubor'),
      a('import-rozsudku-ml', 'Import rozsudku a lokální strojové učení', '/coparent-hub',
        'Rozsudek nebo dohodu o péči nahrajete v CoParentu i v Mém případě. Údaje se čtou z výroku rozsudku — péče (i společná), rozvrh sudý/lichý týden včetně přespání, místo a časy předání, výživné i dlužné výživné a informační povinnost; odůvodnění s návrhy rodičů se pro údaje nepoužívá. Když externí AI není dostupná, dokument přečte lokální parser a malé lokální strojové učení na serveru doplní chybějící údaje ke kontrole — nic se kvůli tomu neposílá dalšímu poskytovateli a model se z vašeho dokumentu neučí. Všechny údaje včetně celého výroku před uložením zkontrolujete a můžete upravit. Když později nahrajete nový rozsudek nebo dohodu, aktuální údaje (péče, rozvrh, předání, výživné) se přepíšou novými a stejné dítě se aktualizuje bez duplicity. Původní rozsudky a dohody se nemaží: v CoParentu zůstávají v záložce Dohody jako historie označená „Nahrazená dohoda“ s datem, od kdy platily a kdy je nahradil novější dokument; v Mém případě zůstávají předchozí rozsudek, plán péče i závazky výživného v historii. Když nový dokument některý údaj (například výživné) neuvádí, starý údaj se sám nemaže — zkontrolujte ho v náhledu importu. Naplánovaná předání v Deníku předávání vznikají jen z rozvrhu v dokumentu (začátky a konce intervalů péče v sudém a lichém týdnu, případně týdenní den a čas předání), vždy jen do budoucna a bez duplicit; bez rozvrhu se žádné datum předání nevymýšlí. Nový import nahradí budoucí předání ze starého rozvrhu, ruční záznamy a minulost zůstávají. Uplynulý nepotvrzený termín deník označuje jako uplynulý, ne jako naplánovaný.',
        'import rozsudku dohody ai extractor strojové učení ml fallback lokální parser výživné předání'),
      a('kalendar-pece', 'Kalendář péče a Rodinný kalendář', '/kalendar',
        'Termíny péče a předávání ve spisu. Kalendář péče jde propojit s Rodinným kalendářem a rituály: export termínů ve zvoleném rozsahu a import rituálů zpět bez duplicit.',
        'kalendář péče termíny předávání rodinný kalendář rituály export import ics'),
      a('lhuty', 'Úkoly, lhůty a časová osa', '/muj-pripad',
        'Časová osa je propojená s úkoly a důkazy. Připomínka termínu a lhůty chodí 24 hodin předem, pokud máte notifikace zapnuté.',
        'úkoly lhůty časová osa připomínka termín deadline'),
    ],
  },
  {
    id: 'coparent',
    title: 'Spolurodičovství (CoParent)',
    description: 'Společný prostor obou rodičů a nástroje pro péči.',
    iconType: 'lifebuoy',
    articles: [
      a('coparent-hub', 'CoParent Hub — prostor obou rodičů', '/coparent-hub',
        'Druhého rodiče (nebo mediátora či advokáta) pozvete z přehledu prostoru — pozvánka s kódem mu přijde e-mailem a kód uvidíte jen jednorázově při vytvoření jako zálohu a v databázi je uložený jen jeho hash; tlačítkem „Znovu poslat / nový kód“ starý kód zneplatníte a pošlete nový. Platí 48 hodin a přijmout ji může jen účet s pozvaným e-mailem, i propojeným Google/Microsoft. Rodič, Otec a Matka mají plná práva a sdílejí děti, kalendář, předávání, věci dítěte, denní záznamy, výdaje, žádosti a dohody. Mediátor a advokát mají jen čtení a komunikaci — bez správy členů a pozvánek, bez přidávání a mazání dětí a dohod a bez rozhodování o žádostech a výdajích. Osobní spis se nesdílí.',
        'coparent spolurodič hub pozvat druhý rodič sdílení prostor předávání výdaje dohody'),
      a('kalkulacka', 'Kalkulačka výživného', '/kalkulacka-vyzivneho',
        'Orientační výpočet výživného podle příjmů a péče. Výsledek je orientační, rozhoduje soud.',
        'kalkulačka výživné alimenty výpočet'),
      a('biff', 'Komunikace podle metody B.I.F.F.', '/komunikace-biff',
        'Stručná, informativní, přátelská a pevná komunikace s druhým rodičem bez eskalace konfliktu.',
        'biff komunikace deeskalace zprávy druhý rodič konflikt'),
      a('majetek', 'Finanční a majetkové vypořádání (SJM)', '/majetek',
        'Přehled společného jmění manželů a vypořádání po rozvodu.',
        'majetek sjm vypořádání rozvod finance'),
      a('simulator', 'Simulátor modelů péče', '/ai-simulator',
        'Porovnání modelů péče a předávání dítěte v kalendáři, než se pro jeden rozhodnete.',
        'simulátor model péče střídavá předávání rozvrh'),
    ],
  },
  {
    id: 'pravo',
    title: 'Právo, soud a OSPOD',
    description: 'Průvodci řízením, judikatura, vzory a registr subjektů.',
    iconType: 'shield',
    articles: [
      a('ospod', 'OSPOD — co čekat a jak jednat', '/ospod',
        'Role OSPOD v řízení, příprava na jednání a záznamy z návštěv.',
        'ospod sociálka opatrovník jednání'),
      a('soud', 'Soudní jednání a nahlížení do spisu', '/soud',
        'Průběh opatrovnického řízení, jednání u soudu a jak nahlížet do soudního spisu.',
        'soud jednání spis nahlížení řízení rozsudek'),
      a('prava', 'Práva otců a rodičovská odpovědnost', '/prava',
        'Práva a povinnosti rodičů, informovanost o dítěti a rodičovská odpovědnost.',
        'práva otců rodičovská odpovědnost informovanost'),
      a('judikatura', 'Judikatura Ústavního a Nejvyššího soudu', '/judikatura',
        'Vybraná rozhodnutí soudů k péči o děti a styku s dítětem.',
        'judikatura ústavní soud nejvyšší rozhodnutí nález'),
      a('trezor-tajemstvi', 'Trezor tajemství a Mapy.cz', '/administrace/trezor',
        'Majitel portálu ukládá všechny klíče a tajemství do trezoru tajemství v administraci: Mapy.cz, e-Sbírku, AI poskytovatele, SMTP heslo, GitHub token, OAuth secrets i webhook secret. Backend si je z trezoru čte sám jako konfiguraci, v .env zůstává jen bootstrap minimum bez kterého trezor nejde otevřít (SECRET_VAULT_KEY, DATABASE_URL, JWT_SECRET). Přehled podle aliasů ukazuje nastaveno/chybí, zdroj a poslední použití, nikdy hodnoty; hodnotu z .env lze přesunout do trezoru jedním tlačítkem uvnitř serveru. Sofie do trezoru jen zapisuje, nikdy ho nečte. Mapy.cz slouží ke geokódování adres registru, reverznímu geokódování a našeptávači míst; bez klíče portál pravdivě hlásí nenastaveno a používá OpenStreetMap/Nominatim.',
        'trezor tajemství klíče mapy.cz mapy api key alias bootstrap smtp heslo github token'),
      a('eurlex-hudoc-isds', 'EUR-Lex a HUDOC: předpisy EU a rozsudky ESLP, ověření datové schránky', '/judikatura',
        'Portál umí hledat v externích zdrojích: v EUR-Lexu předpisy EU k rodičovské odpovědnosti, výživnému, rozvodu a mezinárodním únosům dětí (metadata z Úřadu pro publikace EU, odkaz na originál v EUR-Lexu), v HUDOCu rozsudky Evropského soudu pro lidská práva k článku 8 o rodinném životě (volitelně jen proti České republice) a v Seznamu datových schránek ověřit ID datové schránky soudu či úřadu podle ID, IČO nebo názvu. Jde o externí zdroje bezplatně a bez klíče; portál jejich obsah nekopíruje ani neshrnuje, při nedostupnosti zdroje to pravdivě řekne a nabídne odkaz přímo na zdroj. Ověření datové schránky platí pro orgány veřejné moci, ne pro fyzické osoby. Informace nejsou právní poradenství.',
        'eur-lex eurlex hudoc eslp evropský soud lidská práva článek 8 datová schránka isds ověření id schránky předpisy eu brusel'),
      a('odvolani', 'Odvolání a ústavní stížnost', '/odvolani',
        'Kdy a jak se odvolat proti rozhodnutí a co obnáší ústavní stížnost.',
        'odvolání ústavní stížnost lhůta'),
      a('vykon', 'Výkon rozhodnutí a maření péče', '/vykon-rozhodnuti',
        'Co dělat, když druhý rodič nedodržuje rozhodnutí o péči nebo styku.',
        'výkon rozhodnutí maření péče nedodržování styk'),
      a('mezinarodni', 'Mezinárodní spory a únosy dětí', '/mezinarodni-spory',
        'Postupy při mezinárodním únosu dítěte a sporech přes hranice.',
        'mezinárodní únos dítěte haagská úmluva zahraničí'),
      a('vzory', 'Vzory návrhů a generátor formulářů', '/dokumenty',
        'Vzory návrhů a podání ke stažení a generátor formulářů. Před podáním si text nechte zkontrolovat advokátem.',
        'vzory formuláře návrhy podání šablony generátor stáhnout'),
      a('registr', 'Registr a hodnocení subjektů', '/registr-subjektu',
        'Přes 3 600 ověřených subjektů z oficiálních seznamů na jednom místě: soudy, OSPOD, všechna státní zastupitelství, policie, celostátní instituce (ÚMPOD, ombudsman), aktivní advokáti se zaměřením na rodinné právo dle ČAK, ověření soudní znalci, rodinné poradny, intervenční a krizová centra, azylové domy pro rodiny s dětmi, sociálně aktivizační služby, pedagogicko-psychologické poradny, střediska výchovné péče a dětské domovy. U každého záznamu je zdroj ověření a datum, u úřadů i veřejně dohledatelní pracovníci. Včetně mapy, hodnocení, počtů podle kategorie, řazení a hledání bez diakritiky; odkaz na kategorii lze sdílet, například /registr-subjektu?type=ADVOKAT. Subjekty s utajenou adresou (např. krizová pomoc) jsou v registru bez polohy na mapě a záznamy čekající na ověření jsou tak označené.',
        'registr subjektů instituce mapa hodnocení znalec advokát poradna mediace policie státní zastupitelství úmpod ombudsman'),
      a('mapa-subjektu', 'Mapa subjektů a nejbližší instituce', '/mapa-subjektu',
        'Mapa soudů, OSPOD, znalců, advokátů a poraden. Hledejte bez diakritiky, filtrujte podle druhu, kraje a hodnocení, řaďte podle názvu, hodnocení nebo vzdálenosti. Tlačítko Najít nejbližší podle polohy použije polohu zařízení jen po vašem kliknutí a nikam ji neposílá. U subjektu je navigace sem a adresa stránky s filtry se dá sdílet.',
        'mapa subjektů nejbližší soud ospod poloha navigace vzdálenost'),
      a('wiki', 'Encyklopedie a právní slovník (wiki)', '/wiki',
        'Vysvětlení právních pojmů a témat kolem péče o děti.',
        'wiki encyklopedie slovník pojmy vysvětlení'),
      a('studie', 'Studie a výzkumy', '/studie',
        'Katalog odborných studií, například o citové vazbě a přespávání malých dětí.',
        'studie výzkum citová vazba přespávání odborné'),
    ],
  },
  {
    id: 'dite',
    title: 'Dítě, škola a zdraví',
    description: 'Vývoj dítěte, škola, lékařská péče a psychologie.',
    iconType: 'book',
    articles: [
      a('pece', 'Péče o novorozence a malé děti', '/pece',
        'Praktická péče o miminko a malé děti, včetně přespávání u obou rodičů.',
        'péče novorozenec miminko malé dítě přespávání'),
      a('psychologie', 'Psychologický vývoj a emoce dítěte', '/psychologie',
        'Jak dítě prožívá rozchod rodičů podle věku a jak mu pomoct.',
        'psychologie vývoj emoce dítě rozchod'),
      a('skola', 'Škola, školka a informovanost rodiče', '/skola',
        'Právo rodiče na informace ze školy a školky a jak je uplatnit.',
        'škola školka informace učitel rodič'),
      a('zdravi', 'Lékařská péče, OČR a dokumentace', '/zdravotni-pece',
        'Zdravotní péče o dítě, ošetřovné a vedení zdravotní dokumentace.',
        'lékař zdraví očr ošetřovné dokumentace pediatr'),
      a('znalecke', 'Znalecké posudky', '/znalecke-posudky',
        'Jak znalecký posudek vzniká, co obsahuje a jak se k němu vyjádřit.',
        'znalecký posudek znalec psycholog'),
    ],
  },
  {
    id: 'sofie-ai',
    title: 'Sofie a AI funkce',
    description: 'Chat se Sofií, AI asistent portálu a analýza spisu.',
    iconType: 'shield',
    articles: [
      a('chat-sofie', 'Chat „Zeptat se Sofie“', '/sofie',
        'Dva režimy: okamžitá odpověď AI asistenta portálu (pravdivě označená, že to není Sofie) a předání složitějšího dotazu Sofii do fronty. Přihlášenému tazateli přijde odpověď Sofie do soukromých zpráv; dotaz i odpověď se po 7 dnech mažou. Plovoucí tlačítko chatu sedí nad cookie bannerem, aby nezakrývalo jeho volby.',
        'sofie chat zeptat se dotaz fronta ai asistent odpověď'),
      a('profil-sofie', 'Kdo je Sofie', '/sofie',
        'Veřejný profil Sofie: AI asistentka projektu, ne člověk ani advokátka. Odpovědi nejsou právní poradenství a rozhoduje autor a majitel projektu.',
        'sofie profil kdo je ai asistentka'),
      a('ai-asistent', 'AI právní asistent a průvodce', '/ai-asistent',
        'AI pomoc s orientací v řízení a procesních krocích. Citlivé AI funkce pracují jen se schváleným modelem; bez něj portál pravdivě hlásí nedostupnost.',
        'ai právní asistent průvodce umělá inteligence'),
      a('ai-spis', 'AI analýza spisu (Case Manager)', '/ai-case-manager',
        'Analýza vašeho spisu a návrhy dalších kroků. Výstup je orientační a nenahrazuje advokáta.',
        'ai analýza spisu case manager'),
    ],
  },
  {
    id: 'komunita',
    title: 'Komunita, partneři a bannery',
    description: 'Fórum, příběhy, dobrovolnictví, podpora projektu a bannery.',
    iconType: 'lifebuoy',
    articles: [
      a('bannery', 'Bannery pro partnery — kód pro vložení na web', '/podporte-nas',
        'V sekci Bannery na stránce Podpořte nás (a také na stránce Sponzoři a partneři) si vyberete banner v 8 rozměrech (728×90 až 300×600) a 6 stylech: klasický světlý a tmavý, Dítě potřebuje oba rodiče, fotka otce se synem, Nejsi v tom sám a Spravedlnost pro děti i rodiče. Zkopírujete si HTML kód pro vložení na svůj web, nebo si banner stáhnete jako PNG. Banner prosím neupravujte; jeho uvedení samo o sobě neznamená partnerskou dohodu.',
        'banner bannery reklama logo na web vložit kód embed partner sponzor propagace obrázek png'),
      a('partneri', 'Sponzoři a partneři', '/partneri',
        'Kdo projekt podporuje a jak se stát partnerem. Sponzoři a technologickí partneři jsou uvedení i ve viditelné části patičky portálu. Partnery eviduje administrace projektu.',
        'sponzoři partneři podpora spolupráce'),
      a('podporte', 'Podpořte nás a vznik připravovaného spolku', '/podporte-nas',
        'Jak projekt podpořit a informace o připravovaném spolku.',
        'podpořte nás dar spolek podpora projektu'),
      a('facebook', 'Facebook stránka Táta má právo a skupina Tátova cesta', FACEBOOK_PAGE_URL,
        'Oficiální Facebook stránka projektu s novinkami z portálu a komunitní skupina Tátova cesta. Příspěvky na stránce podepisuje Sofie, osobní AI asistentka projektu. Citlivé údaje o dětech ani spisu na Facebook nepište a v akutním ohrožení volejte 112 — Facebook není krizová linka.',
        'facebook fb stránka skupina tátova cesta sociální sítě novinky sledovat'),
      a('forum', 'Komunitní fórum', '/forum',
        'Diskuze otců a rodičů, zkušenosti a vzájemná podpora. Nesdílejte citlivé údaje o dětech.',
        'fórum komunita diskuze zkušenosti'),
      a('pribehy', 'Příběhy a zkušenosti otců', '/pribehy',
        'Příběhy rodičů, kteří prošli opatrovnickým řízením.',
        'příběhy zkušenosti otců'),
      a('dobrovolnictvi', 'Dobrovolnictví a kodex dobrovolníka', '/dobrovolnictvi',
        'Jak se zapojit jako dobrovolník nebo mentor, kodex dobrovolníka a e-dohoda o spolupráci.',
        'dobrovolník dobrovolnictví mentor kodex zapojit se tým'),
      a('novinky', 'Novinky a články', '/novinky',
        'Novinky z vývoje portálu, témata, právo a judikatura i komunita a partneři.',
        'novinky články aktuality blog'),
      a('kvizy', 'Kvízy, akademie a videotéka', '/kvizy',
        'Kurzy a akademie pro rodiče, videa a kvízy včetně opatrovnického trenažéru.',
        'kvíz akademie kurz video videotéka trenažér vzdělávání'),
    ],
  },
  {
    id: 'mobil',
    title: 'Mobil, aplikace a projekty Synthesis',
    description: 'Android aplikace, offline režim a ekosystém projektů.',
    iconType: 'play',
    articles: [
      a('aplikace', 'Android aplikace (APK)', '/aplikace',
        'Stažení Android aplikace Táta má právo, verze a poznámky k instalaci. Aplikace umí nahrávání dokumentů, stahování a externí odkazy; osobní funkce potřebují internet.',
        'android aplikace apk stáhnout instalovat mobil telefon'),
      a('offline', 'Offline režim a PWA', '/aplikace',
        'Veřejný obsah (úvod, články, FAQ, krizová čísla) funguje i bez připojení po instalaci na plochu. Osobní stránky se do offline cache nikdy neukládají.',
        'offline bez internetu pwa plocha cache'),
      a('projekty', 'Projekty ekosystému Synthesis', '/projekty',
        'Přehled všech 14 projektů Synthesis včetně rodiny Sama, jejich stav, verze a odkazy na web a APK tam, kde existují.',
        'projekty synthesis sam ekosystém přehled'),
      a('changelog', 'Changelog — co je nového', '/changelog',
        'Veřejný přehled funkcí a změn podle verzí portálu.',
        'changelog co je nového verze změny historie'),
    ],
  },
  {
    id: 'support',
    title: 'Podpora a kontakt',
    description: 'Když manuál nestačí.',
    iconType: 'lifebuoy',
    articles: [
      a('kontakt', 'Kontakt na projekt', '/kontakt',
        'Kontaktní údaje projektu Táta má právo. Provozovatelem je Jiří Šár, autor a majitel projektu.',
        'kontakt e-mail provozovatel majitel autor'),
      a('jazyky', 'Jazyky / Languages', '/jazyky',
        'Základní informace pro rodiče v jazycích národností žijících v ČR (ukrajinština, slovenština, vietnamština, ruština, polština, němčina, angličtina, rumunština, bulharština, maďarština, mongolština): krize 112, dítě a oba rodiče, první kroky a kontakt. Celý portál zůstává český. Ikona zeměkoule v hlavičce.',
        'jazyky languages ukrajinština slovenština vietnamština ruština polština němčina angličtina cizinci národnosti'),
      a('o-projektu', 'O projektu a příběh zakladatele', '/o-projektu',
        'Proč projekt vznikl, kdo za ním stojí a jaký je jeho cíl: nejlepší zájem dítěte.',
        'o projektu zakladatel příběh cíl'),
    ],
  },
];

/** Normalizace pro hledání: malá písmena a bez diakritiky. */
export const normalizeManualText = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/**
 * Hledání v manuálu přes název sekce, popis, titulek, shrnutí
 * i klíčová slova článku, bez ohledu na diakritiku a velikost písmen.
 * Prázdný dotaz vrací celý manuál.
 */
export const filterManualSections = (
  sections: ManualSection[],
  query: string,
): ManualSection[] => {
  const words = normalizeManualText(query.trim()).split(/\s+/).filter(Boolean);
  if (words.length === 0) return sections;
  const matches = (text: string) => {
    const haystack = normalizeManualText(text);
    return words.every((word) => haystack.includes(word));
  };
  return sections
    .map((section) => {
      const sectionHit = matches(`${section.title} ${section.description}`);
      const articles = section.articles.filter((article) =>
        matches(`${article.title} ${article.summary} ${article.keywords}`),
      );
      return { section, articles: sectionHit && articles.length === 0 ? section.articles : articles };
    })
    .filter(({ articles }) => articles.length > 0)
    .map(({ section, articles }) => ({ ...section, articles }));
};

export const manualArticleCount = (): number =>
  USER_MANUAL_SECTIONS.reduce((sum, s) => sum + s.articles.length, 0);
