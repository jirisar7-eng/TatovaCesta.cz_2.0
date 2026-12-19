import React from 'react';
import {
  Shield,
  User as UserIcon,
  ChevronDown,
  Menu,
  X,
  UserPlus,
  LogIn,
  Globe,
  Users,
} from 'lucide-react';
import type { HeaderControlsProps } from './types';
import { UserDropdown } from './UserDropdown';
import { MessagesButton } from './MessagesButton';

/**
 * Hlavička pro tablet a desktop (>= 640 px).
 * Jedno téma: MENU, přepínač vrstev a profil. Na tabletu (640–1023 px)
 * má přepínač jen ikony s popiskem pro čtečku, aby se hlavička nemačkala;
 * textové popisky se vrací od lg. Všechny cíle mají min. 44 px.
 */
export const StandardControls: React.FC<HeaderControlsProps> = ({
  currentView,
  setCurrentView,
  currentPath,
  onNavigate,
  currentUser,
  logout,
  isAuthorizedAdmin,
  isAuthorizedTeam,
  mobileMenuOpen,
  setMobileMenuOpen,
  userDropdownOpen,
  setUserDropdownOpen,
  handleNavClick,
}) => {
  const layerButtonClassName = (active: boolean, activeClassName: string, idleClassName: string) =>
    `min-h-11 min-w-11 px-2.5 lg:px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
      active ? activeClassName : idleClassName
    }`;
  const layerLabelClassName = 'hidden lg:inline whitespace-nowrap';

  return (
    <>
      {/* MENU Button */}
      <button
        id="header-desktop-menu-btn"
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setMobileMenuOpen(!mobileMenuOpen);
          setUserDropdownOpen(false);
        }}
        className="flex items-center gap-2 min-h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        aria-label={mobileMenuOpen ? 'Zavřít hlavní menu' : 'Otevřít hlavní menu'}
        aria-expanded={mobileMenuOpen}
      >
        {mobileMenuOpen ? (
          <X className="w-4 h-4 text-red-600" aria-hidden="true" />
        ) : (
          <Menu className="w-4 h-4 text-blue-600" aria-hidden="true" />
        )}
        <span className="tracking-wide uppercase">MENU</span>
      </button>

      {/* Přepínač vrstev: Veřejnost / Můj Portál / Team / CMS */}
      {currentUser && (
        <div
          id="header-desktop-layer-switcher"
          role="group"
          aria-label="Přepínač částí portálu"
          className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-medium"
        >
          <button
            id="header-layer-public-btn"
            type="button"
            aria-label="Veřejnost"
            aria-pressed={currentView === 'public'}
            title="Veřejnost"
            onClick={() => {
              setCurrentView('public');
              handleNavClick(currentPath || '/');
            }}
            className={layerButtonClassName(
              currentView === 'public',
              'bg-white text-slate-900 shadow-xs font-semibold',
              'text-slate-600 hover:text-slate-900',
            )}
          >
            <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className={layerLabelClassName}>Veřejnost</span>
          </button>
          <button
            id="header-layer-private-btn"
            type="button"
            aria-label="Můj Portál"
            aria-pressed={currentView === 'private'}
            title="Můj Portál"
            onClick={() => {
              setCurrentView('private');
              if (onNavigate) onNavigate('/portal');
            }}
            className={layerButtonClassName(
              currentView === 'private',
              'bg-white text-slate-900 shadow-xs font-semibold',
              'text-slate-600 hover:text-slate-900',
            )}
          >
            <UserIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className={layerLabelClassName}>Můj Portál</span>
          </button>
          {isAuthorizedTeam && (
            <button
              id="header-layer-team-btn"
              type="button"
              aria-label="Team"
              aria-pressed={currentView === 'team'}
              title="Team"
              onClick={() => {
                setCurrentView('team');
                if (onNavigate) onNavigate('/team');
              }}
              className={layerButtonClassName(
                currentView === 'team',
                'bg-blue-800 text-white font-semibold shadow-xs',
                'text-blue-700 hover:bg-blue-50',
              )}
            >
              <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className={layerLabelClassName}>Team</span>
            </button>
          )}
          {isAuthorizedAdmin && (
            <button
              id="header-layer-admin-btn"
              type="button"
              aria-label="CMS administrace"
              aria-pressed={currentView === 'admin'}
              title="CMS administrace"
              onClick={() => setCurrentView('admin')}
              className={layerButtonClassName(
                currentView === 'admin',
                'bg-amber-500 text-white font-semibold shadow-xs',
                'text-amber-700 hover:bg-amber-100',
              )}
            >
              <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className={layerLabelClassName}>CMS</span>
            </button>
          )}
        </div>
      )}

      {/* Soukromé zprávy s odznakem nepřečtených */}
      {currentUser && (
        <MessagesButton
          id="header-messages-btn"
          active={(currentPath || '').includes('/portal/zpravy')}
          onOpen={() => {
            setCurrentView('private');
            setMobileMenuOpen(false);
            setUserDropdownOpen(false);
            if (onNavigate) onNavigate('/portal/zpravy');
          }}
        />
      )}

      {/* Profil / přihlášení */}
      {currentUser ? (
        <div className="relative user-dropdown-container">
          <button
            id="header-user-dropdown-btn"
            type="button"
            aria-haspopup="menu"
            aria-expanded={userDropdownOpen}
            aria-label={`Profil: ${currentUser.name}`}
            onClick={(e) => {
              e.stopPropagation();
              setUserDropdownOpen(!userDropdownOpen);
              setMobileMenuOpen(false);
            }}
            className="flex items-center gap-2 min-h-11 px-2.5 rounded-xl border border-[var(--color-border,#e2e8f0)] bg-white hover:bg-slate-50 transition-colors text-xs cursor-pointer shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <img
              src={
                currentUser.avatar ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.name)}`
              }
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full border border-slate-200 shrink-0"
            />
            <span className="text-left hidden xl:block">
              <span className="font-bold text-slate-900 block leading-tight truncate max-w-[110px]">
                {currentUser.name}
              </span>
              <span className="text-[10px] text-blue-700 font-extrabold uppercase">
                {currentUser.role}
              </span>
            </span>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          </button>

          {userDropdownOpen && (
            <UserDropdown
              idPrefix="header-user-dropdown"
              currentUser={currentUser}
              logout={logout}
              isAuthorizedAdmin={isAuthorizedAdmin}
              isAuthorizedTeam={isAuthorizedTeam}
              showLayerLinks={false}
              onNavigate={onNavigate}
              onClose={() => setUserDropdownOpen(false)}
            />
          )}
        </div>
      ) : (
        <div id="header-auth-buttons" className="flex items-center gap-2">
          <button
            id="header-login-btn"
            type="button"
            onClick={() => {
              if (onNavigate) onNavigate('/login');
            }}
            className="flex items-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 text-slate-800 hover:bg-slate-100 transition-colors text-xs font-bold cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <LogIn className="w-4 h-4 text-blue-600" aria-hidden="true" />
            <span>Přihlásit</span>
          </button>

          <button
            id="header-register-btn"
            type="button"
            onClick={() => {
              if (onNavigate) onNavigate('/registrace');
            }}
            className="flex items-center gap-1.5 min-h-11 px-3.5 rounded-xl bg-[var(--color-primary,#1e3a8a)] text-white hover:bg-blue-900 transition-colors text-xs font-bold shadow-xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <UserPlus className="w-4 h-4 text-blue-200" aria-hidden="true" />
            <span>Registrace</span>
          </button>
        </div>
      )}
    </>
  );
};
