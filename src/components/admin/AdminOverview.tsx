import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  RefreshCw,
  Server,
  Sliders,
  Sparkles,
  Type,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useModules } from '../../context/ModuleContext';
import { useText } from '../../context/TextContext';
import { APP_VERSION } from '../../config/appVersion';
import {
  AdminTabId,
  getVisibleAdminSections,
} from '../../config/adminNavigation';
import { TestRunnerCard } from './TestRunnerCard';

/**
 * Přehled administrace: živý stav portálu z /api/health, pravdivé
 * počty modulů a textů, rychlé akce a oblasti administrace filtrované
 * podle role přihlášeného uživatele. Žádná tvrzení bez ověření —
 * když health neodpoví, přehled to pravdivě ukáže.
 */

interface HealthState {
  phase: 'loading' | 'ok' | 'degraded' | 'error';
  version: string;
  database: 'connected' | 'unavailable' | 'unknown';
  checkedAt: Date | null;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN_OWNER: 'autor a majitel',
  SUPER_ADMIN: 'super administrátor',
  SYSTEM_ADMIN: 'systémový administrátor',
  ADMIN: 'administrátor',
  CONTENT_MANAGER: 'správce obsahu',
  LEGAL_EDITOR: 'právní editor',
  MODERATOR: 'moderátor',
};

export function polozkyLabel(count: number): string {
  if (count === 1) return '1 položka';
  if (count >= 2 && count <= 4) return `${count} položky`;
  return `${count} položek`;
}

export function oblastiLabel(count: number): string {
  if (count === 1) return '1 oblast';
  if (count >= 2 && count <= 4) return `${count} oblasti`;
  return `${count} oblastí`;
}

const QUICK_ACTION_IDS: AdminTabId[] = [
  'project-control',
  'schvalovani-kontaktu',
  'users',
  'state-admin',
  'analytics',
  'qa',
];

interface AdminOverviewProps {
  isExperimentalApproved: boolean;
  onSelectTab: (tabId: AdminTabId, path?: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  isExperimentalApproved,
  onSelectTab,
}) => {
  const { currentUser, hasRole } = useAuth();
  const { modules } = useModules();
  const { texts } = useText();
  const [health, setHealth] = useState<HealthState>({
    phase: 'loading',
    version: APP_VERSION,
    database: 'unknown',
    checkedAt: null,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadHealth = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data.status !== 'string') {
        throw new Error('health nedostupný');
      }
      setHealth({
        phase: data.status === 'ok' ? 'ok' : 'degraded',
        version:
          typeof data.release?.version === 'string' && data.release.version
            ? data.release.version
            : APP_VERSION,
        database: data.database === 'connected' ? 'connected' : 'unavailable',
        checkedAt: new Date(),
      });
    } catch {
      setHealth((prev) => ({ ...prev, phase: 'error', checkedAt: new Date() }));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  const activeModules = modules.filter((m) => m.enabled);
  const disabledModules = modules.filter((m) => !m.enabled);

  const sections = useMemo(
    () =>
      getVisibleAdminSections(currentUser?.role, isExperimentalApproved).filter(
        (sec) => sec.id !== 'sec-overview',
      ),
    [currentUser?.role, isExperimentalApproved],
  );

  const quickActions = useMemo(() => {
    const visibleItems = sections.flatMap((sec) => sec.items);
    return QUICK_ACTION_IDS.map((id) => visibleItems.find((item) => item.id === id)).filter(
      (item): item is NonNullable<typeof item> => Boolean(item),
    );
  }, [sections]);

  const alerts: { text: string; tabId?: AdminTabId; path?: string }[] = [];
  if (health.phase === 'degraded' || health.phase === 'error') {
    alerts.push({
      text:
        health.phase === 'error'
          ? 'Kontrola stavu portálu neodpověděla. Zkontrolujte server v Cockpitu.'
          : 'Portál hlásí omezený provoz — databáze není dostupná.',
      tabId: 'vps',
    });
  }
  if (disabledModules.length > 0) {
    alerts.push({
      text: `Vypnuté moduly: ${disabledModules.map((m) => m.name).join(', ')}.`,
      tabId: 'modules',
    });
  }
  if (texts.length === 0) {
    alerts.push({ text: 'Slovník textů je prázdný — texty se načítají z databáze.', tabId: 'texts' });
  }

  const healthLabel =
    health.phase === 'loading'
      ? 'Ověřuji…'
      : health.phase === 'ok'
        ? 'V provozu'
        : health.phase === 'degraded'
          ? 'Omezený provoz'
          : 'Neodpovídá';
  const healthColor =
    health.phase === 'ok'
      ? 'text-emerald-700'
      : health.phase === 'loading'
        ? 'text-slate-500'
        : 'text-rose-700';

  const roleLabel = currentUser ? ROLE_LABELS[currentUser.role] || currentUser.role : '';

  return (
    <div className="space-y-6">
      {/* Hlavička přehledu */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900">Přehled systému</h2>
          <p className="text-sm text-slate-600 mt-1">
            {currentUser?.name ? `${currentUser.name} · ` : ''}
            {roleLabel}
            {health.checkedAt
              ? ` · stav ověřený ${health.checkedAt.toLocaleTimeString('cs-CZ', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                  timeZone: 'Europe/Prague',
                })}`
              : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadHealth()}
          disabled={refreshing}
          className="min-h-11 px-4 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-60 flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Obnovit stav
        </button>
      </div>

      {/* Živý stav a počty */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase">Stav portálu</span>
            <Activity className="w-5 h-5 text-emerald-600" />
          </div>
          <span className={`text-2xl sm:text-3xl font-black ${healthColor}`}>{healthLabel}</span>
          <span className="text-sm text-slate-600 block mt-1.5">
            {health.phase === 'loading'
              ? 'Čekám na odpověď serveru…'
              : health.database === 'connected'
                ? 'Databáze připojená'
                : 'Databáze nedostupná'}
          </span>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase">Verze</span>
            <Server className="w-5 h-5 text-blue-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-slate-900">{health.version}</span>
          <span className="text-sm text-slate-600 block mt-1.5 break-all">
            {typeof window !== 'undefined' ? window.location.host : 'tatovacesta.cz'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('modules')}
          className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs text-left hover:border-indigo-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase">Aktivní moduly</span>
            <Sliders className="w-5 h-5 text-indigo-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-slate-900">
            {activeModules.length}{' '}
            <span className="text-base font-normal text-slate-400">/ {modules.length}</span>
          </span>
          <span className="text-sm text-slate-600 block mt-1.5">
            {modules.length === 0
              ? 'Moduly se zatím nenačetly'
              : disabledModules.length === 0
                ? 'Všechny moduly zapnuté'
                : `${disabledModules.length} vypnutých — klepněte pro správu`}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('texts')}
          className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs text-left hover:border-blue-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-slate-500 uppercase">Slovník textů</span>
            <Type className="w-5 h-5 text-blue-600" />
          </div>
          <span className="text-2xl sm:text-3xl font-black text-slate-900">{texts.length}</span>
          <span className="text-sm text-slate-600 block mt-1.5">
            {texts.length === 0 ? 'Zatím žádné texty' : 'Texty načtené z databáze'}
          </span>
        </button>
      </div>

      {/* Co potřebuje pozornost */}
      {alerts.length > 0 && (
        <div className="bg-amber-50 p-5 rounded-3xl border border-amber-200">
          <h3 className="text-base font-black text-amber-900 flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5" />
            Co potřebuje pozornost
          </h3>
          <ul className="space-y-2">
            {alerts.map((alert) => (
              <li key={alert.text} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-amber-900">{alert.text}</span>
                {alert.tabId && (
                  <button
                    type="button"
                    onClick={() => onSelectTab(alert.tabId as AdminTabId, alert.path)}
                    className="min-h-11 px-3 rounded-lg bg-white border border-amber-300 text-sm font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Otevřít
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Rychlé akce */}
      {quickActions.length > 0 && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
          <h3 className="text-base font-black text-slate-900 mb-4">Rychlé akce</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {quickActions.map((item) => {
              const ItemIcon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id, item.path)}
                  className="min-h-11 text-left p-4 rounded-2xl border border-slate-200 hover:border-blue-900/40 hover:bg-blue-50/30 transition-colors group cursor-pointer"
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-slate-900 group-hover:text-blue-900">
                    <ItemIcon className="w-5 h-5 shrink-0" />
                    {item.title}
                  </span>
                  {item.subtitle && (
                    <span className="block text-sm text-slate-500 mt-1 leading-relaxed">
                      {item.subtitle}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Oblasti administrace podle role */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-blue-900" />
            Oblasti administrace
          </h3>
          <span className="text-sm bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-bold">
            {oblastiLabel(sections.length)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {sections.map((sec) => {
            const firstItem = sec.items[0];
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => firstItem && onSelectTab(firstItem.id, firstItem.path)}
                className="text-left p-4 rounded-2xl border border-slate-200 hover:border-blue-900/40 hover:bg-blue-50/30 transition-colors group flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xl" aria-hidden="true">
                      {sec.emoji}
                    </span>
                    <span className="text-sm px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-bold">
                      {polozkyLabel(sec.items.length)}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-900 transition-colors">
                    {sec.title}
                  </h4>
                  <p className="text-sm text-slate-500 mt-1 leading-relaxed">{sec.description}</p>
                  <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                    {sec.items
                      .slice(0, 3)
                      .map((item) => item.title)
                      .join(' · ')}
                    {sec.items.length > 3 ? ' …' : ''}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-sm text-blue-900 font-bold">
                  <span>Otevřít sekci</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sofie a E2E testy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {hasRole('ADMIN') && (
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs flex flex-col justify-between hover:border-purple-300 transition-colors">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center border border-purple-100">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">Sofie — QA asistentka</h3>
                  <span className="text-sm px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                    Hlavní AI projektu
                  </span>
                </div>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed mb-6">
                Sofie pomáhá se správou, QA a analýzou. Okamžité odpovědi na portálu dává AI
                asistent portálu pravdivě označený, že není Sofie; složitější dotazy jdou do
                fronty pro Sofii osobně.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectTab('copilot', '/administrace/qa/sofie')}
              className="w-full min-h-11 py-3 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-purple-300" />
              Otevřít Sofii
            </button>
          </div>
        )}
        <TestRunnerCard />
      </div>

      {/* Důležité odkazy místo zastaralého popisu fází */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <h3 className="text-base font-black text-slate-900 flex items-center gap-2 mb-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          Důležité odkazy
        </h3>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Co je nového (changelog)', href: '/changelog', external: false },
            { label: 'Manuál funkcí', href: '/user-manual', external: false },
            { label: 'Projekty Synthesis', href: '/projekty', external: false },
            { label: 'Status služeb', href: 'https://status.tatovacesta.cz', external: true },
          ].map((link) => (
            <a
              key={link.href}
              href={link.href}
              {...(link.external ? { target: '_blank', rel: 'noreferrer' } : {})}
              className="min-h-11 px-4 rounded-xl border border-slate-300 text-sm font-bold text-slate-800 hover:bg-slate-50 flex items-center gap-2"
            >
              {link.label}
              {link.external && <ExternalLink className="w-4 h-4" />}
            </a>
          ))}
        </div>
        <p className="text-sm text-slate-500 mt-4 leading-relaxed">
          Administrace je rozdělená do oblastí podle tématu; vidíte jen ty, na které má vaše role
          oprávnění. Stav portálu výše se ověřuje živě při každém otevření přehledu.
        </p>
      </div>
    </div>
  );
};
