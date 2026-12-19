import React from 'react';
import { User as UserIcon, Menu, X, UserPlus, LogIn } from 'lucide-react';
import type { HeaderControlsProps } from './types';
import { UserDropdown } from './UserDropdown';
import { MessagesButton } from './MessagesButton';

interface CompactControlsProps extends HeaderControlsProps {
  dimensions: { containerWidth: number };
}

/**
 * Hlavička pro mobil (< 640 px). Jedno téma: MENU, Můj Portál a profil.
 * Veřejnost je logo vlevo, Team a CMS jsou v profilovém menu, takže
 * v řádku nejsou duplicity. Všechny cíle mají 44 px.
 */
export const CompactControls: React.FC<CompactControlsProps> = ({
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
  dimensions,
}) => {
  const iconButtonClassName =
    'flex items-center justify-center w-11 h-11 shrink-0 rounded-xl border shadow-xs cursor-pointer transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';

  return (
    <>
      {/* MENU */}
      <button
        id="header-mobile-menu-btn"
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setMobileMenuOpen(!mobileMenuOpen);
          setUserDropdownOpen(false);
        }}
        className={`${iconButtonClassName} border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800`}
        aria-label={mobileMenuOpen ? 'Zavřít hlavní menu' : 'Otevřít hlavní menu'}
        aria-expanded={mobileMenuOpen}
        title="MENU"
      >
        {mobileMenuOpen ? (
          <X className="w-5 h-5 text-red-600" aria-hidden="true" />
        ) : (
          <Menu className="w-5 h-5 text-blue-600" aria-hidden="true" />
        )}
      </button>

      {currentUser ? (
        <>
          {/* Můj Portál */}
          {dimensions.containerWidth >= 440 && (
            <button
              id="header-mobile-portal-btn"
              type="button"
              aria-label="Můj Portál"
              aria-pressed={currentView === 'private'}
              title="Můj Portál"
              onClick={() => {
                setCurrentView('private');
                if (onNavigate) onNavigate('/portal');
              }}
              className={`${iconButtonClassName} ${
                currentView === 'private'
                  ? 'bg-blue-800 text-white border-blue-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <UserIcon className="w-5 h-5" aria-hidden="true" />
            </button>
          )}

          {/* Soukromé zprávy s odznakem nepřečtených */}
          <MessagesButton
            id="header-mobile-messages-btn"
            active={currentPath.includes('/portal/zpravy')}
            onOpen={() => {
              setCurrentView('private');
              setMobileMenuOpen(false);
              setUserDropdownOpen(false);
              if (onNavigate) onNavigate('/portal/zpravy');
            }}
          />

          {/* Profil */}
          <div className="relative user-dropdown-container">
            <button
              id="header-mobile-user-menu-btn"
              type="button"
              aria-haspopup="menu"
              aria-expanded={userDropdownOpen}
              aria-label={`Profil: ${currentUser.name}`}
              title={currentUser.name}
              onClick={(e) => {
                e.stopPropagation();
                setUserDropdownOpen(!userDropdownOpen);
                setMobileMenuOpen(false);
              }}
              className={`${iconButtonClassName} border-slate-200 bg-white hover:bg-slate-50`}
            >
              <img
                src={
                  currentUser.avatar ||
                  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(currentUser.name)}`
                }
                alt=""
                aria-hidden="true"
                className="w-7 h-7 rounded-full border border-slate-200"
                referrerPolicy="no-referrer"
              />
            </button>
            {userDropdownOpen && (
              <UserDropdown
                idPrefix="header-mobile-user-dropdown"
                currentUser={currentUser}
                logout={logout}
                isAuthorizedAdmin={isAuthorizedAdmin}
                isAuthorizedTeam={isAuthorizedTeam}
                showLayerLinks
                onNavigate={onNavigate}
                onClose={() => setUserDropdownOpen(false)}
              />
            )}
          </div>
        </>
      ) : (
        <>
          {dimensions.containerWidth >= 280 && (
            <button
              id="header-mobile-login-btn"
              type="button"
              aria-label="Přihlásit se"
              title="Přihlásit"
              onClick={() => {
                if (onNavigate) onNavigate('/login');
              }}
              className={`${iconButtonClassName} border-slate-300 text-blue-700 bg-blue-50 hover:bg-blue-100`}
            >
              <LogIn className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
          {dimensions.containerWidth >= 380 && (
            <button
              id="header-mobile-register-btn"
              type="button"
              aria-label="Registrace"
              title="Registrace"
              onClick={() => {
                if (onNavigate) onNavigate('/registrace');
              }}
              className={`${iconButtonClassName} bg-blue-800 text-white border-blue-800 hover:bg-blue-950`}
            >
              <UserPlus className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </>
      )}
    </>
  );
};
