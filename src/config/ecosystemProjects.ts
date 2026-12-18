// Katalog ekosystému Synthesis (vlna N, Jiří 18. 12. 2026).
// Táta má právo zastřešuje všechny projekty Synthesis. Některé projekty
// mají společné jen Jiřího, značku Synthesis a případně Synthesis
// Control (administraci, licence a API klíče) — nejsou to podstránky
// tohoto portálu. Stav je pravdivý k datu zápisu: co neběží veřejně,
// je „připravujeme“ a nemá odkaz. Žádné vymyšlené adresy.
export type EcosystemProjectStatus = 'bezi' | 'pripravujeme';
export type EcosystemGroup = 'sam' | 'ostatni';

export interface EcosystemProject {
  slug: string;
  name: string;
  description: string;
  group: EcosystemGroup;
  status: EcosystemProjectStatus;
  /** Jen ověřená veřejná adresa; jinak bez odkazu. */
  url?: string;
}

export const ECOSYSTEM_GROUPS: { key: EcosystemGroup; title: string; description: string }[] = [
  {
    key: 'sam',
    title: 'Rodina Sama',
    description: 'Aplikace pro děti a rodiny se psem Samem. Sdílejí účet Synthesis ID, jednotnou rodičovskou sekci a správu přes Synthesis Control.',
  },
  {
    key: 'ostatni',
    title: 'Ostatní projekty Synthesis',
    description: 'Samostatné projekty pod značkou Synthesis. S portálem Táta má právo je spojuje Jiří, Synthesis a případně společná administrace.',
  },
];

export const ECOSYSTEM_PROJECTS: EcosystemProject[] = [
  { slug: 'bezpecne-se-samem', name: 'Bezpečně se Samem', description: 'Naučná aplikace o bezpečí pro děti i dospělé, nácvik volání na tísňové linky.', group: 'sam', status: 'bezi' },
  { slug: 'samovy-minihry', name: 'Samovy minihry', description: 'Hry pro děti propojené s Bezpečně se Samem.', group: 'sam', status: 'pripravujeme' },
  { slug: 'matematika-se-samem', name: 'Matematika se Samem', description: 'Matematika pro 1.–5. třídu formou školy hrou, bez známek a časového tlaku.', group: 'sam', status: 'pripravujeme' },
  { slug: 'cteni-se-samem', name: 'Čtení se Samem', description: 'Čtení a český jazyk pro základní školu, od písmen po porozumění textu.', group: 'sam', status: 'pripravujeme' },
  { slug: 'samuv-svet-kolem-nas', name: 'Samův svět kolem nás', description: 'Poznávání světa kolem nás pro děti.', group: 'sam', status: 'pripravujeme' },
  { slug: 'samovy-pohadky-a-pisnicky', name: 'Samovy pohádky a písničky', description: 'Pohádky a písničky se Samem pro nejmenší.', group: 'sam', status: 'pripravujeme' },
  { slug: 'sam-na-cestach', name: 'Sam na cestách', description: 'Cestování a doprava bezpečně a hravě.', group: 'sam', status: 'pripravujeme' },
  { slug: 'prvni-pomoc-se-samem', name: 'První pomoc se Samem', description: 'První pomoc pro dospělé a seniory.', group: 'sam', status: 'pripravujeme' },
  { slug: 'rodinny-kalendar-a-ritualy', name: 'Rodinný kalendář a rituály', description: 'Společný rodinný kalendář a každodenní rituály.', group: 'sam', status: 'pripravujeme' },
  { slug: 'ai-council', name: 'AI Council', description: 'Diskuzní místnost, ve které spolu jedná několik AI účastníků.', group: 'ostatni', status: 'pripravujeme' },
  { slug: 'mezi-mesty', name: 'Mezi městy', description: 'Simulace dopravy mezi městy.', group: 'ostatni', status: 'pripravujeme' },
  { slug: 'synthesis-control', name: 'Synthesis Control', description: 'Jednotná administrace projektů Synthesis: účty, role, licence a přepínače. Není veřejná.', group: 'ostatni', status: 'bezi' },
];
