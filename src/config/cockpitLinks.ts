export const COCKPIT_BASE_URL = 'https://cockpit.tatovacesta.cz';

export interface CockpitLink {
  id: 'overview' | 'terminal' | 'containers' | 'logs' | 'services';
  title: string;
  description: string;
  href: string;
}

/**
 * Rozcestník do samostatné serverové konzole Cockpit.
 * Portál Cockpit nevolá přes API, nepředává mu přihlášení a jeho stav
 * z této stránky neověřuje. Jednotlivé moduly se zobrazí podle toho,
 * co je na serveru nainstalované a k čemu má serverový účet oprávnění.
 */
export const COCKPIT_LINKS: CockpitLink[] = [
  {
    id: 'overview',
    title: 'Cockpit — přehled serveru',
    description: 'Zdraví systému, vytížení, úložiště a síť přímo v Cockpitu.',
    href: `${COCKPIT_BASE_URL}/system`,
  },
  {
    id: 'terminal',
    title: 'Terminál',
    description: 'Serverový terminál pro správu Dockeru a ostatních služeb.',
    href: `${COCKPIT_BASE_URL}/system/terminal`,
  },
  {
    id: 'containers',
    title: 'Kontejnery (Podman)',
    description: 'Modul Cockpitu pro Podman, pokud je na serveru nainstalovaný. Docker kontejnery se v něm nemusí zobrazit; ty patří do terminálu.',
    href: `${COCKPIT_BASE_URL}/podman`,
  },
  {
    id: 'logs',
    title: 'Logy',
    description: 'Systémové logy serveru v Cockpitu.',
    href: `${COCKPIT_BASE_URL}/system/logs`,
  },
  {
    id: 'services',
    title: 'Služby',
    description: 'Systémové služby, jejich stav a správa v Cockpitu.',
    href: `${COCKPIT_BASE_URL}/system/services`,
  },
];
