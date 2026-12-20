import {
  LayoutDashboard,
  BarChart2,
  Type,
  Palette,
  Image as ImageIcon,
  Sliders,
  FileText,
  Users,
  ShieldCheck,
  Clock,
  Settings,
  Mail,
  Sparkles,
  Globe,
  GitPullRequest,
  LayoutTemplate,
  Code,
  Building2,
  Terminal,
  FlaskConical,
  KeyRound,
  Cpu,
  Scale,
  Landmark,
  CheckCircle2,
  Activity,
  LucideIcon,
} from 'lucide-react';
import { UserRole } from '../types';

export type AdminTabId =
  | 'overview'
  | 'operations-overview'
  | 'project-control'
  | 'analytics'
  | 'pages'
  | 'templates'
  | 'page-builder'
  | 'texts'
  | 'theme'
  | 'branding'
  | 'modules'
  | 'custom-modules'
  | 'esbirka'
  | 'state-admin'
  | 'subjekty'
  | 'schvalovani-kontaktu'
  | 'cms'
  | 'users'
  | 'mailcow'
  | 'compliance'
  | 'audit'
  | 'audits'
  | 'qa'
  | 'copilot'
  | 'orion'
  | 'experimenty'
  | 'ai-context'
  | 'ai-telemetry'
  | 'ai-control-center'
  | 'settings'
  | 'sponsors'
  | 'dns'
  | 'github'
  | 'vps'
  | 'tests'
  | 'team-center'
  | 'trezor';

export interface AdminNavItem {
  id: AdminTabId;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  badge?: {
    text: string;
    variant: 'blue' | 'emerald' | 'indigo' | 'amber' | 'purple' | 'rose' | 'slate' | 'sky';
  };
  path?: string;
  requiredRole?: UserRole;
  requiredPermission?: string;
  keywords: string[];
}

export interface AdminNavSection {
  id: string;
  title: string;
  emoji: string;
  description: string;
  icon: LucideIcon;
  requiredRole?: UserRole;
  requiredPermission?: string;
  items: AdminNavItem[];
}

export const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    id: 'sec-overview',
    title: 'Přehled',
    emoji: '📊',
    description: 'Systémový stav, hlavní metriky a upozornění',
    icon: LayoutDashboard,
    items: [
      {
        id: 'overview',
        title: 'Přehled systému',
        subtitle: 'Živý stav portálu, rychlé akce a oblasti administrace',
        icon: LayoutDashboard,
        keywords: ['přehled', 'dashboard', 'systém', 'metriky', 'statistika', 'stav'],
      },
    ],
  },
  {
    id: 'sec-cms',
    title: 'Obsah & CMS',
    emoji: '📝',
    description: 'Vizuální správa stránek, šablony, texty, téma a obsahové moduly',
    icon: FileText,
    items: [
      {
        id: 'project-control',
        title: 'Obsah & Projekt',
        subtitle: 'Centrální přehled stavu, evidovaných stránek, auditů a backlogu',
        icon: CheckCircle2,
        badge: { text: 'Control Center', variant: 'emerald' },
        path: '/admin/project-control',
        keywords: ['obsah', 'projekt', 'stav', 'hotovo', 'rozpracováno', 'plánováno', 'nápad', 'blokováno', 'archiv', 'backlog', 'roadmapa', 'audity', 'gap'],
      },
      {
        id: 'pages',
        title: 'Správa stránek',
        subtitle: 'Vizuální správa a historie stránek',
        icon: LayoutTemplate,
        badge: { text: 'Puck', variant: 'indigo' },
        path: '/admin/pages',
        keywords: ['stránky', 'pages', 'puck', 'obsah', 'layout', 'podstránky', 'seo'],
      },
      {
        id: 'templates',
        title: 'Šablony stránek',
        subtitle: 'Předpřipravené šablony a bloky',
        icon: Sparkles,
        badge: { text: 'Engine', variant: 'amber' },
        keywords: ['šablony', 'templates', 'bloky', 'layout', 'design', 'seed'],
      },
      {
        id: 'texts',
        title: 'Text Manager',
        subtitle: 'Slovník systémových a lokalizačních textů',
        icon: Type,
        badge: { text: 'Slovník', variant: 'blue' },
        keywords: ['texty', 'texts', 'slovník', 'překlady', 'lokalizace', 'content string', 'hlášky'],
      },
      {
        id: 'branding',
        title: 'Vzhled & Branding',
        subtitle: 'Logo, favicon, barvy a témata na jednom místě',
        icon: ImageIcon,
        keywords: ['branding', 'logo', 'favicon', 'grafika', 'identita', 'téma', 'theme', 'barvy', 'paleta', 'vzhled'],
      },
      {
        id: 'custom-modules',
        title: 'Dynamické JSON Moduly',
        subtitle: 'Správa modulů s JSON Schema formuláři',
        icon: Code,
        badge: { text: 'Schema UI', variant: 'indigo' },
        keywords: ['json', 'moduly', 'schema', 'custom', 'formuláře', 'dynamické'],
      },
      {
        id: 'cms',
        title: 'Obsah CMS',
        subtitle: 'Články, studie, wiki, videa, návody a kvízy',
        icon: FileText,
        keywords: ['cms', 'články', 'poradna', 'aktuality', 'studie', 'wiki', 'videa', 'návody', 'kvízy', 'memento'],
      },
    ],
  },
  {
    id: 'sec-users',
    title: 'Uživatelé & Přístupy',
    emoji: '👥',
    description: 'Správa uživatelů, RBAC role, 2FA zabezpečení a schvalování',
    icon: Users,
    items: [
      {
        id: 'users',
        title: 'Uživatelé & RBAC',
        subtitle: 'Účty, role, 2FA stav, reset hesel a oprávnění',
        icon: Users,
        badge: { text: 'RBAC', variant: 'amber' },
        keywords: ['uživatelé', 'users', 'rbac', 'role', 'oprávnění', 'hesla', '2fa', 'mfa', 'přístupy', 'blokace'],
      },
    ],
  },
  {
    id: 'sec-legal',
    title: 'Právo & Státní data',
    emoji: '⚖️',
    description: 'Integrace e-Sbírky, státní registry, instituce a moderace kontaktů',
    icon: Scale,
    items: [
      {
        id: 'esbirka',
        title: 'Administrace e-Sbírka',
        subtitle: 'Konektor MV ČR, synchronizace zákonů a limity',
        icon: Scale,
        badge: { text: 'MV ČR', variant: 'emerald' },
        keywords: ['esbírka', 'e-sbírka', 'zákony', 'legislativa', 'paragrafy', 'mv čr', 'synchronizace', 'právo'],
      },
      {
        id: 'state-admin',
        title: 'Státní data & API Hub',
        subtitle: 'ČSÚ statistiky, MSp soudy, ARES a OSPOD data',
        icon: Landmark,
        badge: { text: 'ČSÚ / MSp', variant: 'blue' },
        keywords: ['státní data', 'čsú', 'msp', 'ares', 'statistika', 'opendata', 'soudy', 'justice'],
      },
      {
        id: 'subjekty',
        title: 'Registr Subjektů',
        subtitle: 'Soudy, OSPOD, mediátoři, znalci a advokáti',
        icon: Building2,
        badge: { text: 'Hodnocení', variant: 'amber' },
        keywords: ['subjekty', 'registr', 'soudy', 'ospod', 'mediátoři', 'znalci', 'advokáti', 'instituce', 'mapa'],
      },
      {
        id: 'schvalovani-kontaktu',
        title: 'Schvalování kontaktů',
        subtitle: 'Moderace uživatelských podání a pracovníků',
        icon: Users,
        badge: { text: 'Moderace', variant: 'emerald' },
        keywords: ['schvalování', 'kontakty', 'moderace', 'pracovníci', 'soudci', 'opatrovníci', 'podání'],
      },
    ],
  },
  {
    id: 'sec-ai',
    title: 'Synthesis AI & QA Center',
    emoji: '🤖',
    description: 'Sofie, AI Context báze, QA orchestrátor, E2E testy a telemetrie',
    icon: Sparkles,
    items: [
      {
        id: 'operations-overview',
        title: 'Operations Overview',
        subtitle: 'Centrální velitelský přehled, Release Gate a KPI',
        icon: LayoutDashboard,
        badge: { text: 'Velín', variant: 'indigo' },
        path: '/administrace/operations',
        keywords: ['operations', 'overview', 'velín', 'release gate', 'pilíře', 'zdraví', 'kpi'],
      },
      {
        id: 'ai-context',
        title: 'AI Context & Index',
        subtitle: 'Znalostní báze pro LLM, indexace a systémové prompty',
        icon: Cpu,
        badge: { text: 'LLMS', variant: 'blue' },
        keywords: ['ai context', 'index', 'llm', 'prompty', 'znalostní báze', 'vektory', 'rag'],
      },
      {
        id: 'qa',
        title: 'QA, Sofie & Audit',
        subtitle: 'Komplexní QA orchestrátor, integrity testy a registry',
        icon: Activity,
        badge: { text: 'Orchestrátor', variant: 'purple' },
        path: '/administrace/qa',
        keywords: ['qa', 'testy', 'audit syntéza', 'findings', 'integrita', 'analýza', 'orchestrator', 'copilot', 'ai agent'],
      },
      {
        id: 'tests',
        title: 'E2E AI Testy',
        subtitle: 'Spouštěč Playwright a systémových testů',
        icon: FlaskConical,
        badge: { text: 'Playwright', variant: 'indigo' },
        keywords: ['e2e', 'testy', 'playwright', 'automatizace', 'test runner', 'qa runner'],
      },
      {
        id: 'orion',
        title: 'Sofie Trace Center',
        subtitle: 'Vizuální procesní mind-mapa a observability Sofie',
        icon: Terminal,
        badge: { text: 'Trace Graph', variant: 'purple' },
        path: '/administrace/orion',
        keywords: ['orion', 'trace', 'mindmap', 'vizualizace', 'process', 'observability', 'graph'],
      },
      {
        id: 'ai-control-center',
        title: 'AI Model Control Center',
        subtitle: 'Řídicí registr providerů, modelů a záchranných tras',
        icon: Cpu,
        badge: { text: 'Control Plane', variant: 'indigo' },
        path: '/administrace/ai-control-center',
        keywords: ['ai control center', 'model registry', 'ai model registry', 'katalog modelů', 'providers', 'models', 'routing', 'fallback', 'gemini', 'grok', 'groq', 'openrouter'],
      },
      {
        id: 'ai-telemetry',
        title: 'AI Telemetrie & Modely',
        subtitle: 'Spotřeba tokenů, náklady providerů a 0-PII metriky',
        icon: BarChart2,
        badge: { text: 'Telemetrie', variant: 'purple' },
        path: '/administrace/telemetrie',
        keywords: ['telemetrie', 'tokeny', 'modely', 'náklady', 'gemini', 'grok', 'groq', 'orchestrator'],
      },
    ],
  },
  {
    id: 'sec-analytics',
    title: 'Observability & Audit',
    emoji: '📊',
    description: '0-PII telemetrie, bezpečnostní auditní logy a compliance dokumenty',
    icon: BarChart2,
    items: [
      {
        id: 'analytics',
        title: 'Analytika & Návštěvnost',
        subtitle: '0-PII telemetrie, metriky a konverzní cesty',
        icon: BarChart2,
        badge: { text: '0-PII', variant: 'emerald' },
        path: '/admin/analytics',
        keywords: ['analytika', 'analytics', 'návštěvnost', 'telemetrie', 'grafy', 'metriky', '0-pii'],
      },
      {
        id: 'audit',
        title: 'Audit',
        subtitle: 'Provozní logy i vývojové auditní zprávy',
        icon: Clock,
        badge: { text: 'DB Logy', variant: 'rose' },
        keywords: ['audit log', 'provozní logy', 'bezpečnost', 'události', 'audit center', 'audity', 'reporty'],
      },
      {
        id: 'compliance',
        title: 'Compliance Dokumenty',
        subtitle: 'Verzování GDPR, Podmínek užití a Kodexu',
        icon: ShieldCheck,
        badge: { text: 'GDPR', variant: 'sky' },
        path: '/admin/compliance',
        keywords: ['compliance', 'gdpr', 'podmínky', 'kodex', 'právní dokumenty', 'verze', 'cookies'],
      },
      {
        id: 'sponsors',
        title: 'Sponzoři a partneři',
        subtitle: 'Správa partnerských profilů, dárců a úrovní podpory',
        icon: CheckCircle2,
        keywords: ['sponzoři', 'partneři', 'dárci', 'financování', 'podpora', 'tiers', 'loga'],
      },
    ],
  },
  {
    id: 'sec-system',
    title: 'Systém & DevSecOps',
    emoji: '⚙️',
    description: 'Globální nastavení, moduly, e-mail, DNS, Cockpit a GitHub Publisher',
    icon: Settings,
    items: [
      {
        id: 'settings',
        title: 'Systémové Nastavení',
        subtitle: 'Globální parametry portálu a přepínače',
        icon: Settings,
        keywords: ['nastavení', 'settings', 'systém', 'konfigurace', 'parametry', 'cache', 'smtp'],
      },
      {
        id: 'modules',
        title: 'Module Manager',
        subtitle: 'Aktivace a řízení modulů portálu',
        icon: Sliders,
        keywords: ['moduly', 'modules', 'zapnutí', 'vypnutí', 'aktivace', 'správa modulů'],
      },
      {
        id: 'mailcow',
        title: 'Správa E-mailů',
        subtitle: 'Mailcow API, týmové schránky a aliasy',
        icon: Mail,
        badge: { text: 'Mailcow', variant: 'blue' },
        keywords: ['mailcow', 'email', 'pošta', 'schránky', 'aliasy', 'týmová pošta', 'domény'],
      },
      {
        id: 'dns',
        title: 'Správa DNS',
        subtitle: 'DNS záznamy u FORPSI a správa domén (jen náhled)',
        icon: Globe,
        badge: { text: 'FORPSI', variant: 'sky' },
        path: '/admin/dns',
        keywords: ['dns', 'domény', 'vercel', 'cname', 'záznamy', 'tatovacesta.cz', 'mx'],
      },
      {
        id: 'vps',
        title: 'Server & Cockpit',
        subtitle: 'Odkazy do Cockpitu: terminál, kontejnery, logy a služby',
        icon: Terminal,
        badge: { text: 'SUPER_ADMIN', variant: 'rose' },
        requiredRole: 'SUPER_ADMIN',
        keywords: ['vps', 'server', 'cockpit', 'terminál', 'kontejnery', 'podman', 'logy', 'služby'],
      },
      {
        id: 'github',
        title: 'GitHub Publisher',
        subtitle: 'Publikování změn a synchronizace do repozitáře',
        icon: GitPullRequest,
        badge: { text: 'SUPER_ADMIN', variant: 'purple' },
        requiredRole: 'SUPER_ADMIN',
        keywords: ['github', 'publisher', 'git', 'push', 'commit', 'release', 'repozitář'],
      },
      {
        id: 'trezor',
        title: 'Trezor tajemství',
        subtitle: 'Šifrovaná složka jen pro účet majitele',
        icon: KeyRound,
        badge: { text: 'MAJITEL', variant: 'rose' },
        requiredRole: 'SUPER_ADMIN_OWNER',
        path: '/administrace/trezor',
        keywords: ['trezor', 'tajemství', 'tokeny', 'hesla', 'klíče', 'vault'],
      },
      {
        id: 'experimenty',
        title: '🧪 Experimentální Lab',
        subtitle: 'Syntetický test-bed, Sofie AI a technická laboratoř',
        icon: FlaskConical,
        badge: { text: 'LAB', variant: 'purple' },
        path: '/administrace/experimenty',
        keywords: ['laboratoř', 'experimenty', 'orion', 'lab', 'synthesis', 'experimental', 'schválení', 'přístup'],
      },
    ],
  },
  {
    id: 'sec-team',
    title: 'Team Center',
    emoji: '🏛️',
    description: 'Koordinace týmu, dobrovolníků a přidělování případů',
    icon: Building2,
    items: [
      {
        id: 'team-center',
        title: 'Team Center Hub',
        subtitle: 'Tým projektu, dobrovolníci a koordinace případů',
        icon: Building2,
        badge: { text: 'Tým', variant: 'slate' },
        keywords: ['team', 'tým', 'koordinace', 'dobrovolníci', 'případy', 'hub', 'spolupráce'],
      },
    ],
  },
];

export function getVisibleAdminSections(userRole?: UserRole, isExperimentalApproved?: boolean): AdminNavSection[] {
  if (!userRole) return [];

  // Hierarchy check for SUPER_ADMIN vs ADMIN vs others
  const isOwner = userRole === 'SUPER_ADMIN_OWNER';
  const isSuperAdmin = isOwner || userRole === 'SUPER_ADMIN';
  const isAdminOrSuper = isSuperAdmin || userRole === 'ADMIN' || userRole === 'SYSTEM_ADMIN';

  if (!isAdminOrSuper) {
    // Non-admin roles (e.g. CONTENT_MANAGER, LEGAL_EDITOR, MODERATOR) can only see relevant items if enabled
    return ADMIN_NAV_SECTIONS.map((section) => {
      const visibleItems = section.items.filter((item) => {
        if (item.id === 'experimenty') {
          return !!isExperimentalApproved;
        }
        if (item.requiredRole === 'SUPER_ADMIN' || item.requiredRole === 'SUPER_ADMIN_OWNER') return false;
        if (item.requiredRole === 'ADMIN' && !isAdminOrSuper) return false;
        
        // Granular checks
        if (userRole === 'CONTENT_MANAGER' && section.id === 'sec-cms') return true;
        if (userRole === 'LEGAL_EDITOR' && (section.id === 'sec-legal' || item.id === 'compliance')) return true;
        if (userRole === 'MODERATOR' && (item.id === 'subjekty' || item.id === 'schvalovani-kontaktu')) return true;
        
        return false;
      });
      return { ...section, items: visibleItems };
    }).filter((sec) => sec.items.length > 0);
  }

  // Admin and Super Admin
  return ADMIN_NAV_SECTIONS.map((section) => {
    const visibleItems = section.items.filter((item) => {
      if (item.id === 'experimenty') {
        return isSuperAdmin || !!isExperimentalApproved;
      }
      if (item.requiredRole === 'SUPER_ADMIN_OWNER') {
        return isOwner;
      }
      if (item.requiredRole === 'SUPER_ADMIN') {
        return isSuperAdmin;
      }
      return true;
    });
    return { ...section, items: visibleItems };
  }).filter((sec) => sec.items.length > 0);
}

/** Sloučené položky: alias tabu → položka menu, pod kterou žije jako podzáložka. */
export const ADMIN_TAB_ALIASES: Partial<Record<AdminTabId, AdminTabId>> = {
  theme: 'branding',
  audits: 'audit',
  copilot: 'qa',
};

/**
 * Smí role otevřít záložku administrace? Menu samo o sobě nestačí:
 * záložku lze zadat i přes URL (?tab=trezor), proto dashboard musí
 * stejnou viditelnost vynutit i při vykreslení. Alias se posuzuje
 * podle cílové položky, page-builder podle Správy stránek a přehled
 * smí každá role, která smí do administrace vůbec (jinak by
 * CONTENT_MANAGER apod. přistál na 403 místo na svém přehledu).
 * Backend API si oprávnění dál ověřuje samostatně (RBAC).
 */
export function canAccessAdminTab(
  userRole: UserRole | undefined,
  tabId: AdminTabId,
  isExperimentalApproved?: boolean,
): boolean {
  if (!userRole) return false;
  if (tabId === 'overview') {
    return ['ADMIN', 'SUPER_ADMIN', 'SUPER_ADMIN_OWNER', 'SYSTEM_ADMIN',
      'CONTENT_MANAGER', 'LEGAL_EDITOR', 'MODERATOR'].includes(userRole);
  }
  const effectiveId = tabId === 'page-builder' ? 'pages' : (ADMIN_TAB_ALIASES[tabId] || tabId);
  return getVisibleAdminSections(userRole, isExperimentalApproved)
    .some((section) => section.items.some((item) => item.id === effectiveId));
}

export function findSectionByTabId(tabId: AdminTabId): string | undefined {
  const effectiveId = ADMIN_TAB_ALIASES[tabId] || tabId;
  for (const section of ADMIN_NAV_SECTIONS) {
    if (section.items.some((item) => item.id === effectiveId)) {
      return section.id;
    }
  }
  return undefined;
}

export function getAllAdminItems(): AdminNavItem[] {
  return ADMIN_NAV_SECTIONS.flatMap((sec) => sec.items);
}

export function findItemByTabId(tabId: AdminTabId): AdminNavItem | undefined {
  for (const section of ADMIN_NAV_SECTIONS) {
    const found = section.items.find((item) => item.id === tabId);
    if (found) return found;
  }
  return undefined;
}

export function resolveAdminTabFromUrl(urlOrPath?: string): AdminTabId {
  const target = urlOrPath || (typeof window !== 'undefined' ? window.location.pathname + window.location.search + window.location.hash : '');
  
  // 1. Query parameter matching (?tab=xxx or ?subtab=xxx)
  let searchStr = '';
  if (target.includes('?')) {
    searchStr = target.slice(target.indexOf('?'));
  } else if (typeof window !== 'undefined' && window.location.search) {
    searchStr = window.location.search;
  }

  if (searchStr) {
    const params = new URLSearchParams(searchStr);
    const tabParam = params.get('tab') || params.get('subtab') || params.get('sub');
    if (tabParam) {
      if (tabParam === 'copilot') return 'copilot';
      if (tabParam === 'theme') return 'theme';
      if (tabParam === 'audits') return 'audits';
      if (tabParam === 'audit-center' || tabParam === 'audity') return 'audits';
      if (tabParam === 'audit-log') return 'audit';
      if (tabParam === 'analytika') return 'analytics';
      
      const matched = findItemByTabId(tabParam as AdminTabId);
      if (matched) return matched.id;
    }
  }

  // 2. Specific Path matches
  if (target.startsWith('/admin/pages/new') || target.startsWith('/admin/pages/edit')) return 'page-builder';
  if (target.startsWith('/admin/project-control') || target.includes('/obsah-projekt') || target.includes('tab=project-control')) return 'project-control';
  if (target.startsWith('/admin/operations') || target.startsWith('/administrace/operations') || target.includes('tab=operations') || target.includes('tab=operations-overview')) return 'operations-overview';
  if (target.startsWith('/admin/telemetry') || target.startsWith('/administrace/telemetrie') || target.includes('tab=telemetry') || target.includes('tab=ai-telemetry')) return 'ai-telemetry';
  if (target.startsWith('/admin/pages')) return 'pages';
  if (target.startsWith('/admin/analytics') || target.includes('/analytika')) return 'analytics';
  if (target.startsWith('/admin/dns')) return 'dns';
  if (target.includes('/administrace/theme') || target.includes('/admin/theme')) return 'theme';
  if (target.startsWith('/administrace/ai-control-center') || target.startsWith('/admin/ai-control-center') || target.includes('tab=ai-control-center')) return 'ai-control-center';
  if (target.includes('/administrace/orion') || target.includes('/admin/orion') || target.includes('tab=orion') || target.includes('/experimenty/orion')) return 'orion';
  if (target.includes('/administrace/experimenty') || target.includes('/admin/experimenty') || target.includes('tab=experimenty') || target.includes('/experimenty')) return 'experimenty';
  if (target.includes('/administrace/trezor') || target.includes('tab=trezor')) return 'trezor';
  if (target.includes('/qa/copilot') || target.includes('tab=copilot')) return 'copilot';
  if (target.includes('/qa') || target.includes('/administrace/qa') || target.includes('/admin/copilot')) return 'qa';
  if (target.includes('/audity') || target.includes('/administrace/audity') || target.includes('/admin/audit-center')) return 'audits';
  if (target.includes('/audit-log') || target.includes('/administrace/audit-log')) return 'audit';
  if (target.includes('/admin/team-center')) return 'team-center';

  // 3. Match against configured item paths
  for (const section of ADMIN_NAV_SECTIONS) {
    for (const item of section.items) {
      if (item.path && (target === item.path || target.startsWith(item.path + '/') || target.startsWith(item.path + '?'))) {
        return item.id;
      }
    }
  }

  // Default fallback
  return 'overview';
}
