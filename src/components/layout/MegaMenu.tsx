import React, { useEffect, useMemo, useState } from 'react';
import { NavItem } from '../../types';
import { NAVIGATION_ITEMS, getVisibleNavItems } from '../../config/navigation';
import {
  Compass, X, ExternalLink, LogIn, UserPlus, LogOut, Shield,
  Briefcase, Mail, LayoutDashboard, Home, Siren, Search, ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { groupMenuCategories, categoryIdForPath, searchMenuItems } from './megaMenuSearch';

interface MegaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  currentPath?: string;
  onNavigate: (url: string) => void;
  isAuthorizedAdmin?: boolean;
  isSuperAdmin?: boolean;
  items?: NavItem[];
}

// Hlavní menu (rozcestník) přepracované 19. 12. 2026:
// - hledání v menu bez diakritiky místo procházení desítek odkazů,
// - kategorie se rozbalují na všech velikostech obrazovky, vždy
//   jen jedna otevřená (výchozí je ta s aktuální stránkou),
// - rychlý přístup bez duplicit: jméno uživatele je v menu jednou,
//   Můj případ / Administrace / Odhlásit se nejsou dvakrát,
// - text min. 14 px a dotykové cíle min. 44 px všude.
export const MegaMenu: React.FC<MegaMenuProps> = ({
  isOpen,
  onClose,
  currentPath = '/',
  onNavigate,
  isAuthorizedAdmin = false,
  items = NAVIGATION_ITEMS,
}) => {
  const { currentUser, logout, hasRole } = useAuth();
  const [query, setQuery] = useState('');
  const [openCat, setOpenCat] = useState<string | null>(null);

  const groups = useMemo(
    () =>
      groupMenuCategories(
        getVisibleNavItems(items, {
          isAuthenticated: !!currentUser,
          role: currentUser?.role || null,
        }),
      ),
    [items, currentUser],
  );
  const results = useMemo(() => searchMenuItems(groups, query), [groups, query]);
  const searching = query.trim().length > 0;

  // Při otevření menu: čisté hledání a rozbalená kategorie aktuální stránky.
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setOpenCat(categoryIdForPath(groups, currentPath));
    // groups se při otevření nemění; závislost jen na otevření a cestě.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, currentPath]);

  if (!isOpen) return null;

  const canAccessAdmin =
    isAuthorizedAdmin ||
    hasRole('ADMIN') ||
    hasRole('SUPER_ADMIN') ||
    hasRole('SYSTEM_ADMIN') ||
    hasRole('MODERATOR') ||
    hasRole('LEGAL_EDITOR') ||
    hasRole('CONTENT_MANAGER');

  const go = (url: string) => {
    onNavigate(url);
    onClose();
  };

  const quickLinkClass = (active: boolean, tone = '') =>
    `px-3 py-2 min-h-11 rounded-xl text-sm font-bold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
      active
        ? 'bg-blue-900 text-white'
        : tone || 'bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100'
    }`;

  return (
    <div
      id="mega-menu-overlay"
      className="absolute top-16 left-0 right-0 w-full bg-white border-b border-slate-200 px-4 pt-4 pb-6 shadow-2xl animate-in slide-in-from-top-2 duration-200 max-h-[85vh] overflow-y-auto z-50"
    >
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Hlavička menu: název, přihlášený uživatel (jednou), zavření */}
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-600 shrink-0" />
              <span>Rozcestník portálu</span>
            </div>
            {currentUser && (
              <div className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                <img
                  src={currentUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.name)}`}
                  alt=""
                  className="w-5 h-5 rounded-full border border-slate-300"
                  referrerPolicy="no-referrer"
                />
                <span className="truncate">Přihlášen: {currentUser.name}</span>
              </div>
            )}
          </div>
          <button
            id="mega-menu-close-button"
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-11 h-11 shrink-0 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-700 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            aria-label="Zavřít menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hledání v menu */}
        <div>
          <label htmlFor="mega-menu-search" className="sr-only">
            Hledat v menu
          </label>
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="mega-menu-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Hledat v menu — např. výživné, OSPOD, zprávy…"
              className="w-full min-h-11 rounded-xl border border-slate-300 bg-slate-50 pl-10 pr-11 text-base sm:text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus:bg-white"
            />
            {searching && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Vymazat hledání"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {searching ? (
          /* Výsledky hledání */
          <div aria-live="polite">
            {results.length === 0 ? (
              <p className="text-sm text-slate-600 py-2">
                V menu jsme pro „{query.trim()}“ nic nenašli. Zkuste jiné slovo, nebo{' '}
                <a
                  href="/user-manual"
                  onClick={(e) => {
                    e.preventDefault();
                    go('/user-manual');
                  }}
                  className="font-bold text-blue-800 underline"
                >
                  uživatelský manuál
                </a>
                .
              </p>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {results.map(({ item, categoryLabel }) => (
                  <li key={item.id}>
                    <a
                      href={item.url}
                      onClick={(e) => {
                        e.preventDefault();
                        go(item.url);
                      }}
                      className={`px-3 py-2.5 min-h-11 rounded-xl text-sm cursor-pointer transition-colors flex flex-col justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        currentPath === item.url
                          ? 'bg-blue-600 text-white font-bold'
                          : 'bg-slate-50 border border-slate-200 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span className="font-medium">{item.labelKey}</span>
                      <span className={currentPath === item.url ? 'text-blue-100' : 'text-slate-500'}>
                        {categoryLabel}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <>
            {/* Rychlý přístup — bez duplicit s kategoriemi níže */}
            <nav aria-label="Rychlý přístup" className="flex flex-wrap gap-2 pb-4 border-b border-slate-100">
              <a
                id="mega-menu-quick-home"
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  go('/');
                }}
                className={quickLinkClass(currentPath === '/')}
              >
                <Home className="w-4 h-4" />
                <span>Domů</span>
              </a>
              <a
                id="mega-menu-quick-help"
                href="/krizova-pomoc"
                onClick={(e) => {
                  e.preventDefault();
                  go('/krizova-pomoc');
                }}
                className={quickLinkClass(
                  currentPath === '/krizova-pomoc',
                  'bg-rose-50 border border-rose-200 text-rose-800 hover:bg-rose-100',
                )}
              >
                <Siren className="w-4 h-4" />
                <span>Potřebuji pomoc</span>
              </a>

              {currentUser ? (
                <>
                  <button
                    id="mega-menu-quick-portal"
                    type="button"
                    onClick={() => go('/portal')}
                    className={quickLinkClass(currentPath === '/portal', 'bg-blue-50 border border-blue-200 text-blue-900 hover:bg-blue-100')}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Můj portál</span>
                  </button>
                  <button
                    id="mega-menu-quick-case"
                    type="button"
                    onClick={() => go('/muj-pripad')}
                    className={quickLinkClass(currentPath === '/muj-pripad')}
                  >
                    <Briefcase className="w-4 h-4 text-blue-600" />
                    <span>Můj případ</span>
                  </button>
                  <button
                    id="mega-menu-quick-messages"
                    type="button"
                    onClick={() => go('/portal/zpravy')}
                    className={quickLinkClass(currentPath === '/portal/zpravy')}
                  >
                    <Mail className="w-4 h-4 text-blue-600" />
                    <span>Soukromé zprávy</span>
                  </button>
                  {canAccessAdmin && (
                    <button
                      id="mega-menu-quick-admin"
                      type="button"
                      onClick={() => go('/administrace')}
                      className={quickLinkClass(
                        currentPath.startsWith('/administrace'),
                        'bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100',
                      )}
                    >
                      <Shield className="w-4 h-4 text-amber-600" />
                      <span>Administrace</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    id="mega-menu-quick-login"
                    type="button"
                    onClick={() => go('/login')}
                    className={quickLinkClass(false, 'bg-blue-50 border border-blue-200 text-blue-800 hover:bg-blue-100')}
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Přihlásit se</span>
                  </button>
                  <button
                    id="mega-menu-quick-register"
                    type="button"
                    onClick={() => go('/registrace')}
                    className={quickLinkClass(false, 'bg-blue-800 text-white hover:bg-blue-900')}
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Registrace</span>
                  </button>
                </>
              )}
            </nav>

            {/* Kategorie — akordeon, vždy jen jedna otevřená */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 items-start">
              {groups.map(({ category: cat, items: children }) => {
                const isOpenCat = openCat === cat.id;
                const hasActive = children.some((item) => item.url === currentPath);
                return (
                  <div
                    key={cat.id}
                    id={`mega-menu-cat-${cat.id}`}
                    className={`border rounded-2xl shadow-2xs overflow-hidden ${
                      hasActive ? 'bg-blue-50/70 border-blue-300' : 'bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpenCat}
                      aria-controls={`mega-menu-panel-${cat.id}`}
                      onClick={() => setOpenCat(isOpenCat ? null : cat.id)}
                      className="w-full min-h-11 px-3 py-2.5 font-extrabold text-sm text-slate-900 flex items-center justify-between gap-2 cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                    >
                      <span>{cat.labelKey}</span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        <span className="text-sm font-bold text-slate-500 bg-white border border-slate-200 rounded-full px-2 py-0.5">
                          {children.length}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-500 transition-transform ${isOpenCat ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>
                    {isOpenCat && (
                      <div id={`mega-menu-panel-${cat.id}`} className="px-2 pb-2 flex flex-col gap-1">
                        {children.map((subItem) => {
                          const isSubActive = currentPath === subItem.url;
                          return (
                            <a
                              key={subItem.id}
                              id={`mega-menu-item-${subItem.id}`}
                              href={subItem.url}
                              aria-current={isSubActive ? 'page' : undefined}
                              onClick={(e) => {
                                e.preventDefault();
                                go(subItem.url);
                              }}
                              className={`text-left px-3 py-2.5 min-h-11 rounded-xl text-sm font-medium cursor-pointer transition-colors flex items-center justify-between gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                                isSubActive
                                  ? 'bg-blue-600 text-white font-bold'
                                  : 'text-slate-700 hover:bg-white hover:text-blue-900'
                              }`}
                            >
                              <span>{subItem.labelKey}</span>
                              {subItem.isExternal && <ExternalLink className="w-4 h-4 opacity-60 shrink-0" />}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Patička menu — odhlášení jen tady, jednou */}
            {currentUser && (
              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  id="mega-menu-logout"
                  type="button"
                  onClick={() => {
                    logout();
                    go('/login');
                  }}
                  className="px-3 py-2 min-h-11 rounded-xl text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Odhlásit se</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
export default MegaMenu;
