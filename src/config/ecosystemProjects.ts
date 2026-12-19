// Katalog ekosystému Synthesis (vlna N, Jiří 18. 12. 2026; rozšířeno
// 19. 12. 2026 o informace ke každému projektu).
// Táta má právo zastřešuje všechny projekty Synthesis. Některé projekty
// mají společné jen Jiřího, značku Synthesis a případně Synthesis
// Control (administraci, licence a API klíče) — nejsou to podstránky
// tohoto portálu. Stav a verze jsou pravdivé k 19. 12. 2026: co neběží
// veřejně, je „připravujeme“ a nemá odkaz. Žádné vymyšlené adresy.
export type EcosystemProjectStatus = 'bezi' | 'pripravujeme';
export type EcosystemGroup = 'hlavni' | 'sam' | 'ostatni';

export interface EcosystemProject {
  slug: string;
  name: string;
  description: string;
  group: EcosystemGroup;
  status: EcosystemProjectStatus;
  /** Pro koho projekt je. */
  audience: string;
  /** Co projekt umí / bude umět (pravdivě podle stavu). */
  features: string[];
  /** Kde běží: web, PWA, Android aplikace… */
  platform: string;
  /** Verze a přesný stav k datu zápisu. */
  statusNote: string;
  /** Jen ověřená veřejná adresa webu; jinak bez odkazu. */
  url?: string;
  /** Jen ověřená adresa stažení Android aplikace (APK). */
  apkUrl?: string;
  /** Synthesis Control — společná administrace ekosystému. */
  controlUrl: string;
  /** Status služeb Synthesis — verze a stavy z živých endpointů. */
  statusUrl: string;
  /** Vnitřní cesta tohoto portálu (odkaz bez nového okna). */
  internalPath?: string;
}

export const ECOSYSTEM_GROUPS: { key: EcosystemGroup; title: string; description: string }[] = [
  {
    key: 'hlavni',
    title: 'Hlavní projekt a společný základ',
    description: 'Táta má právo je hlavní pilíř ekosystému. Synthesis Control a Synthesis ID jsou společný základ, který projekty propojuje — účty, role, licence a přepínače.',
  },
  {
    key: 'sam',
    title: 'Rodina Sama',
    description: 'Aplikace pro děti a rodiny se psem Samem. Sdílejí účet rodiče (Synthesis ID), jednotnou rodičovskou sekci a správu přes Synthesis Control. Učení bez známek, časového tlaku a trestu.',
  },
  {
    key: 'ostatni',
    title: 'Ostatní projekty Synthesis',
    description: 'Samostatné projekty pod značkou Synthesis. S portálem Táta má právo je spojuje Jiří, Synthesis a případně společná administrace.',
  },
];

export const ECOSYSTEM_CONTROL_URL = 'https://control.tatovacesta.cz/';
export const ECOSYSTEM_STATUS_URL = 'https://status.tatovacesta.cz/';

const ECOSYSTEM_PROJECTS_BASE: Omit<EcosystemProject, 'controlUrl' | 'statusUrl'>[] = [
  {
    slug: 'tata-ma-pravo', name: 'Táta má právo',
    description: 'Hlavní projekt Synthesis: portál pro rodiče v opatrovnických sporech — právní informace, vlastní spis, CoParent a pomoc Sofie.',
    group: 'hlavni', status: 'bezi',
    audience: 'Rodiče po rozchodu, hlavně otcové, kteří nechtějí přijít o dítě.',
    features: ['Můj případ — spis, děti, dokumenty, termíny a lhůty', 'CoParent — komunikace a dohody s druhým rodičem', 'Právní poradna, judikatura, dokumenty a formuláře', 'Kalkulačka výživného a krizová pomoc', 'Chat: okamžitá AI portálu a Sofie osobně přes frontu'],
    platform: 'Web, PWA a Android aplikace (APK)',
    statusNote: 'Verze 2.0.2, pracovní verze v aktivních opravách; právní obsah čeká odbornou revizi.',
    url: 'https://tatovacesta.cz/',
    internalPath: '/',
  },
  {
    slug: 'synthesis-control', name: 'Synthesis Control',
    description: 'Jednotná administrace všech projektů Synthesis: účty, role, licence, API klíče a přepínače funkcí.',
    group: 'hlavni', status: 'bezi',
    audience: 'Správci a dobrovolníci projektů podle role; není veřejná.',
    features: ['Účty a role společné napříč projekty, oprávnění per projekt', 'Licence, API klíče a agentní tokeny odděleně', 'Přepínače funkcí vynucované serverem', 'Rozcestník projektů a přehled verzí'],
    platform: 'Webová administrace',
    statusNote: 'Verze 1.20.22 nasazená; přístup jen přihlášeným podle role.',
    url: ECOSYSTEM_CONTROL_URL,
  },
  {
    slug: 'synthesis-id', name: 'Synthesis ID',
    description: 'Společný účet rodiny napříč projekty: jeden účet rodiče, profily dětí a pokrok v každé aplikaci zvlášť.',
    group: 'hlavni', status: 'pripravujeme',
    audience: 'Rodiče a děti používající více aplikací se Samem.',
    features: ['Jeden účet pro všechny projekty Synthesis', 'Sdílené profily dětí, pokrok per aplikace', 'Odemykání napříč aplikacemi jen se souhlasem', 'PIN, hesla a tokeny se nikdy nesynchronizují'],
    platform: 'Backendová služba pro aplikace Synthesis',
    statusNote: 'Připravujeme: backend nasazený s vypnutými klíči, pilot zatím neověřený.',
  },
  {
    slug: 'bezpecne-se-samem', name: 'Bezpečně se Samem',
    description: 'Naučná aplikace o bezpečí pro děti i dospělé, nácvik volání na tísňové linky se psem Samem.',
    group: 'sam', status: 'bezi',
    audience: 'Děti od předškolního věku s dospělým, školáci i senioři — bez horní věkové hranice.',
    features: ['Trénink volání 150/155/158/112 s dispečery', 'Bezpečnost doma, venku i na internetu', 'Klidný režim: jedna otázka, žádné časové limity', 'Sekce pro rodiče chráněná PINem'],
    platform: 'Web, PWA a Android aplikace (APK), jeden společný backend',
    statusNote: 'Web 1.20.9 a APK nasazené; veřejná beta čeká audit a odbornou revizi.',
    url: 'https://zachranar.tatovacesta.cz/',
    apkUrl: 'https://zachranar.tatovacesta.cz/instalace-apk.html',
  },
  {
    slug: 'matematika-se-samem', name: 'Matematika se Samem',
    description: 'Matematika formou školy hrou, bez známek a časového tlaku. Sam je učitel. Nyní 1.–5. třída, rozšíření na všechny ročníky základní školy připravujeme.',
    group: 'sam', status: 'bezi',
    audience: 'Děti základní školy v Česku i na Slovensku a jejich rodiče; nyní 1.–5. třída.',
    features: ['158 misí v 17 světech podle ročníku', 'Pracovní list na celý školní rok', 'Česky i slovensky', 'Výběr světa bez PINu, chráněné věci za PINem', 'Připravujeme rozšíření na všechny ročníky základní školy (6.–9. třída)'],
    platform: 'Web a Android aplikace (APK)',
    statusNote: 'Veřejná alfa 0.1.0 (vnitřní 0.9.2) pro 1.–5. třídu; všechny ročníky připravujeme, obsah čeká odbornou revizi.',
    url: 'https://matematika.tatovacesta.cz',
    apkUrl: 'https://soubory.tatovacesta.cz/matematika-se-samem/matematika-se-samem-0.9.2.apk',
  },
  {
    slug: 'samovy-minihry', name: 'Samovy minihry',
    description: 'Hry pro děti propojené s Bezpečně se Samem.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Děti, které používají aplikace se Samem.',
    features: ['39 kategorií a 582 variací her česky i slovensky', 'Propojení s pokrokem v Bezpečně se Samem', 'Týdenní tabulka s přezdívkou, výchozí vypnutá'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: vnitřní verze 0.19.8, první vydání bude alfa 0.1.0.',
  },
  {
    slug: 'cteni-se-samem', name: 'Čtení se Samem',
    description: 'Čtení a český jazyk pro základní školu, od písmen po porozumění textu.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Děti 1.–9. třídy v Česku i na Slovensku.',
    features: ['Kompletní učivo 1.–9. třídy, 101 témat', 'Přes 1900 úloh česky i slovensky', 'Zdroje učiva jen s doložkou ministerstva školství', 'Jednotná rodičovská sekce jako u ostatních aplikací'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: alfa 0.1.0 hotová interně, veřejně zatím nevydaná.',
  },
  {
    slug: 'samuv-svet-kolem-nas', name: 'Samův svět kolem nás',
    description: 'Poznávání světa kolem nás pro děti se Samem.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Děti předškolního a mladšího školního věku.',
    features: ['Příroda, lidé a věci kolem nás hravou formou', 'Stejné základy jako ostatní aplikace se Samem'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: vrstva 0.3.0 hotová lokálně, nic nasazené.',
  },
  {
    slug: 'samovy-pohadky-a-pisnicky', name: 'Samovy pohádky a písničky',
    description: 'Pohádky a písničky se Samem pro nejmenší.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Nejmenší děti a jejich rodiče.',
    features: ['Pohádky a písničky k poslechu i čtení', 'Klidný režim bez rušivých prvků'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: vrstva 0.3.0 hotová lokálně, nic nasazené.',
  },
  {
    slug: 'sam-na-cestach', name: 'Sam na cestách',
    description: 'Cestování a doprava bezpečně a hravě se Samem.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Děti, které začínají cestovat samy i s rodiči.',
    features: ['Bezpečné chování v dopravě', 'Poznávání dopravních prostředků a pravidel'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: vrstva 0.3.0 hotová lokálně, nic nasazené.',
  },
  {
    slug: 'prvni-pomoc-se-samem', name: 'První pomoc se Samem',
    description: 'První pomoc pro dospělé a seniory, klidně a srozumitelně.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Dospělí a senioři.',
    features: ['Postupy první pomoci krok za krokem', 'Důstojný tón a velký čitelný text'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: vrstva 0.3.0 hotová lokálně, nic nasazené; odborná revize nutná.',
  },
  {
    slug: 'rodinny-kalendar-a-ritualy', name: 'Rodinný kalendář a rituály',
    description: 'Společný rodinný kalendář a každodenní rituály.',
    group: 'sam', status: 'pripravujeme',
    audience: 'Rodiny s dětmi, včetně střídavé péče.',
    features: ['Společný kalendář rodiny', 'Rituály a připomínky pro děti i rodiče', 'Propojení s osobní složkou Táta má právo: termíny předávání a rituály obousměrně, rozsah volí majitel spisu'],
    platform: 'Android aplikace a web',
    statusNote: 'Připravujeme: vrstva 0.3.0 hotová lokálně, nic nasazené; propojení ze strany Táta má právo je připravené (export/import termínů).',
  },
  {
    slug: 'ai-council', name: 'AI Council',
    description: 'Diskuzní místnost, ve které spolu jedná několik AI účastníků.',
    group: 'ostatni', status: 'pripravujeme',
    audience: 'Jiří a tým Synthesis pro návrhy a audity.',
    features: ['Pět AI účastníků v jedné místnosti', 'Fáze specifikace, zatím bez veřejného provozu'],
    platform: 'Web (připravujeme)',
    statusNote: 'Připravujeme: soukromý projekt ve fázi specifikace.',
  },
  {
    slug: 'mezi-mesty', name: 'Mezi městy',
    description: 'Simulace celé dopravy mezi městy ve 3D izometrickém stylu.',
    group: 'ostatni', status: 'pripravujeme',
    audience: 'Hráči dopravních simulací.',
    features: ['Velké mapy a budování dopravní sítě', '3D izometrický styl, Android aplikace od začátku'],
    platform: 'Android aplikace (připravujeme)',
    statusNote: 'Připravujeme: vývoj, hratelná verze zatím nevydaná.',
  },
];

// Každá karta nese odkazy na společný Control a status; web a APK
// mají jen projekty s ověřenou veřejnou adresou.
export const ECOSYSTEM_PROJECTS: EcosystemProject[] = ECOSYSTEM_PROJECTS_BASE.map((p) => ({
  ...p,
  controlUrl: ECOSYSTEM_CONTROL_URL,
  statusUrl: ECOSYSTEM_STATUS_URL,
}));
